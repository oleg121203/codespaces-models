#!/usr/bin/env python3
"""
GitHub Models MCP Server
Сервер Model Context Protocol для інтеграції GitHub Models з VS Code та іншими MCP клієнтами.
"""

import asyncio
import json
import logging
import os
import sys
from pathlib import Path
from typing import Any

import mcp.server.stdio
import mcp.types as types
from mcp.server import NotificationOptions, Server
from mcp.server.models import InitializationOptions
from pydantic import AnyUrl

# Завантаження .env файлу
try:
    from dotenv import load_dotenv
    # Спробуємо різні шляхи до .env файлу
    possible_env_paths = [
        # /workspaces/codespaces-models/.env
        Path(__file__).parents[3] / '.env',
        Path('/workspaces/codespaces-models/.env'),  # Абсолютний шлях
        Path.cwd() / '.env',  # Поточна директорія
        Path('.env'),  # Відносний шлях
    ]

    env_loaded = False
    for env_path in possible_env_paths:
        if env_path.exists():
            load_dotenv(env_path)
            logging.info(f"✅ Завантажено .env з {env_path}")
            env_loaded = True
            break

    if not env_loaded:
        load_dotenv()  # Загальний пошук
        logging.info("✅ Завантажено .env з автопошуку")

except ImportError:
    logging.warning(
        "⚠️ python-dotenv не встановлено, .env файли не завантажуються")

from ..agents.reasoning_agent import ReasoningAgent
from ..models.github_models import GitHubModelsClient

# Налаштування логування
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("github-models-mcp-server")


