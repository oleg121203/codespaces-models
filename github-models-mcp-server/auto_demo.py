#!/usr/bin/env python3
"""
Автоматична демонстрація інтегрованого CLI з командами
"""

import asyncio
import os

from github_models_mcp.cli.integrated_client import MCPCLIClient


async def automated_demo():
    """Автоматична демонстрація з виконанням команд."""
    print("🚀 Автоматична демонстрація інтегрованого CLI")
    print("=" * 60)

    if not os.getenv("GITHUB_TOKEN"):
        print("❌ GITHUB_TOKEN не встановлено")
        return

    client = MCPCLIClient()
    await client.initialize()

    print("✅ CLI ініціалізовано")

    # Список команд для демонстрації
    demo_commands = [
        "status",
        "history",
        "reasoning 'Поясни архітектуру MCP в одному реченні'",
        "analyze-status",
        "clear"
    ]

    print("\n🔄 Виконання демонстраційних команд:")

    for cmd in demo_commands:
        print(f"\n💡 Виконую команду: '{cmd}'")
        print("-" * 40)
        try:
            result = await client.handle_command(cmd)
            if result:
                print(f"✅ Результат: {result}")
            else:
                print("✅ Команда виконана")
        except Exception as e:
            print(f"⚠️ Помилка: {e}")

    print("\n🎉 Автоматична демонстрація завершена!")
    print("✨ Всі системи готові до роботи!")

if __name__ == "__main__":
    asyncio.run(automated_demo())
