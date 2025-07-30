#!/usr/bin/env python3
"""
GitHub Models MCP CLI Client
"""

import asyncio
import os
import sys
from pathlib import Path
from typing import Any

from github_models_mcp.agents.behavior_modeling_agent import BehaviorModelingAgent
from github_models_mcp.agents.reasoning_agent import ReasoningAgent
from github_models_mcp.models.github_models import GitHubModelsClient

# Додаємо батьківський каталог до sys.path
current_dir = Path(__file__).parent
project_root = current_dir.parent.parent
sys.path.insert(0, str(project_root))


class MCPCLIClient:
    """CLI клієнт для GitHub Models MCP сервера."""

    def __init__(self):
        self.client: GitHubModelsClient | None = None
        self.reasoning_agent: ReasoningAgent | None = None
        self.behavior_agent: BehaviorModelingAgent | None = None
        self.history: list[str] = []
        self.current_behavior_model: Any = None

    async def initialize(self) -> bool:
        """Ініціалізація всіх клієнтів та агентів."""
        github_token = os.getenv("GITHUB_TOKEN")
        if not github_token:
            print("❌ GITHUB_TOKEN не знайдено в змінних середовища")
            print("💡 Запустіть: export GITHUB_TOKEN=your_token")
            return False

        try:
            # Ініціалізуємо клієнта GitHub Models
            self.client = GitHubModelsClient(token=github_token)

            # Ініціалізуємо reasoning agent
            self.reasoning_agent = ReasoningAgent(github_client=self.client)

            # Ініціалізуємо behavior modeling agent
            self.behavior_agent = BehaviorModelingAgent(
                github_client=self.client)

            print("✅ CLI клієнт успішно ініціалізовано")
            return True

        except Exception as e:
            print(f"❌ Помилка ініціалізації: {e}")
            return False

    async def chat(self, message: str) -> str:
        """Основний чат інтерфейс."""
        if not self.client:
            return "❌ Клієнт не ініціалізовано. Запустіть initialize() спочатку."

        if not self.reasoning_agent:
            return "❌ Reasoning agent не ініціалізовано."

        try:
            # Додаємо повідомлення до історії
            self.history.append(f"User: {message}")

            # Обробляємо через reasoning agent
            result = await self.reasoning_agent.multi_step_reasoning(message)

            # Перетворюємо результат у рядок
            if isinstance(result, dict):
                response = result.get("conclusion", str(result))
            else:
                response = str(result)

            # Додаємо відповідь до історії
            self.history.append(f"Assistant: {response}")

            return response

        except Exception as e:
            error_msg = f"❌ Помилка обробки: {e}"
            self.history.append(f"Error: {error_msg}")
            return error_msg

    async def create_behavior_model(self, project_analysis: dict[str, Any], user_goals: list[str]) -> Any:
        """Створення behavior моделі."""
        if not self.behavior_agent:
            return {"error": "Behavior agent не ініціалізовано"}

        try:
            model = await self.behavior_agent.create_behavior_model(project_analysis, user_goals)
            self.current_behavior_model = model
            return model

        except Exception as e:
            return {"error": f"Помилка створення behavior моделі: {e}"}

    async def apply_behavior_model(self, model: Any) -> dict[str, Any]:
        """Застосування behavior моделі."""
        if not self.behavior_agent:
            return {"error": "Behavior agent не ініціалізовано"}

        try:
            # Використовуємо метод apply_model_to_file замість apply_behavior_model
            result = await self.behavior_agent.apply_model_to_file(model, "temp_file.py", "# Generated code")
            return result

        except Exception as e:
            return {"error": f"Помилка застосування behavior моделі: {e}"}

    def get_history(self) -> list[str]:
        """Отримання історії розмови."""
        return self.history.copy()

    def clear_history(self):
        """Очищення історії."""
        self.history.clear()

    async def shutdown(self):
        """Закриття з'єднань."""
        if self.client:
            # Тут можна додати логіку закриття клієнта
            pass
        print("✅ CLI клієнт закрито")


async def main():
    """Основна функція для тестування CLI."""
    client = MCPCLIClient()

    # Ініціалізація
    if not await client.initialize():
        print("❌ Не вдалося ініціалізувати клієнт")
        return

    print("🚀 GitHub Models MCP CLI готовий!")
    print("💡 Введіть 'exit' для виходу")

    try:
        while True:
            user_input = input("\n> ").strip()

            if user_input.lower() in ['exit', 'quit', 'q']:
                break

            if not user_input:
                continue

            # Обробляємо запит
            response = await client.chat(user_input)
            print(f"\n🤖 {response}")

    except KeyboardInterrupt:
        print("\n\n👋 До побачення!")

    finally:
        await client.shutdown()


if __name__ == "__main__":
    asyncio.run(main())
