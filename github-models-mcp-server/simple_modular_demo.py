#!/usr/bin/env python3
"""
Спрощена демонстрація модульної архітектури агентів.

Показує базову функціональність компонентів.
"""

import asyncio
import os
import sys

from github_models_mcp.agents.modular_agent import AgentCapability, AgentTask
from github_models_mcp.agents.specialist_agents import AgentFactory
from github_models_mcp.config.settings import Settings
from github_models_mcp.models.github_models import GitHubModelsClient
from github_models_mcp.utils.logger import Logger

# Додаємо шлях до проекту
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class SimpleModularDemo:
    """Спрощена демонстрація модульної архітектури."""

    def __init__(self):
        # Ініціалізація базових компонентів
        self.settings = Settings()
        self.logger = Logger("simple_demo")
        self.client = GitHubModelsClient(self.settings.github_token)

        # Агенти
        self.content_analyst = None
        self.universal_agent = None

    async def initialize(self):
        """Ініціалізація агентів."""
        print("🔧 Створення модульних агентів...")

        # Створення агентів
        self.content_analyst = AgentFactory.create_content_analyst(
            self.client, self.settings, self.logger
        )

        self.universal_agent = AgentFactory.create_universal_agent(
            self.client, self.settings, self.logger
        )

        # Ініціалізація
        await self.content_analyst.initialize()
        await self.universal_agent.initialize()

        print("✅ Агенти готові до роботи!")

        # Виведення можливостей
        print(
            f"\nContent Analyst має: {[cap.value for cap in self.content_analyst.get_capabilities()]}")
        print(
            f"Universal Agent має: {[cap.value for cap in self.universal_agent.get_capabilities()]}")

    async def demo_component_creation(self):
        """Демонстрація створення кастомного агента."""
        print("\n🧩 Створення кастомного агента з вибраними компонентами")
        print("=" * 55)

        # Створення агента тільки з аналізом та пам'яттю
        custom_agent = AgentFactory.create_custom_agent(
            name="AnalysisBot",
            components=["analysis", "memory"],
            client=self.client,
            settings=self.settings,
            logger=self.logger
        )

        await custom_agent.initialize()

        print(
            f"AnalysisBot створено з компонентами: {[cap.value for cap in custom_agent.get_capabilities()]}")

        # Динамічне додавання компонента
        print("Додаємо компонент мислення...")
        from github_models_mcp.components.reasoning import ReasoningComponent

        reasoning_comp = ReasoningComponent()
        custom_agent.add_component(reasoning_comp)

        print(
            f"Оновлені можливості: {[cap.value for cap in custom_agent.get_capabilities()]}")

        return custom_agent

    async def demo_simple_task(self):
        """Демонстрація виконання простого завдання."""
        print("\n📝 Виконання простого завдання")
        print("=" * 35)

        # Створення завдання
        task = AgentTask(
            id="demo_task_1",
            description="Проаналізуй цей код Python",
            input_data="def hello(): print('Hello, World!')",
            required_capabilities=[AgentCapability.ANALYSIS],
            parameters={
                'analysis_type': 'code',
                'language': 'python'
            }
        )

        print(f"Завдання: {task.description}")
        print(
            f"Потрібні можливості: {[cap.value for cap in task.required_capabilities]}")

        # Виконання завдання
        if self.content_analyst is None:
            raise RuntimeError("Content analyst not initialized")
        result = await self.content_analyst.execute_task(task)

        print(f"Результат: {'✅ Успіх' if result.success else '❌ Помилка'}")
        if result.error:
            print(f"Помилка: {result.error}")

        print(f"Використані компоненти: {result.components_used}")
        print(f"Час виконання: {result.execution_time:.2f}с")

        return result

    async def demo_complex_request(self):
        """Демонстрація складного запиту."""
        print("\n🤖 Складний запит до універсального агента")
        print("=" * 45)

        request = "Поясни як працює рекурсія в програмуванні"
        print(f"Запит: {request}")

        # Виконання через універсального агента
        if self.universal_agent is None:
            raise RuntimeError("Universal agent not initialized")
        result = await self.universal_agent.handle_complex_request(request)

        print(f"Результат: {'✅ Успіх' if result.success else '❌ Помилка'}")
        if result.error:
            print(f"Помилка: {result.error}")

        print(f"Використані компоненти: {result.components_used}")
        print(f"Час виконання: {result.execution_time:.2f}с")

        return result

    async def demo_agent_stats(self):
        """Демонстрація статистики агентів."""
        print("\n📊 Статистика роботи агентів")
        print("=" * 30)

        agents = {
            "Content Analyst": self.content_analyst,
            "Universal Agent": self.universal_agent
        }

        for name, agent in agents.items():
            stats = agent.get_stats()
            print(f"\n{name}:")
            print(f"  📋 Всього завдань: {stats['total_tasks']}")
            print(f"  ✅ Успішних: {stats['successful_tasks']}")
            print(f"  ❌ Невдалих: {stats['failed_tasks']}")
            print(f"  🎯 Успішність: {stats['success_rate']:.1%}")
            print(f"  🧩 Компонентів: {len(stats['components'])}")

    async def run_demo(self):
        """Запуск демонстрації."""
        print("🚀 Спрощена демонстрація модульних агентів")
        print("=" * 50)

        try:
            # Ініціалізація
            await self.initialize()

            # Демонстрації
            await self.demo_component_creation()
            await self.demo_simple_task()
            await self.demo_complex_request()
            await self.demo_agent_stats()

            print("\n🎉 Демонстрація завершена!")
            print("\n💡 Ключові переваги модульної архітектури:")
            print("  🔧 Гнучкість - легко додавати/видаляти компоненти")
            print("  🎯 Спеціалізація - кожен агент має свою роль")
            print("  🔗 Композиція - компоненти працюють разом")
            print("  📈 Масштабованість - просто розширювати")

        except Exception as e:
            print(f"❌ Помилка: {e}")
            import traceback
            traceback.print_exc()

        finally:
            # Очищення
            if self.content_analyst:
                await self.content_analyst.cleanup()
            if self.universal_agent:
                await self.universal_agent.cleanup()

            print("\n🔄 Ресурси очищено")


async def main():
    """Головна функція."""
    demo = SimpleModularDemo()
    await demo.run_demo()


if __name__ == "__main__":
    # Перевірка GitHub токена
    if not os.getenv('GITHUB_TOKEN'):
        print("⚠️  Увага: GITHUB_TOKEN не встановлено")
        print("   Деякі функції можуть працювати неповноцінно")
        print()

    # Запуск
    asyncio.run(main())