class MCPServer:
    """GitHub Models MCP Server class."""

    def __init__(self):
        """Ініціалізація MCP сервера."""
        self.server = Server("github-models-mcp-server")
        self.github_client: GitHubModelsClient | None = None
        self.reasoning_agent: ReasoningAgent | None = None
        self._setup_handlers()

    def _setup_handlers(self):
        """Налаштування обробників для MCP сервера."""

        @self.server.list_resources()
        async def handle_list_resources() -> list[types.Resource]:
            """Список доступних ресурсів."""
            return [
                types.Resource(
                    uri=AnyUrl("github-models://reasoning"),
                    name="GitHub Models Reasoning Agent",
                    description="Інтелектуальний агент для аналізу коду та reasoning",
                    mimeType="application/json",
                ),
                types.Resource(
                    uri=AnyUrl("github-models://models"),
                    name="Available Models",
                    description="Список доступних моделей GitHub Models",
                    mimeType="application/json",
                ),
            ]

        @self.server.read_resource()
        async def handle_read_resource(uri: AnyUrl) -> str:
            """Читання ресурсу."""
            if uri.scheme != "github-models":
                raise ValueError(f"Unsupported URI scheme: {uri.scheme}")

            if uri.path == "reasoning":
                return json.dumps(
                    {
                        "description": "GitHub Models Reasoning Agent",
                        "capabilities": [
                            "code_analysis",
                            "multi_step_reasoning",
                            "function_calling",
                            "context_awareness",
                        ],
                        "models": ["gpt-4o", "gpt-4o-mini", "o1-preview", "o1-mini"],
                    }
                )
            elif uri.path == "models":
                return json.dumps(
                    {
                        "available_models": [
                            {
                                "name": "gpt-4o",
                                "description": "Most capable model for complex reasoning",
                            },
                            {
                                "name": "gpt-4o-mini",
                                "description": "Fast and efficient model for most tasks",
                            },
                            {
                                "name": "o1-preview",
                                "description": "Advanced reasoning model for complex problem solving",
                            },
                            {
                                "name": "o1-mini",
                                "description": "Compact reasoning model for logic analysis",
                            },
                        ]
                    }
                )
            else:
                raise ValueError(f"Unknown resource path: {uri.path}")

        @self.server.list_tools()
        async def handle_list_tools() -> list[types.Tool]:
            """Список доступних інструментів."""
            return [
                types.Tool(
                    name="analyze_code",
                    description="Аналізує код з reasoning capabilities",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "code": {"type": "string", "description": "Код для аналізу"},
                            "language": {
                                "type": "string",
                                "description": "Мова програмування",
                                "default": "python",
                            },
                            "analysis_type": {
                                "type": "string",
                                "enum": [
                                    "structure",
                                    "performance",
                                    "security",
                                    "readability",
                                    "all",
                                ],
                                "description": "Тип аналізу",
                                "default": "all",
                            },
                        },
                        "required": ["code"],
                    },
                ),
                types.Tool(
                    name="reasoning_conversation",
                    description="Веде reasoning conversation про код чи проект",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "question": {
                                "type": "string",
                                "description": "Питання для reasoning агента",
                            },
                            "context": {
                                "type": "string",
                                "description": "Додатковий контекст (код, файли тощо)",
                                "default": "",
                            },
                            "reasoning_steps": {
                                "type": "integer",
                                "description": "Кількість кроків reasoning",
                                "default": 3,
                            },
                        },
                        "required": ["question"],
                    },
                ),
                types.Tool(
                    name="generate_code",
                    description="Генерує код з багатоетапним плануванням",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "requirements": {"type": "string", "description": "Вимоги до коду"},
                            "language": {
                                "type": "string",
                                "description": "Мова програмування",
                                "default": "python",
                            },
                            "include_tests": {
                                "type": "boolean",
                                "description": "Чи включати тести",
                                "default": True,
                            },
                        },
                        "required": ["requirements"],
                    },
                ),
                types.Tool(
                    name="project_analysis",
                    description="Аналізує структуру всього проекту",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "project_path": {
                                "type": "string",
                                "description": "Шлях до проекту",
                            },
                            "analysis_depth": {
                                "type": "string",
                                "enum": ["shallow", "medium", "deep"],
                                "description": "Глибина аналізу",
                                "default": "medium",
                            },
                        },
                        "required": ["project_path"],
                    },
                ),
            ]

        @self.server.call_tool()
        async def handle_call_tool(
            name: str, arguments: dict[str, Any] | None
        ) -> list[types.TextContent]:
            """Обробка викликів інструментів."""
            if not self.reasoning_agent:
                return [
                    types.TextContent(
                        type="text",
                        text="❌ Reasoning agent не ініціалізований. Перевірте налаштування GitHub токена.",
                    )
                ]

            if arguments is None:
                arguments = {}

            try:
                if name == "analyze_code":
                    code = arguments.get("code", "")
                    language = arguments.get("language", "python")
                    analysis_type = arguments.get("analysis_type", "all")

                    result = await self.reasoning_agent.analyze_code(code, language, analysis_type)
                    return [types.TextContent(type="text", text=result)]

                elif name == "reasoning_conversation":
                    question = arguments.get("question", "")
                    context = arguments.get("context", "")
                    steps = arguments.get("reasoning_steps", 3)

                    result = await self.reasoning_agent.reasoning_conversation(
                        question, context, steps
                    )
                    return [types.TextContent(type="text", text=result)]

                elif name == "generate_code":
                    requirements = arguments.get("requirements", "")
                    language = arguments.get("language", "python")
                    include_tests = arguments.get("include_tests", True)

                    result = await self.reasoning_agent.generate_code(
                        requirements, language, include_tests
                    )
                    return [types.TextContent(type="text", text=result)]

                elif name == "project_analysis":
                    project_path = arguments.get("project_path", "")
                    depth = arguments.get("analysis_depth", "medium")

                    result = await self.reasoning_agent.analyze_project(project_path, depth)
                    return [types.TextContent(type="text", text=str(result))]

                else:
                    return [
                        types.TextContent(
                            type="text", text=f"❌ Невідомий інструмент: {name}")
                    ]

            except Exception as e:
                logger.error(f"Помилка при виконанні інструмента {name}: {e}")
                return [types.TextContent(type="text", text=f"❌ Помилка: {str(e)}")]

    async def initialize(self, github_token: str):
        """Ініціалізація сервера з GitHub токеном."""
        try:
            if github_token:
                self.github_client = GitHubModelsClient(github_token)
                self.reasoning_agent = ReasoningAgent(self.github_client)
                logger.info(
                    "✅ GitHub Models MCP Server ініціалізовано з токеном")
            else:
                logger.warning(
                    "⚠️ Запуск без GitHub токена - обмежена функціональність")
                # Можна додати mock об'єкти для базової функціональності
                self.github_client = None
                self.reasoning_agent = None
        except Exception as e:
            logger.error(f"❌ Помилка ініціалізації: {e}")
            # Не падаємо, продовжуємо з обмеженою функціональністю
            self.github_client = None
            self.reasoning_agent = None

    async def run(self):
        """Запуск сервера."""
        async with mcp.server.stdio.stdio_server() as (read_stream, write_stream):
            await self.server.run(
                read_stream,
                write_stream,
                InitializationOptions(
                    server_name="github-models-mcp-server",
                    server_version="1.0.0",
                    capabilities=self.server.get_capabilities(
                        notification_options=NotificationOptions(),
                        experimental_capabilities={},
                    ),
                ),
            )


async def main():
    """Основна функція запуску сервера."""
    import argparse

    # Парсинг аргументів командного рядка
    parser = argparse.ArgumentParser(description='GitHub Models MCP Server')
    parser.add_argument('--host', default='localhost', help='Host to bind to')
    parser.add_argument('--port', type=int, default=3000,
                        help='Port to bind to')
    args = parser.parse_args()

    logger.info(
        f"🚀 Запуск GitHub Models MCP Server на {args.host}:{args.port}")

    # Отримання GitHub токена
    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        logger.warning("⚠️ GITHUB_TOKEN не знайдено в змінних середовища")
        logger.warning("Деякі функції будуть недоступні")
    else:
        logger.info("✅ GitHub токен знайдено")

    # Створення та ініціалізація сервера
    mcp_server = MCPServer()
    await mcp_server.initialize(github_token or "")
    await mcp_server.run()


if __name__ == "__main__":
    asyncio.run(main())
