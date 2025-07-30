#!/usr/bin/env python3
"""
Простой тест инициализации агентов.
"""

import asyncio
from github_models_mcp.agents.specialist_agents import AgentFactory
from github_models_mcp.config.settings import Settings
from github_models_mcp.models.github_models import GitHubModelsClient
from github_models_mcp.utils.logger import Logger


async def test_agents():
    """Тест инициализации агентов."""
    print("🧪 Тест инициализации агентов")

    try:
        # Инициализация базовых компонентов
        settings = Settings()
        logger = Logger("test")
        client = GitHubModelsClient(settings.github_token)

        print("✅ Базовые компоненты созданы")

        # Создание агентов
        content_analyst = AgentFactory.create_content_analyst(
            client, settings, logger)
        universal_agent = AgentFactory.create_universal_agent(
            client, settings, logger)

        print(
            f"✅ Агенты созданы: {type(content_analyst).__name__}, {type(universal_agent).__name__}")

        # Проверка методов
        if hasattr(content_analyst, 'execute_task'):
            print("✅ content_analyst имеет метод execute_task")
        else:
            print("❌ content_analyst НЕ имеет метод execute_task")

        if hasattr(universal_agent, 'execute_task'):
            print("✅ universal_agent имеет метод execute_task")
        else:
            print("❌ universal_agent НЕ имеет метод execute_task")

        # Инициализация агентов
        await content_analyst.initialize()
        await universal_agent.initialize()

        print("✅ Агенты инициализированы")

        # Показать возможности
        print(
            f"Content Analyst capabilities: {[cap.value for cap in content_analyst.get_capabilities()]}")
        print(
            f"Universal Agent capabilities: {[cap.value for cap in universal_agent.get_capabilities()]}")

    except Exception as e:
        print(f"❌ Ошибка теста: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    asyncio.run(test_agents())
