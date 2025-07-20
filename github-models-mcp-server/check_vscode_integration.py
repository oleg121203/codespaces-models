#!/usr/bin/env python3
"""
Скрипт для проверки интеграции с VS Code.
Проверяет настройки и наличие необходимых расширений.
"""

import os
import json
import sys
import subprocess
from pathlib import Path


def check_vs_code_settings():
    """Проверка настроек VS Code для интеграции MCP сервера."""
    print("🔍 Проверка интеграции с VS Code...")

    # Проверка наличия директории .vscode
    vscode_dir = Path('./.vscode')
    if not vscode_dir.exists():
        print("⚠️ Директория .vscode не найдена!")
        print("   Создайте директорию .vscode в корне проекта.")
        return False

    # Проверка наличия settings.json
    settings_path = vscode_dir / 'settings.json'
    if not settings_path.exists():
        print("⚠️ Файл settings.json не найден!")
        print("   Создайте файл .vscode/settings.json согласно документации.")
        return False

    # Чтение settings.json
    try:
        with open(settings_path, 'r') as f:
            settings = json.load(f)

        # Проверка настроек MCP
        if 'mcp.servers' not in settings:
            print("⚠️ Настройки 'mcp.servers' не найдены в settings.json!")
            return False

        if 'github-models' not in settings.get('mcp.servers', {}):
            print("⚠️ Сервер 'github-models' не настроен в settings.json!")
            return False

        # Проверка настроек участников чата
        if 'copilot.chat.participants' not in settings:
            print("⚠️ Настройки 'copilot.chat.participants' не найдены в settings.json!")
            return False

        if 'github-models' not in settings.get('copilot.chat.participants', {}):
            print("⚠️ Участник 'github-models' не настроен в settings.json!")
            return False

        print("✅ Настройки VS Code корректны!")
        return True

    except json.JSONDecodeError:
        print("❌ Ошибка чтения settings.json! Файл содержит невалидный JSON.")
        return False
    except Exception as e:
        print(f"❌ Ошибка проверки настроек VS Code: {str(e)}")
        return False


def check_vs_code_extensions():
    """Проверка наличия необходимых расширений VS Code."""
    print("\n🔌 Проверка расширений VS Code...")

    try:
        # Проверка доступности команды code
        result = subprocess.run(
            ['which', 'code'], capture_output=True, text=True)
        if result.returncode != 0:
            print("⚠️ Команда 'code' не найдена. Невозможно проверить расширения.")
            return False

        # Список необходимых расширений
        required_extensions = [
            ('automatalabs.copilot-mcp', 'Copilot MCP'),
            ('github.copilot', 'GitHub Copilot'),
            ('github.copilot-chat', 'GitHub Copilot Chat')
        ]

        # Получение списка установленных расширений
        result = subprocess.run(
            ['code', '--list-extensions'], capture_output=True, text=True)
        if result.returncode != 0:
            print(f"❌ Не удалось получить список расширений: {result.stderr}")
            return False

        installed_extensions = result.stdout.splitlines()

        # Проверка наличия необходимых расширений
        missing_extensions = []
        for ext_id, ext_name in required_extensions:
            if ext_id.lower() not in [ext.lower() for ext in installed_extensions]:
                missing_extensions.append((ext_id, ext_name))

        if missing_extensions:
            print("⚠️ Отсутствуют необходимые расширения:")
            for ext_id, ext_name in missing_extensions:
                print(f"   - {ext_name} ({ext_id})")
            print("\n   Установите их с помощью команды:")
            for ext_id, _ in missing_extensions:
                print(f"   code --install-extension {ext_id}")
            return False

        print("✅ Все необходимые расширения установлены!")
        return True

    except Exception as e:
        print(f"❌ Ошибка проверки расширений VS Code: {str(e)}")
        return False


def check_environment():
    """Проверка переменных окружения."""
    print("\n🌍 Проверка переменных окружения...")

    # Проверка GITHUB_TOKEN
    if 'GITHUB_TOKEN' not in os.environ:
        print("⚠️ Переменная GITHUB_TOKEN не установлена!")
        print("   Установите её с помощью команды:")
        print("   export GITHUB_TOKEN=your_token_here")
        return False

    print("✅ Переменные окружения настроены корректно!")
    return True


def main():
    """Основная функция проверки."""
    print("🚀 Проверка интеграции GitHub Models MCP Server с VS Code\n" + "=" * 60)

    settings_ok = check_vs_code_settings()
    extensions_ok = check_vs_code_extensions()
    env_ok = check_environment()

    print("\n📊 Результаты проверки:")
    print(f"   - Настройки VS Code: {'✅' if settings_ok else '❌'}")
    print(f"   - Расширения VS Code: {'✅' if extensions_ok else '❌'}")
    print(f"   - Переменные окружения: {'✅' if env_ok else '❌'}")

    if settings_ok and extensions_ok and env_ok:
        print("\n🎉 Поздравляем! Ваша интеграция с VS Code настроена корректно.")
        print("   Теперь вы можете использовать GitHub Models MCP Server в VS Code.")
        print("   Запустите сервер с помощью команды:")
        print("   ./start_mcp_server.sh")
    else:
        print("\n⚠️ Интеграция с VS Code требует настройки.")
        print("   Следуйте инструкциям выше для исправления проблем.")
        print("   Дополнительная информация в файле VSCODE_INTEGRATION.md")


if __name__ == "__main__":
    main()
