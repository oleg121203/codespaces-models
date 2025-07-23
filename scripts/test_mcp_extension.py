#!/usr/bin/env python3
"""
Тест активації MCP розширення та доступності моделей
"""

import json
import subprocess
import time


def test_mcp_extension():
    """Тестує активацію MCP розширення."""

    print("🔍 Тестування MCP розширення")
    print("=" * 50)

    # 1. Перевірка встановлених розширень
    print("1️⃣ Перевірка встановлених розширень...")

    try:
        result = subprocess.run(['code', '--list-extensions'],
                                capture_output=True, text=True)
        extensions = result.stdout.strip().split('\n')

        copilot_extensions = [
            ext for ext in extensions if 'copilot' in ext.lower() or 'mcp' in ext.lower()]

        print(
            f"   📦 Знайдено Copilot/MCP розширень: {len(copilot_extensions)}")
        for ext in copilot_extensions:
            print(f"      • {ext}")

        # Перевіряємо наше розширення
        mcp_enhanced = any('mcp-enhanced' in ext for ext in extensions)
        if mcp_enhanced:
            print(f"   ✅ MCP Enhanced встановлено")
        else:
            print(f"   ❌ MCP Enhanced НЕ встановлено")

    except Exception as e:
        print(f"   ❌ Помилка перевірки розширень: {e}")

    # 2. Перевірка конфігурації
    print(f"\n2️⃣ Перевірка VS Code конфігурації...")

    try:
        with open('/workspaces/codespaces-models/.vscode/settings.json', 'r') as f:
            config = json.load(f)

        # Перевірка MCP налаштувань
        mcp_servers = config.get('copilot-mcp.mcpServers', {})
        ai_models = config.get('copilot-mcp.aiModels', {})
        intercept_mode = config.get('copilot-mcp.interceptMode', 'none')

        print(f"   🔧 Режим перехоплення: {intercept_mode}")
        print(f"   🖥️  MCP сервери: {len(mcp_servers)}")
        print(f"   🤖 AI моделі: {len(ai_models)}")

        if intercept_mode == 'full':
            print(f"   ✅ Повне перехоплення Copilot активне")
        else:
            print(f"   ⚠️  Перехоплення не в режимі 'full'")

    except Exception as e:
        print(f"   ❌ Помилка читання конфігурації: {e}")

    # 3. Перевірка процесів MCP
    print(f"\n3️⃣ Перевірка MCP процесів...")

    try:
        result = subprocess.run(['ps', 'aux'], capture_output=True, text=True)
        processes = result.stdout

        mcp_processes = [line for line in processes.split(
            '\n') if 'mcp' in line.lower()]

        print(f"   🔄 Знайдено MCP процесів: {len(mcp_processes)}")
        for proc in mcp_processes[:3]:  # Показуємо перші 3
            if proc.strip():
                parts = proc.split()
                if len(parts) > 10:
                    print(f"      • PID {parts[1]}: ...{proc[-60:]}")

    except Exception as e:
        print(f"   ❌ Помилка перевірки процесів: {e}")

    # 4. Інструкції для користувача
    print(f"\n4️⃣ Інструкції для активації:")
    print(f"   💡 Для активації MCP Enhanced:")
    print(f"      1. Перезавантажте VS Code (Ctrl+Shift+P → 'Developer: Reload Window')")
    print(f"      2. Відкрийте Command Palette (Ctrl+Shift+P)")
    print(f"      3. Знайдіть команди 'Copilot MCP'")
    print(f"      4. Або відкрийте Explorer та знайдіть 'MCP Servers' panel")

    print(f"\n   🎯 Якщо MCP Enhanced активне, ви побачите:")
    print(f"      • Нову Activity Bar іконку 'Copilot MCP' (🚀)")
    print(f"      • MCP Servers panel в Explorer")
    print(f"      • AI Models panel в Explorer")
    print(f"      • Команди 'copilot-mcp.*' в Command Palette")

    print(f"\n   💬 Для використання AI моделей:")
    print(f"      • Відкрийте Copilot Chat")
    print(f"      • Спробуйте команди: @github-llama-3-1-8b, @github-gpt-4o")
    print(f"      • Або використовуйте Command Palette → 'Chat with Agent'")


if __name__ == "__main__":
    test_mcp_extension()
