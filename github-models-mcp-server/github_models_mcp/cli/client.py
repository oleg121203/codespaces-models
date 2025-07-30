#!/usr/bin/env python3
"""
GitHub Models MCP CLI Client
"""

import asyncio
import os
import sys
from datetime import datetime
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

    def create_behavior_model(self, base_prompt: str) -> Any:
        """Create behavior model from prompt."""
        try:
            if not self.behavior_agent:
                if not self.client:
                    raise ValueError("Client not initialized")
                self.behavior_agent = BehaviorModelingAgent(
                    github_client=self.client)

            # Створюємо просту модель з базового промпта
            project_analysis = {"prompt": base_prompt, "context": "CLI input"}
            user_goals = [base_prompt]

            # В синхронному режимі просто повертаємо базову структуру
            model = {
                "model_id": f"cli_model_{len(self.history)}",
                "prompt": base_prompt,
                "context": project_analysis,
                "goals": user_goals,
                "created_at": str(datetime.now())
            }

            self.current_behavior_model = model
            return model
        except Exception as e:
            return {"error": str(e)}

    async def apply_behavior_model(self, model: Any) -> dict[str, Any]:
        """Apply behavior model."""
        try:
            if not self.client:
                return {"error": "Client not initialized"}

            # Застосовуємо поведінкову модель через прямий виклик клієнта
            # Використовуємо інформацію з моделі для генерації відповіді
            if isinstance(model, dict) and "prompt" in model:
                response = await self.client.chat_completion(
                    messages=[{"role": "user", "content": model["prompt"]}],
                    model="gpt-4o",
                    max_tokens=500
                )
                return {
                    "applied_model": model,
                    "result": response,
                    "status": "success"
                }
            else:
                return {"error": "Invalid model format"}

        except Exception as e:
            return {"error": str(e)}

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
