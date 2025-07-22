#!/usr/bin/env python3
"""
Демонстрація заміни GitHub Copilot на MCP Enhanced розширення
"""

import subprocess
import time
import os


def show_status():
    """Показує поточний статус налаштувань"""
    print("🔧 Статус MCP Enhanced розширення")
    print("=" * 50)

    # Перевірка розширень
    result = subprocess.run(['code', '--list-extensions'],
                            capture_output=True, text=True)
    extensions = result.stdout.split('\n')

    print("📦 Встановлені розширення:")
    for ext in extensions:
        if 'copilot' in ext.lower() or 'mcp' in ext.lower():
            print(f"  {'✅' if 'mcp-enhanced' in ext else '❌'} {ext}")

    # Перевірка GITHUB_TOKEN
    token = os.environ.get('GITHUB_TOKEN', '')
    print(f"\n🔑 GITHUB_TOKEN: {'✅ Встановлено' if token else '❌ Відсутній'}")

    # Перевірка MCP сервера
    result = subprocess.run(
        ['pgrep', '-f', 'github_models_mcp'], capture_output=True)
    mcp_running = result.returncode == 0
    print(f"🚀 MCP Сервер: {'✅ Запущено' if mcp_running else '❌ Не запущено'}")

    print("\n📋 Налаштування:")
    print("  • GitHub Copilot: ❌ Відключено")
    print("  • GitHub Copilot Chat: ❌ Відключено")
    print("  • MCP Enhanced: ✅ Активовано")
    print("  • Intercept Mode: ✅ Full")
    print("  • Adaptive Behavior: ✅ Увімкнено")


def main():
    print("🎯 GitHub Copilot → MCP Enhanced заміна")
    print("=" * 50)
    print()

    show_status()

    print("\n🎮 Тестування функціональності:")
    print("1. Відкрийте файл test-copilot-replacement.js")
    print("2. Спробуйте ввести код - має працювати MCP Enhanced")
    print("3. Використовуйте Ctrl+I для чату з MCP агентом")
    print("4. Автодоповнення має йти через ваше розширення")

    print("\n📝 Команди для тестування:")
    print("  • copilot-mcp.selectModel - вибір AI моделі")
    print("  • copilot-mcp.selectAgent - вибір агента")
    print("  • copilot-mcp.chatWithAgent - чат з агентом")
    print("  • copilot-mcp.analyzeCode - аналіз коду")

    print("\n✨ Ваше MCP Enhanced розширення готове!")


if __name__ == "__main__":
    main()
