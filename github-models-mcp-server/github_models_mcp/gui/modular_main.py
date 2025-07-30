"""
Modular Web GUI launcher
Модульний запускач веб-інтерфейсу
"""

import os
import sys
from pathlib import Path

from .core import create_app, get_config, get_gui_logger

# Додавання шляху до модулів
current_dir = Path(__file__).parent
project_root = current_dir.parent.parent
sys.path.insert(0, str(project_root))


def run_modular_gui():
    """Запуск модульного веб-інтерфейсу."""
    logger = get_gui_logger()
    config = get_config()

    try:
        logger.info(
            "=== Запуск модульного GitHub Models MCP Server Web GUI ===")
        logger.info(f"Поточна папка: {os.getcwd()}")
        logger.info(f"Python версія: {sys.version}")

        # Створення застосунку
        app, socketio = create_app()

        # Перевірка конфігурації
        if not config.GITHUB_TOKEN:
            logger.warning("⚠️ GITHUB_TOKEN не встановлено!")
            logger.warning("Деякі функції будуть недоступні.")
            logger.warning("Встановіть GITHUB_TOKEN в змінні середовища.")

        # Інформація про запуск
        host = '0.0.0.0'
        port = 8080

        logger.info(f"🚀 Запуск модульного веб-сервера на http://{host}:{port}")
        logger.info("📱 Інтерфейс буде доступний за адресою:")
        logger.info(f"   • Головна сторінка: http://localhost:{port}/")
        logger.info(f"   • Агенти: http://localhost:{port}/agents")
        logger.info(f"   • API статус: http://localhost:{port}/api/status")

        # Запуск сервера
        socketio.run(
            app,
            host=host,
            port=port,
            debug=config.DEBUG,
            allow_unsafe_werkzeug=True
        )

    except KeyboardInterrupt:
        logger.info("⏹️ Модульний веб-сервер зупинено користувачем")

    except Exception as e:
        logger.error(
            f"❌ Помилка запуску модульного веб-сервера: {str(e)}", exc_info=True)
        sys.exit(1)


if __name__ == '__main__':
    run_modular_gui()
