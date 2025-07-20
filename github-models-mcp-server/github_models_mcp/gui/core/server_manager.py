"""
MCP Server Manager - управління запуском та зупинкою MCP сервера
"""

import os
import psutil
import subprocess
import time
from pathlib import Path
from typing import Optional, Dict, Any
import signal
import json

from .logger import get_gui_logger

logger = get_gui_logger()


class MCPServerManager:
    """Менеджер для управління MCP сервером."""

    def __init__(self):
        self.logger = logger
        self.server_process: Optional[subprocess.Popen] = None
        self.server_pid: Optional[int] = None
        self.start_time: Optional[float] = None

        # Шляхи
        self.project_root = Path(__file__).parent.parent.parent.parent
        self.server_script = self.project_root / "github_models_mcp" / "server.py"
        self.pid_file = self.project_root / "mcp_server.pid"

    def is_running(self) -> bool:
        """Перевіряє чи запущений MCP сервер."""
        if self.server_pid:
            try:
                # Перевіряємо чи процес існує
                process = psutil.Process(self.server_pid)
                if process.is_running():
                    return True
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                pass

        # Перевіряємо PID файл
        if self.pid_file.exists():
            try:
                pid = int(self.pid_file.read_text().strip())
                process = psutil.Process(pid)
                if process.is_running() and 'mcp' in ' '.join(process.cmdline()).lower():
                    self.server_pid = pid
                    return True
            except (ValueError, psutil.NoSuchProcess, psutil.AccessDenied):
                # Видаляємо застарілий PID файл
                self.pid_file.unlink(missing_ok=True)

        # Шукаємо по процесах
        for proc in psutil.process_iter(['pid', 'name', 'cmdline']):
            try:
                cmdline = ' '.join(proc.info['cmdline'] or [])
                if 'github_models_mcp' in cmdline and 'server' in cmdline:
                    self.server_pid = proc.info['pid']
                    return True
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                continue

        return False

    def get_status(self) -> Dict[str, Any]:
        """Отримує статус MCP сервера."""
        if not self.is_running():
            return {
                'status': 'stopped',
                'message': 'MCP сервер зупинений',
                'pid': None,
                'cpu': '0%',
                'memory': '0 MB',
                'uptime': '00:00:00'
            }

        try:
            process = psutil.Process(self.server_pid)

            # CPU та пам'ять
            cpu_percent = process.cpu_percent()
            memory_info = process.memory_info()
            memory_mb = memory_info.rss / 1024 / 1024

            # Час роботи
            create_time = process.create_time()
            uptime_seconds = time.time() - create_time
            hours = int(uptime_seconds // 3600)
            minutes = int((uptime_seconds % 3600) // 60)
            seconds = int(uptime_seconds % 60)
            uptime = f"{hours:02d}:{minutes:02d}:{seconds:02d}"

            return {
                'status': 'running',
                'message': 'MCP сервер працює',
                'pid': self.server_pid,
                'cpu': f"{cpu_percent:.1f}%",
                'memory': f"{memory_mb:.1f} MB",
                'uptime': uptime
            }

        except (psutil.NoSuchProcess, psutil.AccessDenied) as e:
            self.logger.error(f"Помилка отримання статусу: {e}")
            return {
                'status': 'error',
                'message': f'Помилка отримання статусу: {e}',
                'pid': None,
                'cpu': '0%',
                'memory': '0 MB',
                'uptime': '00:00:00'
            }

    def start_server(self) -> Dict[str, Any]:
        """Запускає MCP сервер."""
        if self.is_running():
            return {
                'success': True,
                'message': 'MCP сервер вже працює',
                'pid': self.server_pid
            }

        try:
            self.logger.info("Запуск MCP сервера...")

            # Команда для запуску
            cmd = [
                'python', '-m', 'github_models_mcp.server',
                '--port', '3000',
                '--host', 'localhost'
            ]

            # Запускаємо в фоновому режимі
            self.server_process = subprocess.Popen(
                cmd,
                cwd=str(self.project_root),
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                start_new_session=True,
                env={**os.environ, 'PYTHONPATH': str(self.project_root)}
            )

            # Чекаємо трохи для ініціалізації
            time.sleep(2)

            # Перевіряємо чи процес запустився
            if self.server_process.poll() is None:
                self.server_pid = self.server_process.pid
                self.start_time = time.time()

                # Зберігаємо PID
                self.pid_file.write_text(str(self.server_pid))

                self.logger.info(
                    f"MCP сервер запущено з PID: {self.server_pid}")
                return {
                    'success': True,
                    'message': f'MCP сервер запущено з PID: {self.server_pid}',
                    'pid': self.server_pid
                }
            else:
                # Процес завершився з помилкою
                stdout, stderr = self.server_process.communicate()
                error_msg = stderr.decode() if stderr else stdout.decode()
                self.logger.error(f"Помилка запуску MCP сервера: {error_msg}")
                return {
                    'success': False,
                    'message': f'Помилка запуску: {error_msg}',
                    'pid': None
                }

        except Exception as e:
            self.logger.error(f"Помилка запуску сервера: {e}")
            return {
                'success': False,
                'message': f'Помилка запуску: {str(e)}',
                'pid': None
            }

    def stop_server(self) -> Dict[str, Any]:
        """Зупиняє MCP сервер."""
        if not self.is_running():
            return {
                'success': True,
                'message': 'MCP сервер вже зупинений'
            }

        try:
            self.logger.info(f"Зупинка MCP сервера з PID: {self.server_pid}")

            # Спробуємо зупинити процес
            if self.server_process and self.server_process.poll() is None:
                self.server_process.terminate()
                time.sleep(2)
                if self.server_process.poll() is None:
                    self.server_process.kill()
            else:
                # Зупиняємо через PID
                process = psutil.Process(self.server_pid)
                process.terminate()
                time.sleep(2)
                if process.is_running():
                    process.kill()

            # Очищуємо PID файл
            self.pid_file.unlink(missing_ok=True)

            # Очищуємо внутрішні змінні
            self.server_process = None
            self.server_pid = None
            self.start_time = None

            self.logger.info("MCP сервер зупинено")
            return {
                'success': True,
                'message': 'MCP сервер зупинено'
            }

        except Exception as e:
            self.logger.error(f"Помилка зупинки сервера: {e}")
            return {
                'success': False,
                'message': f'Помилка зупинки: {str(e)}'
            }

    def restart_server(self) -> Dict[str, Any]:
        """Перезапускає MCP сервер."""
        self.logger.info("Перезапуск MCP сервера...")

        # Зупиняємо
        stop_result = self.stop_server()
        if not stop_result['success']:
            return stop_result

        # Чекаємо трохи
        time.sleep(1)

        # Запускаємо
        return self.start_server()


# Глобальний екземпляр менеджера
server_manager = MCPServerManager()
