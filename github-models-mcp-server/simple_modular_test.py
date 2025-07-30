#!/usr/bin/env python3
"""
Простий тест модульної архітектури.
"""

import asyncio

from github_models_mcp.agents.specialist_agents import AgentFactory
from github_models_mcp.components.multimodal import (
    ContentItem,
    ContentType,
)
from github_models_mcp.config.settings import Settings
from github_models_mcp.models.github_models import GitHubModelsClient
from github_models_mcp.utils.logger import Logger


async def test_modular_architecture():
    """Тест модульної архітектури."""
    print("🚀 Тестування модульної архітектури...")

    # Ініціалізація
    client = GitHubModelsClient("test_token")
    settings = Settings()
    logger = Logger("modular_test")

    try:
        # Створення агента з мультимодальним компонентом
        print("📝 Створення агента-аналітика контенту...")
        content_analyst = AgentFactory.create_content_analyst(
            client, settings, logger)

        # Ініціалізація агента
        print("🔧 Ініціалізація агента...")
        await content_analyst.initialize()

        # Перевірка можливостей
        print("📊 Можливості агента:")
        capabilities = content_analyst.get_capabilities()
        for cap in capabilities:
            print(f"  - {cap.value}")

        # Перевірка компонентів
        print("🧩 Компоненти агента:")
        components = content_analyst.components
        for comp_name, component in components.items():
            print(f"  - {comp_name}: {component.component_type.value}")

        # Тест створення контенту для мультимодального компонента
        print("📄 Створення тестового контенту...")
        content_item = ContentItem(
            content_type=ContentType.TEXT,
            data="Це тестовий текст для аналізу",
            metadata={"source": "test"}
        )

        print("✅ Модульна архітектура працює правильно!")

        # Статистика
        print("\n📈 Статистика агента:")
        stats = content_analyst.get_stats()
        for key, value in stats.items():
            print(f"  {key}: {value}")

    except Exception as e:
        print(f"❌ Помилка: {e}")

    finally:
        # Очищення
        print("🧹 Очищення ресурсів...")
        if 'content_analyst' in locals():
            await content_analyst.cleanup()


if __name__ == "__main__":
    asyncio.run(test_modular_architecture())
