#!/usr/bin/env python3
"""
Демонстрація модульної архітектури агентів.

Показує як різні компоненти можуть працювати разом
як взаємодоповнючі складові більшого агента.
"""

import asyncio
import os
import sys

from typing import TYPE_CHECKING

from github_models_mcp.agents.specialist_agents import AgentFactory

if TYPE_CHECKING:
    from github_models_mcp.agents.specialist_agents import ContentAnalystAgent, UniversalAgent
from github_models_mcp.agents.modular_agent import AgentTask, AgentCapability
from github_models_mcp.components.multimodal import ContentItem, MultimodalComponent
from github_models_mcp.config.settings import Settings
from github_models_mcp.models.github_models import GitHubModelsClient
from github_models_mcp.utils.logger import Logger

# Додаємо шлях до проекту
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class ModularArchitectureDemo:
    """Демонстрація модульної архітектури."""

    def __init__(self):
        # Ініціалізація базових компонентів
        self.settings = Settings()
        self.logger = Logger("modular_demo")
        self.client = GitHubModelsClient(self.settings.github_token)

        # Створення агентів
        self.content_analyst: "ContentAnalystAgent | None" = None
        self.universal_agent: "UniversalAgent | None" = None

    async def initialize(self):
        """Ініціалізація агентів."""
        print("🔧 Ініціалізація модульних агентів...")

        # Створення агентів-спеціалістів
        self.content_analyst = AgentFactory.create_content_analyst(
            self.client, self.settings, self.logger
        )

        self.universal_agent = AgentFactory.create_universal_agent(
            self.client, self.settings, self.logger
        )

        # Ініціалізація агентів
        await self.content_analyst.initialize()
        await self.universal_agent.initialize()

        print("✅ Агенти ініціалізовано успішно!")
        self._print_agent_capabilities()

    def _print_agent_capabilities(self):
        """Виведення можливостей агентів."""
        agents = {
            "Content Analyst": self.content_analyst,
            "Universal Agent": self.universal_agent
        }

        print("\n📊 Можливості агентів:")
        for name, agent in agents.items():
            if agent is not None:
                capabilities = [cap.value for cap in agent.get_capabilities()]
                print(f"  {name}: {', '.join(capabilities)}")

    async def demo_basic_task_execution(self):
        """Демонстрація базового виконання завдань."""
        print("\n🚀 Демонстрація виконання завдань")

        if self.content_analyst is None:
            print("❌ Content analyst не ініціалізовано")
            return

        # Простий текстовий аналіз
        task = AgentTask(
            id="text_analysis_1",
            description="Аналіз простого тексту",
            input_data="Це простий текст для аналізу.",
            required_capabilities=[AgentCapability.ANALYSIS]
        )

        result = await self.content_analyst.execute_task(task)

        if result.success:
            print("✅ Завдання виконано успішно")
            print(f"   Результат: {result.result}")
            print(f"   Використані компоненти: {result.components_used}")
        else:
            print(f"❌ Помилка виконання: {result.error}")

    async def demo_multimodal_content(self):
        """Демонстрація роботи з мультимодальним контентом."""
        print("\n🖼️ Демонстрація мультимодального контенту")

        if self.universal_agent is None:
            print("❌ Universal agent не ініціалізовано")
            return

        # Створення мультимодального контенту
        content_items = [
            MultimodalComponent.create_text_item("Опис алгоритму сортування"),
            MultimodalComponent.create_code_item(
                "def bubble_sort(arr): pass", "python")
        ]

        task = AgentTask(
            id="multimodal_analysis_1",
            description="Аналіз мультимодального контенту",
            input_data=content_items,
            required_capabilities=[
                AgentCapability.MULTIMODAL, AgentCapability.ANALYSIS]
        )

        result = await self.universal_agent.execute_task(task)

        if result.success:
            print("✅ Мультимодальний аналіз виконано")
            print(f"   Компоненти: {result.components_used}")
        else:
            print(f"❌ Помилка: {result.error}")

    async def demo_component_pipeline(self):
        """Демонстрація pipeline обробки."""
        print("\n⚙️ Демонстрація component pipeline")

        if self.universal_agent is None:
            print("❌ Universal agent не ініціалізовано")
            return

        # Комплексне завдання
        task = AgentTask(
            id="complex_task_1",
            description="Комплексний аналіз та reasoning",
            input_data="Проаналізуй цей код та запропонуй покращення",
            required_capabilities=[
                AgentCapability.ANALYSIS,
                AgentCapability.REASONING,
                AgentCapability.MEMORY
            ]
        )

        result = await self.universal_agent.execute_task(task)

        if result.success:
            print("✅ Pipeline виконано успішно")
            # Замість execution_steps використовуємо наявні атрибути
            print(f"   Компоненти: {result.components_used}")
        else:
            print(f"❌ Помилка pipeline: {result.error}")

    async def cleanup(self):
        """Очищення ресурсів."""
        print("\n🧹 Очищення ресурсів...")

        if self.content_analyst:
            await self.content_analyst.cleanup()
        if self.universal_agent:
            await self.universal_agent.cleanup()

        print("✅ Ресурси очищено")

    async def run_all_demos(self):
        """Запуск всіх демонстрацій."""
        try:
            await self.initialize()
            await self.demo_basic_task_execution()
            await self.demo_multimodal_content()
            await self.demo_component_pipeline()
        except Exception as e:
            print(f"❌ Помилка демонстрації: {e}")
            self.logger.error(f"Demo error: {e}")
        finally:
            await self.cleanup()


async def main():
    """Головна функція демонстрації."""
    print("🏗️ Демонстрація модульної архітектури GitHub Models MCP")
    print("=" * 60)

    demo = ModularArchitectureDemo()
    await demo.run_all_demos()

    print("\n" + "=" * 60)
    print("✅ Демонстрація завершена!")


if __name__ == "__main__":
    asyncio.run(main())
