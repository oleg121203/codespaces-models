#!/usr/bin/env python3
"""
Тест інтеграції AI моделей з GitHub Copilot Chat
"""

import json
import sys
sys.path.append('/workspaces/codespaces-models/github-models-mcp-server')


def check_copilot_integration():
    """Перевіряє інтеграцію з Copilot Chat."""

    print("🔍 Перевірка інтеграції з GitHub Copilot Chat")
    print("=" * 50)

    # 1. Перевірка VS Code налаштувань
    print("1️⃣ Перевірка VS Code налаштувань...")

    try:
        with open('/workspaces/codespaces-models/.vscode/settings.json', 'r') as f:
            settings = json.load(f)

        # Перевірка MCP налаштувань
        if 'copilot-mcp.mcpServers' in settings:
            mcp_servers = settings['copilot-mcp.mcpServers']
            print(f"   ✅ MCP сервери налаштовано: {len(mcp_servers)}")

            for server_name, config in mcp_servers.items():
                print(
                    f"      • {server_name}: {config.get('name', 'Unknown')}")
        else:
            print("   ❌ MCP сервери не налаштовано")

        # Перевірка AI моделей
        if 'copilot-mcp.aiModels' in settings:
            ai_models = settings['copilot-mcp.aiModels']
            print(f"   ✅ AI моделі налаштовано: {len(ai_models)}")

            enabled_models = [
                name for name, config in ai_models.items() if config.get('enabled', False)]
            print(f"   🎯 Увімкнено моделей: {len(enabled_models)}")

            for model_name in enabled_models[:5]:  # Показуємо перші 5
                model_config = ai_models[model_name]
                print(f"      • {model_config.get('name', model_name)}")

            if len(enabled_models) > 5:
                print(f"      ... і ще {len(enabled_models) - 5} моделей")
        else:
            print("   ❌ AI моделі не налаштовано")

    except Exception as e:
        print(f"   ❌ Помилка читання налаштувань: {e}")

    # 2. Перевірка MCP конфігурації
    print(f"\n2️⃣ Перевірка MCP конфігурації...")

    try:
        with open('/workspaces/codespaces-models/github-models-mcp-server/config/mcp_config.json', 'r') as f:
            mcp_config = json.load(f)

        if 'mcpServers' in mcp_config:
            servers = mcp_config['mcpServers']
            print(f"   ✅ MCP сервери в конфігурації: {len(servers)}")

            for server_name, config in servers.items():
                print(f"      • {server_name}")
                print(f"        Команда: {config.get('command', 'Unknown')}")
                print(f"        Аргументи: {config.get('args', [])}")
        else:
            print("   ❌ MCP сервери не знайдено в конфігурації")

    except Exception as e:
        print(f"   ❌ Помилка читання MCP конфігурації: {e}")

    # 3. Перевірка доступних моделей
    print(f"\n3️⃣ Перевірка доступних AI моделей...")

    try:
        from github_models_mcp.config.settings import get_settings
        settings = get_settings()

        print(f"   ✅ Моделі в налаштуваннях: {len(settings.models.models)}")
        print(f"   🎯 Модель за замовчуванням: {settings.models.default_model}")

        # Показуємо топ-5 найшвидших моделей
        fast_models = [
            'llama-3.1-8b',
            'phi-3-mini-4k',
            'mistral-nemo',
            'gpt-4o-mini',
            'phi-3.5-mini'
        ]

        print(f"   🚀 Топ швидких моделей:")
        for alias in fast_models:
            if alias in settings.models.models:
                real_name = settings.models.models[alias]
                print(f"      • {alias} → {real_name}")

    except Exception as e:
        print(f"   ❌ Помилка завантаження AI моделей: {e}")

    # 4. Рекомендації для використання
    print(f"\n4️⃣ Рекомендації для використання в Copilot Chat:")
    print(f"   💬 В Copilot Chat можете використовувати:")
    print(f"      • @github-llama-3-1-8b для швидких відповідей")
    print(f"      • @github-gpt-4o для складних задач")
    print(f"      • @github-phi-3-mini-4k для коду")
    print(f"      • @github-mistral-nemo для аналізу")

    print(f"\n   ⚙️ Команди MCP в чаті:")
    print(f"      • /mcp list-models - список моделей")
    print(f"      • /mcp switch-model <model> - зміна моделі")
    print(f"      • /mcp status - статус сервера")

    print(f"\n🎉 Готово! AI моделі мають бути доступні в Copilot Chat!")


if __name__ == "__main__":
    check_copilot_integration()
