#!/usr/bin/env python3
"""
Тестовий скрипт для GitHub Models MCP Server
"""

from reasoning_agent import ReasoningAgent
from github_models import GitHubModelsClient
import asyncio
import json
import os
import sys
sys.path.append(os.path.join(os.path.dirname(__file__), 'src'))


async def test_github_models_client():
    """Тестує GitHub Models клієнт."""
    print("🧪 Тестування GitHub Models Client...")

    token = os.getenv("GITHUB_TOKEN")
    if not token:
        print("❌ GITHUB_TOKEN не знайдено")
        return False

    client = GitHubModelsClient(token)

    # Тест підключення
    print("📡 Тестування підключення...")
    if await client.test_connection():
        print("✅ Підключення успішне")
    else:
        print("❌ Помилка підключення")
        return False

    # Тест простого запиту
    print("💬 Тестування простого запиту...")
    try:
        response = await client.chat_completion([
            {"role": "user", "content": "Привіт! Це тест."}
        ])
        # type: ignore
        print(f"✅ Відповідь: {response.choices[0].message.content}")
    except Exception as e:
        print(f"❌ Помилка: {e}")
        return False

    return True


async def test_reasoning_agent():
    """Тестує reasoning агент."""
    print("\n🧠 Тестування Reasoning Agent...")

    token = os.getenv("GITHUB_TOKEN")
    if not token:
        print("❌ GITHUB_TOKEN не знайдено")
        return False

    client = GitHubModelsClient(token)
    agent = ReasoningAgent(client)

    # Тест аналізу коду
    print("📝 Тестування аналізу коду...")
    test_code = """
def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)
"""

    try:
        analysis = await agent.analyze_code(test_code, "python", "performance")
        print(f"✅ Аналіз коду виконано (перші 200 символів):")
        print(analysis[:200] + "...")
    except Exception as e:
        print(f"❌ Помилка аналізу коду: {e}")
        return False

    # Тест reasoning conversation
    print("\n💭 Тестування reasoning conversation...")
    try:
        result = await agent.reasoning_conversation(
            "Як оптимізувати функцію Фібоначчі?",
            context=test_code,
            steps=2
        )
        print(f"✅ Reasoning виконано (перші 200 символів):")
        print(result[:200] + "...")
    except Exception as e:
        print(f"❌ Помилка reasoning: {e}")
        return False

    return True


async def test_project_analysis():
    """Тестує аналіз проекту."""
    print("\n📁 Тестування аналізу проекту...")

    token = os.getenv("GITHUB_TOKEN")
    if not token:
        print("❌ GITHUB_TOKEN не знайдено")
        return False

    client = GitHubModelsClient(token)
    agent = ReasoningAgent(client)

    # Аналіз поточного проекту
    current_dir = os.getcwd()
    try:
        result = await agent.analyze_project(current_dir, "shallow")
        print(f"✅ Аналіз проекту виконано (перші 300 символів):")
        print(result[:300] + "...")
    except Exception as e:
        print(f"❌ Помилка аналізу проекту: {e}")
        return False

    return True


async def main():
    """Основна функція тестування."""
    print("🚀 Запуск тестів GitHub Models MCP Server")
    print("=" * 60)

    # Перевіряємо наявність токена
    if not os.getenv("GITHUB_TOKEN"):
        print("❌ Змінна GITHUB_TOKEN не встановлена!")
        print("Запустіть: export GITHUB_TOKEN=your_token")
        return

    tests = [
        ("GitHub Models Client", test_github_models_client),
        ("Reasoning Agent", test_reasoning_agent),
        ("Project Analysis", test_project_analysis),
    ]

    results = []

    for test_name, test_func in tests:
        try:
            print(f"\n📋 Запуск тесту: {test_name}")
            result = await test_func()
            results.append((test_name, result))

            if result:
                print(f"✅ {test_name}: ПРОЙДЕНО")
            else:
                print(f"❌ {test_name}: НЕ ПРОЙДЕНО")

        except Exception as e:
            print(f"💥 {test_name}: КРИТИЧНА ПОМИЛКА - {e}")
            results.append((test_name, False))

    # Підсумки
    print("\n" + "=" * 60)
    print("📊 ПІДСУМКИ ТЕСТУВАННЯ:")

    passed = sum(1 for _, result in results if result)
    total = len(results)

    for test_name, result in results:
        status = "✅ ПРОЙДЕНО" if result else "❌ НЕ ПРОЙДЕНО"
        print(f"  {test_name}: {status}")

    print(f"\n🎯 Результат: {passed}/{total} тестів пройдено")

    if passed == total:
        print("🎉 Всі тести успішно пройдені! MCP Server готовий до використання.")
    else:
        print("⚠️ Деякі тести не пройшли. Перевірте налаштування.")

if __name__ == "__main__":
    asyncio.run(main())
