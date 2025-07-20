#!/usr/bin/env python3
"""
Простий тест для MCP сервера
"""

import asyncio
import os
import sys
from pathlib import Path

from github_models import GitHubModelsClient
from reasoning_agent import ReasoningAgent

# Додаємо src до PATH
sys.path.insert(0, str(Path(__file__).parent / "src"))


async def simple_test():
    """Простий тест основного функціоналу."""
    print("🧪 Простий тест MCP сервера")
    print("=" * 50)

    # Перевірка токена
    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        print("❌ GITHUB_TOKEN не знайдено")
        return False

    try:
        # Ініціалізація
        print("🔄 Ініціалізація клієнтів...")
        client = GitHubModelsClient(github_token)
        agent = ReasoningAgent(client)
        print("✅ Клієнти ініціалізовано")

        # Тест простого запиту
        print("\n💭 Тест простого reasoning запиту...")
        question = "Поясни принцип роботи алгоритму бінарного пошуку"
        result = await agent.reasoning_conversation(question, "", 2)
        print(f"✅ Отримана відповідь довжиною {len(result)} символів")
        print(f"📝 Перші 150 символів: {result[:150]}...")

        # Тест аналізу коду
        print("\n🔍 Тест аналізу коду...")
        test_code = """
def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)
"""
        result = await agent.analyze_code(test_code, "python", "performance")
        print(f"✅ Аналіз виконано, довжина відповіді: {len(result)} символів")
        print(f"📝 Перші 150 символів: {result[:150]}...")

        print("\n🎉 Всі тести пройдені успішно!")
        return True

    except Exception as e:
        print(f"❌ Помилка: {e}")
        return False


if __name__ == "__main__":
    asyncio.run(simple_test())
