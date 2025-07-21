"""
Компонент інструментів для інтеграції з зовнішніми системами.

Підтримує:
- Виконання команд
- API виклики
- Файлові операції
- Веб скрапінг
- Інтеграція з сервісами
"""

import asyncio
from collections.abc import Callable
from dataclasses import dataclass, field
from enum import Enum
from pathlib import Path
from typing import Any

import requests

from .base import BaseComponent, ComponentResult, ComponentType


class ToolType(Enum):
    """Типи інструментів."""
    COMMAND = "command"          # Виконання команд
    API = "api"                  # API виклики
    FILE = "file"                # Файлові операції
    WEB = "web"                  # Веб операції
    DATABASE = "database"        # Операції з БД
    CUSTOM = "custom"            # Кастомні інструменти


@dataclass
class ToolRequest:
    """Запит до інструменту."""
    tool_type: ToolType
    action: str
    parameters: dict[str, Any]
    timeout: float = 30.0
    retry_count: int = 0
    safe_mode: bool = True


@dataclass
class ToolResult:
    """Результат виконання інструменту."""
    success: bool
    output: Any = None
    error: str | None = None
    execution_time: float = 0.0
    tool_type: ToolType | None = None
    metadata: dict[str, Any] = field(default_factory=dict)


class ToolComponent(BaseComponent):
    """
    Компонент інструментів для інтеграції з зовнішніми системами.

    Забезпечує безпечне виконання різних операцій та інтеграцію
    з зовнішніми сервісами.
    """

    def __init__(self, **kwargs):
        super().__init__(
            name="tools",
            component_type=ComponentType.TOOL,
            **kwargs
        )

        # Безпечні команди (whitelist)
        self.safe_commands = {
            'ls', 'dir', 'pwd', 'cat', 'head', 'tail', 'grep', 'find',
            'git', 'python', 'node', 'npm', 'pip', 'curl', 'wget',
            'echo', 'which', 'whoami', 'date', 'uname'
        }

        # Заборонені команди (blacklist)
        self.dangerous_commands = {
            'rm', 'del', 'format', 'fdisk', 'mkfs', 'dd',
            'shutdown', 'reboot', 'halt', 'init', 'systemctl',
            'sudo', 'su', 'chmod', 'chown'
        }

        # Дозволені файлові операції
        self.safe_file_operations = {
            'read', 'list', 'stat', 'exists', 'search'
        }

        # Регістрація інструментів
        self.tools = {
            ToolType.COMMAND: self._execute_command,
            ToolType.API: self._execute_api_call,
            ToolType.FILE: self._execute_file_operation,
            ToolType.WEB: self._execute_web_operation,
            ToolType.DATABASE: self._execute_database_operation,
        }

        # Кастомні інструменти
        self.custom_tools: dict[str, Callable] = {}

    async def _initialize_impl(self) -> None:
        """Ініціалізація компонента інструментів."""
        if self.logger:
            self.logger.info("Ініціалізація компонента інструментів")

    async def _execute_impl(self, request: ToolRequest) -> ComponentResult:
        """Виконання запиту до інструменту."""
        try:
            start_time = asyncio.get_event_loop().time()

            # Перевірка безпеки
            if request.safe_mode and not await self._is_safe_request(request):
                return ComponentResult(
                    success=False,
                    error="Запит відхилено з міркувань безпеки"
                )

            # Виконання інструменту
            tool_func = self.tools.get(request.tool_type)
            if tool_func:
                result = await tool_func(request)
            elif request.tool_type == ToolType.CUSTOM:
                result = await self._execute_custom_tool(request)
            else:
                return ComponentResult(
                    success=False,
                    error=f"Невідомий тип інструменту: {request.tool_type}"
                )

            execution_time = asyncio.get_event_loop().time() - start_time

            return ComponentResult(
                success=result.success,
                data=result,
                metadata={
                    "tool_type": request.tool_type.value,
                    "action": request.action,
                    "execution_time": execution_time
                },
                execution_time=execution_time
            )

        except Exception as e:
            return ComponentResult(
                success=False,
                error=f"Помилка виконання інструменту: {str(e)}"
            )

    async def _is_safe_request(self, request: ToolRequest) -> bool:
        """Перевірка безпеки запиту."""
        if request.tool_type == ToolType.COMMAND:
            command = request.parameters.get('command', '')
            command_parts = command.split()

            if command_parts:
                base_command = command_parts[0]

                # Перевірка чорного списку
                if base_command in self.dangerous_commands:
                    return False

                # Перевірка білого списку (якщо включено strict mode)
                if (self.config.parameters.get('strict_mode', False) and
                        base_command not in self.safe_commands):
                    return False

        elif request.tool_type == ToolType.FILE:
            action = request.action
            if action not in self.safe_file_operations:
                return False

            # Перевірка шляхів
            file_path = request.parameters.get('path', '')
            if '../' in file_path or file_path.startswith('/'):
                return False

        return True

    async def _execute_command(self, request: ToolRequest) -> ToolResult:
        """Виконання команди."""
        command = request.parameters.get('command', '')
        working_dir = request.parameters.get('working_dir', '.')
        env = request.parameters.get('env', None)

        try:
            # Виконання команди
            process = await asyncio.create_subprocess_shell(
                command,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                cwd=working_dir,
                env=env
            )

            # Очікування завершення з timeout
            stdout, stderr = await asyncio.wait_for(
                process.communicate(),
                timeout=request.timeout
            )

            return ToolResult(
                success=process.returncode == 0,
                output={
                    "stdout": stdout.decode('utf-8', errors='ignore'),
                    "stderr": stderr.decode('utf-8', errors='ignore'),
                    "return_code": process.returncode
                },
                tool_type=ToolType.COMMAND,
                metadata={
                    "command": command,
                    "working_dir": working_dir
                }
            )

        except TimeoutError:
            return ToolResult(
                success=False,
                error=f"Команда перевищила timeout {request.timeout}с",
                tool_type=ToolType.COMMAND
            )
        except Exception as e:
            return ToolResult(
                success=False,
                error=f"Помилка виконання команди: {str(e)}",
                tool_type=ToolType.COMMAND
            )

    async def _execute_api_call(self, request: ToolRequest) -> ToolResult:
        """Виконання API виклику."""
        url = request.parameters.get('url', '')
        method = request.parameters.get('method', 'GET').upper()
        headers = request.parameters.get('headers', {})
        data = request.parameters.get('data', None)
        json_data = request.parameters.get('json', None)
        params = request.parameters.get('params', None)

        try:
            response = requests.request(
                method=method,
                url=url,
                headers=headers,
                data=data,
                json=json_data,
                params=params,
                timeout=request.timeout
            )

            # Спроба парсингу JSON відповіді
            try:
                response_data = response.json()
            except (ValueError, TypeError):
                response_data = response.text

            return ToolResult(
                success=response.status_code < 400,
                output={
                    "status_code": response.status_code,
                    "headers": dict(response.headers),
                    "data": response_data
                },
                error=None if response.status_code < 400 else f"HTTP {response.status_code}",
                tool_type=ToolType.API,
                metadata={
                    "url": url,
                    "method": method
                }
            )

        except requests.exceptions.Timeout:
            return ToolResult(
                success=False,
                error=f"API виклик перевищив timeout {request.timeout}с",
                tool_type=ToolType.API
            )
        except Exception as e:
            return ToolResult(
                success=False,
                error=f"Помилка API виклику: {str(e)}",
                tool_type=ToolType.API
            )

    async def _execute_file_operation(self, request: ToolRequest) -> ToolResult:
        """Виконання файлової операції."""
        action = request.action
        file_path = Path(request.parameters.get('path', ''))

        try:
            if action == 'read':
                if not file_path.exists():
                    return ToolResult(
                        success=False,
                        error=f"Файл не існує: {file_path}",
                        tool_type=ToolType.FILE
                    )

                encoding = request.parameters.get('encoding', 'utf-8')
                with open(file_path, encoding=encoding) as f:
                    content = f.read()

                return ToolResult(
                    success=True,
                    output={
                        "content": content,
                        "size": file_path.stat().st_size,
                        "path": str(file_path)
                    },
                    tool_type=ToolType.FILE
                )

            elif action == 'list':
                if not file_path.exists():
                    return ToolResult(
                        success=False,
                        error=f"Шлях не існує: {file_path}",
                        tool_type=ToolType.FILE
                    )

                if file_path.is_file():
                    items = [str(file_path)]
                else:
                    pattern = request.parameters.get('pattern', '*')
                    items = [str(p) for p in file_path.glob(pattern)]

                return ToolResult(
                    success=True,
                    output={
                        "items": items,
                        "count": len(items),
                        "path": str(file_path)
                    },
                    tool_type=ToolType.FILE
                )

            elif action == 'stat':
                if not file_path.exists():
                    return ToolResult(
                        success=False,
                        error=f"Файл не існує: {file_path}",
                        tool_type=ToolType.FILE
                    )

                stat = file_path.stat()
                return ToolResult(
                    success=True,
                    output={
                        "size": stat.st_size,
                        "modified": stat.st_mtime,
                        "created": stat.st_ctime,
                        "is_file": file_path.is_file(),
                        "is_dir": file_path.is_dir(),
                        "path": str(file_path)
                    },
                    tool_type=ToolType.FILE
                )

            elif action == 'exists':
                return ToolResult(
                    success=True,
                    output={
                        "exists": file_path.exists(),
                        "path": str(file_path)
                    },
                    tool_type=ToolType.FILE
                )

            elif action == 'search':
                pattern = request.parameters.get('pattern', '')
                search_type = request.parameters.get(
                    'search_type', 'name')  # name, content

                results = []

                if search_type == 'name':
                    # Пошук по імені файлу
                    if file_path.is_dir():
                        results = [str(p)
                                   for p in file_path.rglob(f"*{pattern}*")]

                elif search_type == 'content':
                    # Пошук по вмісту (тільки текстові файли)
                    if file_path.is_dir():
                        for p in file_path.rglob("*.txt"):
                            try:
                                with open(p, encoding='utf-8') as f:
                                    if pattern in f.read():
                                        results.append(str(p))
                            except (OSError, PermissionError):
                                continue

                return ToolResult(
                    success=True,
                    output={
                        "results": results,
                        "count": len(results),
                        "pattern": pattern,
                        "search_type": search_type
                    },
                    tool_type=ToolType.FILE
                )

            else:
                return ToolResult(
                    success=False,
                    error=f"Невідома файлова операція: {action}",
                    tool_type=ToolType.FILE
                )

        except Exception as e:
            return ToolResult(
                success=False,
                error=f"Помилка файлової операції: {str(e)}",
                tool_type=ToolType.FILE
            )

    async def _execute_web_operation(self, request: ToolRequest) -> ToolResult:
        """Виконання веб операції."""
        action = request.action

        try:
            if action == 'fetch':
                url = request.parameters.get('url', '')
                headers = request.parameters.get('headers', {})

                response = requests.get(
                    url, headers=headers, timeout=request.timeout)

                return ToolResult(
                    success=response.status_code == 200,
                    output={
                        "content": response.text,
                        "status_code": response.status_code,
                        "headers": dict(response.headers),
                        "url": url
                    },
                    tool_type=ToolType.WEB
                )

            elif action == 'download':
                url = request.parameters.get('url', '')
                file_path = request.parameters.get('file_path', '')

                response = requests.get(url, timeout=request.timeout)

                if response.status_code == 200:
                    with open(file_path, 'wb') as f:
                        f.write(response.content)

                    return ToolResult(
                        success=True,
                        output={
                            "file_path": file_path,
                            "size": len(response.content),
                            "url": url
                        },
                        tool_type=ToolType.WEB
                    )
                else:
                    return ToolResult(
                        success=False,
                        error=f"Помилка завантаження: HTTP {response.status_code}",
                        tool_type=ToolType.WEB
                    )

            else:
                return ToolResult(
                    success=False,
                    error=f"Невідома веб операція: {action}",
                    tool_type=ToolType.WEB
                )

        except Exception as e:
            return ToolResult(
                success=False,
                error=f"Помилка веб операції: {str(e)}",
                tool_type=ToolType.WEB
            )

    async def _execute_database_operation(self, request: ToolRequest) -> ToolResult:
        """Виконання операції з БД."""
        # Заглушка для майбутньої реалізації
        return ToolResult(
            success=False,
            error="Операції з БД поки не реалізовані",
            tool_type=ToolType.DATABASE
        )

    async def _execute_custom_tool(self, request: ToolRequest) -> ToolResult:
        """Виконання кастомного інструменту."""
        tool_name = request.action

        if tool_name not in self.custom_tools:
            return ToolResult(
                success=False,
                error=f"Кастомний інструмент не знайдено: {tool_name}",
                tool_type=ToolType.CUSTOM
            )

        tool_func = self.custom_tools[tool_name]

        try:
            result = await tool_func(request.parameters)

            return ToolResult(
                success=True,
                output=result,
                tool_type=ToolType.CUSTOM,
                metadata={"tool_name": tool_name}
            )

        except Exception as e:
            return ToolResult(
                success=False,
                error=f"Помилка кастомного інструменту: {str(e)}",
                tool_type=ToolType.CUSTOM
            )

    def register_custom_tool(self, name: str, func: Callable) -> None:
        """Реєстрація кастомного інструменту."""
        self.custom_tools[name] = func

        if self.logger:
            self.logger.info(f"Зареєстровано кастомний інструмент: {name}")

    def unregister_custom_tool(self, name: str) -> None:
        """Скасування реєстрації кастомного інструменту."""
        if name in self.custom_tools:
            del self.custom_tools[name]

            if self.logger:
                self.logger.info(
                    f"Скасовано реєстрацію кастомного інструменту: {name}")

    def list_available_tools(self) -> dict[str, list[str]]:
        """Список доступних інструментів."""
        return {
            "built_in": [tool_type.value for tool_type in self.tools.keys()],
            "custom": list(self.custom_tools.keys()),
            "safe_commands": list(self.safe_commands),
            "safe_file_operations": list(self.safe_file_operations)
        }

    async def _cleanup_impl(self) -> None:
        """Очищення ресурсів компонента інструментів."""
        self.custom_tools.clear()
        if self.logger:
            self.logger.info("Очищення ресурсів компонента інструментів")
