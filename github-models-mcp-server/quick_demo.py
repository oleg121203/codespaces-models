#!/usr/bin/env python3
"""
Швидка демонстрація об'єднаних систем MCP сервера
"""

import asyncio
import os

from github_models_mcp.cli.integrated_client import MCPCLIClient


async def quick_demo():
    """Швидка демонстрація всіх можливостей."""
    print("🚀 Швидка демонстрація об'єднаних систем MCP")
    print("=" * 60)

    # Перевірка GITHUB_TOKEN
    if not os.getenv("GITHUB_TOKEN"):
        print("❌ GITHUB_TOKEN не встановлено")
        return

    # Створюємо клієнта
    client = MCPCLIClient()

    print("✅ Інтегрований CLI створено")
    print("🔧 Доступні компоненти:")

    # Показуємо статус компонентів
    components = {
        "🧠 Reasoning Agent": "Багатоетапне міркування",
        "🔍 Ultra Deep Analyzer": "Глибокий аналіз проектів",
        "🎯 Behavior Modeling": "Моделювання поведінки",
        "🎨 Multimodal AI": "Мультимодальний аналіз",
        "📝 Diff Creation": "Автоматичне створення змін",
        "🔄 Git Integration": "Інтеграція з Git"
    }

    for name, desc in components.items():
        print(f"  {name}: {desc}")

    print("\n📋 Основні команди:")
    print("  • help - довідка")
    print("  • analyze-project <path> - аналіз проекту")
    print("  • reasoning <query> - reasoning діалог")
    print("  • multimodal <type> <query> - мультимодальний аналіз")
    print("  • create-diff <file> - створення diff")
    print("  • integrate-all - об'єднання результатів")

    print("\n🎯 Приклад usage:")
    print("  1. analyze-project . - аналіз поточного проекту")
    print("  2. reasoning 'як покращити код?' - діалог reasoning")
    print("  3. integrate-all - об'єднання всіх результатів")

    # Симулюємо команди
    print("\n🔄 Демонстрація команд:")

    # Тест help
    print("\n💡 Команда: help")
    client.print_help()

    # Тест status
    print("\n💡 Команда: status")
    await client.show_status()

    print("\n✅ Демонстрація завершена!")
    print("🚀 Для повного використання запустіть:")
    print("   python -m github_models_mcp.cli.integrated_client")

if __name__ == "__main__":
    asyncio.run(quick_demo())
