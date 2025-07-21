#!/usr/bin/env python3
"""
Демонстрація модульної архітектури агентів.

Показує як різні компоненти можуть працювати разом
як взаємодоповнючі складові більшого агента.
"""

import asyncio
import os
import sys

from github_models_mcp.agents.specialist_agents import AgentFactory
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
        self.content_analyst = None
        self.reasoning_agent = None
        self.tool_master = None
        self.universal_agent = None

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

        # Для reasoning_agent та tool_master використовуємо universal_agent
        self.reasoning_agent = self.universal_agent
        self.tool_master = self.universal_agent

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
            else:
                print(f"  {name}: агент не ініціалізовано")

    async def demo_component_composition(self):
        """Демонстрація композиції компонентів."""
        print("\n🧩 Демонстрація композиції компонентів")
        print("=" * 50)

        # Створення кастомного агента з певними компонентами
        print("1. Створення кастомного агента...")
        custom_agent = AgentFactory.create_custom_agent(
            name="DataProcessor",
            components=["multimodal", "analysis", "memory"],
            client=self.client,
            settings=self.settings,
            logger=self.logger
        )

        await custom_agent.initialize()
        print(
            f"   Можливості: {[cap.value for cap in custom_agent.get_capabilities()]}")

        # Динамічне додавання компонента
        print("2. Динамічне додавання компонента reasoning...")
        from github_models_mcp.components.reasoning import ReasoningComponent

        reasoning_comp = ReasoningComponent()
        custom_agent.add_component(reasoning_comp)

        print(
            f"   Оновлені можливості: {[cap.value for cap in custom_agent.get_capabilities()]}")

        return custom_agent

    async def demo_content_analysis_pipeline(self):
        """Демонстрація pipeline аналізу контенту."""
        print("\n📝 Демонстрація pipeline аналізу контенту")
        print("=" * 50)

        # Мультимодальний контент для аналізу
        content_items = [
            MultimodalComponent.create_text_item(
                "def fibonacci(n):\n"
                "    if n <= 1:\n"
                "        return n\n"
                "    return fibonacci(n-1) + fibonacci(n-2)"
            ),
            MultimodalComponent.create_text_item(
                "Цей код реалізує послідовність Фібоначчі рекурсивно. "
                "Проте такий підхід має експоненційну складність."
            )
        ]

        # Аналіз контенту
        from github_models_mcp.agents.modular_agent import AgentTask, AgentCapability

        task = AgentTask(
            id="multimodal_analysis_1",
            description="Аналіз мультимодального контенту",
            input_data=content_items,
            required_capabilities=[
                AgentCapability.ANALYSIS, AgentCapability.MULTIMODAL]
        )

        if self.content_analyst is None:
            raise RuntimeError("Failed to create content analyst")
        if self.universal_agent is None:
            raise RuntimeError("Failed to create universal agent")

        result = await self.content_analyst.execute_task(task)

        if result.success:
            print("✅ Аналіз контенту виконано успішно")
            print(f"   Використані компоненти: {result.components_used}")
            print(f"   Час виконання: {result.execution_time:.2f}с")
        else:
            print(f"❌ Помилка аналізу: {result.error}")

    async def demo_reasoning_pipeline(self):
        """Демонстрація pipeline мислення."""
        print("\n🧠 Демонстрація pipeline мислення")
        print("=" * 50)

        problem = (
            "Як оптимізувати алгоритм Фібоначчі для кращої продуктивності? "
            "Враховуйте різні підходи: мемоізацію, динамічне програмування, матричне множення."
        )

        # Логічне мислення
        if self.reasoning_agent is None:
            raise RuntimeError("Reasoning agent not initialized")
        logical_result = await self.reasoning_agent.handle_complex_request(
            problem, {"reasoning_type": "logical"}
        )

        if logical_result.success:
            print("✅ Логічний аналіз виконано")
            print(f"   Компоненти: {logical_result.components_used}")

        # Творче мислення
        creative_result = await self.reasoning_agent.handle_complex_request(
            "Як можна використати алгоритм Фібоначчі в неочікуваних сферах?",
            {"reasoning_type": "creative"}
        )

        if creative_result.success:
            print("✅ Творче мислення виконано")
            print(f"   Компоненти: {creative_result.components_used}")

    async def demo_cross_agent_collaboration(self):
        """Демонстрація співпраці між агентами."""
        print("\n🤝 Демонстрація співпраці між агентами")
        print("=" * 50)

        # Складне завдання що потребує різних агентів
        code_to_analyze = """
        import numpy as np
        import pandas as pd

        def process_data(data):
            # Потенційно небезпечна операція
            result = eval(data['formula'])
            return np.array(result)

        def main():
            data = {'formula': 'sum([1,2,3,4,5])'}
            return process_data(data)
        """

        print("1. Аналіз коду на безпеку...")
        if self.content_analyst is None:
            raise RuntimeError("Content analyst not initialized")
        security_analysis = await self.content_analyst.analyze_document(
            code_to_analyze, ["security", "code_quality"]
        )

        if security_analysis.success:
            print("   ✅ Аналіз безпеки виконано")

            # Мислення про покращення
            print("2. Пошук рішень для покращення...")
            if self.reasoning_agent is None:
                raise RuntimeError("Reasoning agent not initialized")
            improvement_task = await self.reasoning_agent.handle_complex_request(
                f"Як покращити безпеку цього коду: {code_to_analyze}",
                {"reasoning_type": "critical"}
            )

            if improvement_task.success:
                print("   ✅ Рішення знайдено")

                # Універсальний агент комбінує результати
                print("3. Комбінування результатів...")
                if self.universal_agent is None:
                    raise RuntimeError("Universal agent not initialized")
                combined_result = await self.universal_agent.handle_complex_request(
                    "Створи безпечну версію коду на основі аналізу та рекомендацій",
                    {
                        'original_code': code_to_analyze,
                        'security_analysis': security_analysis.result,
                        'improvement_suggestions': improvement_task.result
                    }
                )

                if combined_result.success:
                    print("   ✅ Комбінування виконано")
                    print(
                        f"   Загальні компоненти: {combined_result.components_used}")

    async def demo_component_interconnection(self):
        """Демонстрація взаємозв'язку компонентів."""
        print("\n🔗 Демонстрація взаємозв'язку компонентів")
        print("=" * 50)

        # Показуємо як компоненти можуть передавати дані один одному
        print("1. Пам'ять зберігає контекст...")

        # Збереження інформації в пам'ять
        if self.universal_agent is None:
            raise RuntimeError("Universal agent not initialized")
        learning_result = await self.universal_agent.handle_complex_request(
            "Запам'ятай інформацію з цієї взаємодії для майбутніх завдань",
            {
                'user_request': 'Аналіз алгоритмів',
                'response_quality': 0.9,
                'used_components': ['analysis', 'reasoning'],
                'context': 'Користувач цікавиться оптимізацією коду'
            }
        )

        if learning_result.success:
            print("   ✅ Контекст збережено в пам'ять")

        print("2. Мультимодальний компонент обробляє різні типи даних...")

        # Обробка різних типів контенту
        mixed_content = [
            MultimodalComponent.create_text_item("Алгоритм сортування:"),
            MultimodalComponent.create_code_item(
                "def quick_sort(arr):\n    if len(arr) <= 1:\n        return arr\n    ...",
                "python"
            ),
            MultimodalComponent.create_text_item(
                "Цей алгоритм має складність O(n log n)")
        ]

        if self.universal_agent is None:
            raise RuntimeError("Universal agent not initialized")
        multimodal_result = await self.universal_agent.handle_complex_request(
            "Проаналізуй цей мультимодальний контент",
            {'content_items': mixed_content}
        )

        if multimodal_result.success:
            print("   ✅ Мультимодальний контент оброблено")

        print("3. Аналітичний компонент використовує результати...")
        print("4. Reasoning компонент додає логічні висновки...")
        print("5. Всі компоненти працюють як єдина система!")

    async def demo_agent_stats(self):
        """Демонстрація статистики агентів."""
        print("\n📈 Статистика агентів")
        print("=" * 50)

        agents = {
            "Content Analyst": self.content_analyst,
            "Reasoning Agent": self.reasoning_agent,
            "Tool Master": self.tool_master,
            "Universal Agent": self.universal_agent
        }

        for name, agent in agents.items():
            stats = agent.get_stats()
            print(f"\n{name}:")
            print(f"  📋 Завдань виконано: {stats['total_tasks']}")
            print(f"  ✅ Успішних: {stats['successful_tasks']}")
            print(f"  ❌ Невдалих: {stats['failed_tasks']}")
            print(f"  🎯 Коефіцієнт успіху: {stats['success_rate']:.2%}")
            print(f"  🧩 Компоненти: {len(stats['components'])}")
            print(f"  ⚡ Можливості: {len(stats['capabilities'])}")

    async def run_demo(self):
        """Запуск повної демонстрації."""
        print("🚀 Демонстрація модульної архітектури агентів")
        print("=" * 60)

        try:
            # Ініціалізація
            await self.initialize()

            # Демонстрації
            await self.demo_component_composition()
            await self.demo_content_analysis_pipeline()
            await self.demo_reasoning_pipeline()
            await self.demo_cross_agent_collaboration()
            await self.demo_component_interconnection()
            await self.demo_agent_stats()

            print("\n🎉 Демонстрація завершена успішно!")
            print("\nОсновні переваги модульної архітектури:")
            print("  🔧 Гнучкість: Компоненти можна легко додавати/видаляти")
            print("  🎯 Спеціалізація: Кожен агент оптимізований для своїх завдань")
            print("  🔗 Взаємодія: Компоненти працюють як взаємодоповнючі частини")
            print("  📈 Масштабованість: Легко додавати нові типи компонентів")
            print("  🛡️ Безпека: Ізоляція компонентів підвищує надійність")

        except Exception as e:
            print(f"❌ Помилка під час демонстрації: {e}")
            import traceback
            traceback.print_exc()

        finally:
            # Очищення ресурсів
            if self.content_analyst:
                await self.content_analyst.cleanup()
            if self.reasoning_agent:
                await self.reasoning_agent.cleanup()
            if self.tool_master:
                await self.tool_master.cleanup()
            if self.universal_agent:
                await self.universal_agent.cleanup()

            print("\n🔄 Ресурси очищено")


async def main():
    """Головна функція."""
    demo = ModularArchitectureDemo()
    await demo.run_demo()


if __name__ == "__main__":
    # Перевірка наявності GitHub токена
    if not os.getenv('GITHUB_TOKEN'):
        print("⚠️  Увага: GITHUB_TOKEN не встановлено")
        print("   Встановіть токен для повної функціональності:")
        print("   export GITHUB_TOKEN='your_token_here'")
        print()

    # Запуск демонстрації
    asyncio.run(main())
