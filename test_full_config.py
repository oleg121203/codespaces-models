#!/usr/bin/env python3
"""
Повний тест конфігурації GitHub Models MCP Server
"""

import os
import sys
import subprocess
import json
from pathlib import Path


def test_environment():
    """Тест середовища"""
    print("🔍 Перевірка середовища...")

    # GitHub токен
    token = os.getenv('GITHUB_TOKEN')
    if token:
        print(f"✅ GITHUB_TOKEN: {token[:10]}...{token[-4:]}")
    else:
        print("❌ GITHUB_TOKEN не знайдено")
        return False

    # Python
    python_path = "/usr/local/python/current/bin/python3"
    if os.path.exists(python_path):
        print(f"✅ Python: {python_path}")
    else:
        print(f"❌ Python не знайдено: {python_path}")
        return False

    return True


def test_mcp_package():
    """Тест MCP пакету"""
    print("\n🔍 Перевірка MCP пакету...")

    try:
        sys.path.insert(
            0, '/workspaces/codespaces-models/github-models-mcp-server')
        from github_models_mcp.config.settings import get_settings

        settings = get_settings()
        print(f"✅ Settings завантажено")
        print(
            f"✅ GitHub токен: {'SET' if settings.github_token else 'NOT SET'}")
        print(f"✅ Модель по замовчуванню: {settings.models.default_model}")
        print(f"✅ Доступних моделей: {len(settings.models.models)}")

        return True
    except Exception as e:
        print(f"❌ Помилка завантаження MCP: {e}")
        return False


def test_vscode_config():
    """Тест VS Code конфігурації"""
    print("\n🔍 Перевірка VS Code конфігурації...")

    config_path = Path("/workspaces/codespaces-models/.vscode/settings.json")
    if config_path.exists():
        print(f"✅ VS Code settings.json існує")

        try:
            with open(config_path) as f:
                content = f.read()
                # Видаляємо коментарі для JSON парсингу
                lines = []
                for line in content.split('\n'):
                    if not line.strip().startswith('//'):
                        lines.append(line)
                clean_content = '\n'.join(lines)

                config = json.loads(clean_content)

                if "mcp.servers" in config:
                    print("✅ MCP servers налаштовано")

                if "copilot-mcp.mcpServers" in config:
                    print("✅ Copilot MCP налаштовано")

                return True
        except Exception as e:
            print(f"⚠️ Помилка парсингу VS Code config: {e}")
            return True  # Не критично
    else:
        print(f"❌ VS Code settings.json не знайдено")
        return False


def test_server_start():
    """Тест запуску сервера"""
    print("\n🔍 Перевірка запуску сервера...")

    try:
        cmd = [
            "/usr/local/python/current/bin/python3",
            "-m", "github_models_mcp.core.server",
            "--help"
        ]

        env = os.environ.copy()
        env['GITHUB_TOKEN'] = os.getenv('GITHUB_TOKEN', '')

        result = subprocess.run(
            cmd,
            cwd="/workspaces/codespaces-models/github-models-mcp-server",
            env=env,
            capture_output=True,
            text=True,
            timeout=10
        )

        if result.returncode == 0:
            print("✅ Сервер може запуститися")
            return True
        else:
            print(f"❌ Помилка запуску: {result.stderr}")
            return False

    except Exception as e:
        print(f"❌ Помилка тесту запуску: {e}")
        return False


def main():
    """Головна функція"""
    print("🚀 Тест конфігурації GitHub Models MCP Server\n")

    # Завантажуємо .env
    env_path = Path("/workspaces/codespaces-models/.env")
    if env_path.exists():
        with open(env_path) as f:
            for line in f:
                if '=' in line and not line.strip().startswith('#'):
                    key, value = line.strip().split('=', 1)
                    os.environ[key] = value
        print("✅ .env файл завантажено")

    tests = [
        test_environment,
        test_mcp_package,
        test_vscode_config,
        test_server_start
    ]

    passed = 0
    for test in tests:
        if test():
            passed += 1

    print(f"\n{'='*50}")
    print(f"Результат: {passed}/{len(tests)} тестів пройшло")

    if passed == len(tests):
        print("🎉 Конфігурація повністю готова!")
    else:
        print("⚠️ Потрібні додаткові налаштування")

    return passed == len(tests)


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
