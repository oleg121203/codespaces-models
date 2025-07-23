#!/usr/bin/env python3
"""
Тестовий скрипт для перевірки конфігурації MCP Extension
"""

# pyright: reportMissingImports=false
# type: ignore

import json
import os
import subprocess
import sys
import time
from pathlib import Path

# Додаємо шлях до github-models-mcp-server для імпорту
sys.path.insert(0, str(Path(__file__).parent / "github-models-mcp-server"))

# Завантаження .env файлу
try:
    from dotenv import load_dotenv
    env_path = Path(__file__).parent / '.env'
    if env_path.exists():
        load_dotenv(env_path)
        print(f"✅ Завантажено .env з {env_path}")
    else:
        load_dotenv()
        print("✅ Завантажено .env з поточної директорії")
except ImportError:
    print("⚠️ python-dotenv не встановлено, .env файли не завантажуються")


def test_mcp_server():
    """Тестує MCP сервер"""
    print("🔧 Тестування MCP сервера...")

    try:
        # Додаткові шляхи для пошуку модуля
        possible_paths = [
            "/workspaces/codespaces-models/github-models-mcp-server",
            str(Path(__file__).parent / "github-models-mcp-server"),
        ]

        for path in possible_paths:
            if path not in sys.path:
                sys.path.insert(0, path)

        # Тест імпорту
        import github_models_mcp  # type: ignore
        print("✅ Модуль github_models_mcp імпортується")

        # Тест налаштувань
        from github_models_mcp.config.settings import Settings  # type: ignore
        settings = Settings()
        print(
            f"✅ Settings завантажуються (токен: {'✅' if settings.github_token else '❌'})")

        return True
    except Exception as e:
        print(f"❌ Помилка MCP сервера: {e}")
        print(f"   Перевірте встановлення: cd github-models-mcp-server && pip install -e .")
        return False


def test_vs_code_settings():
    """Тестує налаштування VS Code"""
    print("🔧 Тестування налаштувань VS Code...")

    settings_path = Path("/workspaces/codespaces-models/.vscode/settings.json")

    if not settings_path.exists():
        print("❌ Файл settings.json не знайдено")
        return False

    try:
        with open(settings_path) as f:
            # Прибираємо коментарі для валідного JSON
            content = []
            for line in f:
                if not line.strip().startswith("//"):
                    content.append(line)

            settings = json.loads(''.join(content))

        # Перевіряємо MCP налаштування
        if "copilot-mcp.mcpServers" in settings:
            servers = settings["copilot-mcp.mcpServers"]
            if "github-models" in servers:
                server_config = servers["github-models"]
                print(f"✅ MCP сервер налаштовано: {server_config['name']}")
                print(f"   Команда: {server_config['command']}")
                print(f"   Аргументи: {server_config['args']}")

                if "copilot-mcp.aiModels" in settings:
                    models = settings["copilot-mcp.aiModels"]
                    print(f"✅ AI моделі налаштовано: {len(models)} моделей")
                    for model_id, model_config in models.items():
                        print(
                            f"   - {model_config['name']} ({model_config['model']})")
                else:
                    print("⚠️  AI моделі не налаштовано")
            else:
                print("❌ MCP сервер github-models не знайдено")
                return False
        else:
            print("❌ MCP налаштування не знайдено")
            return False

        return True
    except Exception as e:
        print(f"❌ Помилка читання settings.json: {e}")
        return False


def test_extension_installed():
    """Перевіряє чи встановлене розширення"""
    print("🔧 Перевіряємо встановлення розширення...")

    try:
        result = subprocess.run(
            ["code", "--list-extensions"],
            capture_output=True,
            text=True,
            timeout=10
        )

        extensions = result.stdout.lower()
        if "mcp" in extensions:
            print("✅ MCP розширення встановлено")
            return True
        else:
            print("❌ MCP розширення не знайдено")
            print("Встановлені розширення:")
            for ext in result.stdout.split('\n'):
                if ext.strip():
                    print(f"   - {ext}")
            return False
    except Exception as e:
        print(f"❌ Помилка перевірки розширень: {e}")
        return False


def test_github_token():
    """Перевіряє GitHub токен"""
    print("🔧 Перевіряємо GitHub токен...")

    token = os.getenv("GITHUB_TOKEN")
    if not token:
        print("❌ GITHUB_TOKEN не встановлено")
        return False

    print(f"✅ GITHUB_TOKEN встановлено (довжина: {len(token)})")
    return True


def test_file_structure():
    """Перевіряє структуру файлів"""
    print("🔧 Перевіряємо структуру файлів...")

    required_files = [
        "/workspaces/codespaces-models/.devcontainer/devcontainer.json",
        "/workspaces/codespaces-models/.devcontainer/bootstrap",
        "/workspaces/codespaces-models/.devcontainer/validate_token.sh",
        "/workspaces/codespaces-models/scripts/setup_enhanced_mcp.sh",
        "/workspaces/codespaces-models/.vscode/settings.json",
        "/workspaces/codespaces-models/copilot-mcp-extension/copilot-mcp-enhanced-1.0.0.vsix",
    ]

    all_good = True
    for file_path in required_files:
        if os.path.exists(file_path):
            print(f"✅ {os.path.basename(file_path)}")
        else:
            print(f"❌ {file_path} не знайдено")
            all_good = False

    return all_good


def main():
    """Основна функція"""
    print("🚀 Тестування конфігурації Enhanced MCP Extension")
    print("=" * 60)

    tests = [
        ("Структура файлів", test_file_structure),
        ("GitHub токен", test_github_token),
        ("MCP сервер", test_mcp_server),
        ("Налаштування VS Code", test_vs_code_settings),
        ("Встановлення розширення", test_extension_installed),
    ]

    results = []
    for test_name, test_func in tests:
        print(f"\n📋 {test_name}:")
        success = test_func()
        results.append((test_name, success))
        print()

    print("=" * 60)
    print("📊 Підсумок тестування:")

    all_passed = True
    for test_name, success in results:
        status = "✅ ПРОЙДЕНО" if success else "❌ ПРОВАЛЕНО"
        print(f"   {test_name}: {status}")
        if not success:
            all_passed = False

    print("=" * 60)
    if all_passed:
        print("🎉 Всі тести пройдено! Конфігурація готова до роботи.")
    else:
        print("⚠️  Деякі тести провалено. Перевірте налаштування.")
        print("\n💡 Рекомендації:")
        print("   1. Встановіть GITHUB_TOKEN: export GITHUB_TOKEN=your_token")
        print("   2. Перезапустіть VS Code")
        print("   3. Перевірте встановлення розширення")

    return 0 if all_passed else 1


if __name__ == "__main__":
    sys.exit(main())
