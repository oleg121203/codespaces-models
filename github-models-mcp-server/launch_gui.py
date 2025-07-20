#!/usr/bin/env python3
"""
GitHub Models MCP Server GUI Launcher
Скрипт запуска GUI для GitHub Models MCP Server
"""

import os
import sys
import subprocess
from pathlib import Path


def check_dependencies():
    """Проверка зависимостей."""
    try:
        import customtkinter
        import tkinter
        print("✓ GUI зависимости установлены")
        return True
    except ImportError as e:
        print(f"✗ Отсутствует зависимость: {e}")
        print("Установите зависимости: pip install -r gui/requirements.txt")
        return False


def setup_environment():
    """Настройка окружения."""
    # Добавление src в PYTHONPATH
    src_path = Path(__file__).parent / "src"
    if str(src_path) not in sys.path:
        sys.path.insert(0, str(src_path))

    # Настройка переменных окружения
    os.environ["PYTHONPATH"] = str(src_path)

    print("✓ Окружение настроено")


def launch_gui():
    """Запуск GUI."""
    try:
        # Импорт и запуск основного приложения
        from gui.main import GitHubModelsGUI

        print("🚀 Запуск GitHub Models MCP Server GUI...")
        app = GitHubModelsGUI()
        app.run()

    except ImportError as e:
        print(f"✗ Ошибка импорта: {e}")
        print("Убедитесь, что вы находитесь в корневой папке проекта")
        return False
    except Exception as e:
        print(f"✗ Ошибка запуска: {e}")
        return False

    return True


def main():
    """Главная функция."""
    print("=" * 50)
    print("GitHub Models MCP Server GUI")
    print("=" * 50)

    # Проверка зависимостей
    if not check_dependencies():
        sys.exit(1)

    # Настройка окружения
    setup_environment()

    # Запуск GUI
    if not launch_gui():
        sys.exit(1)

    print("\n👋 Спасибо за использование GitHub Models MCP Server GUI!")


if __name__ == "__main__":
    main()
