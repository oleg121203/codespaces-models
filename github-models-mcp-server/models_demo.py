#!/usr/bin/env python3
"""
Детальний огляд можливостей GitHub Models з практичними прикладами
"""

import asyncio
import os
import sys
from pathlib import Path

from github_models import GitHubModelsClient

# Додаємо src до PATH
sys.path.insert(0, str(Path(__file__).parent / "src"))


async def demo_model_comparison():
    """Демонстрація різниці між моделями на практичних завданнях."""
    print("🔬 Порівняння моделей GitHub Models")
    print("=" * 70)

    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        print("❌ GITHUB_TOKEN не знайдено")
        return

    client = GitHubModelsClient(github_token)

    # Завдання для тестування
    tasks = [
        {
            "name": "Простий запит",
            "prompt": "Поясни що таке функція в програмуванні одним реченням",
            "models": ["gpt-4o-mini", "gpt-4o"],
        },
        {
            "name": "Аналіз коду",
            "prompt": """Проаналізуй цей код Python і знайди проблеми:

def process_data(data):
    result = []
    for i in range(len(data)):
        if data[i] > 0:
            result.append(data[i] * 2)
    return result

Що можна покращити?""",
            "models": ["gpt-4o-mini", "gpt-4o"],
        },
        {
            "name": "Архітектурне рішення",
            "prompt": """Як організувати архітектуру мікросервісного додатку для інтернет-магазину?
Потрібно обробляти:
- Користувачі та аутентифікація
- Каталог товарів
- Кошик та замовлення
- Платежі
- Доставка

Дай детальну архітектуру з обґрунтуванням.""",
            "models": ["gpt-4o-mini", "gpt-4o"],
        },
    ]

    for task in tasks:
        print(f"\n📋 Завдання: {task['name']}")
        print("-" * 50)
        print(
            f"❓ Запит: {task['prompt'][:100]}{'...' if len(task['prompt']) > 100 else ''}"
        )
        print()

        for model in task["models"]:
            print(f"🤖 Модель: {model}")
            try:
                response = await client.chat_completion(
                    [{"role": "user", "content": task["prompt"]}],
                    model=model,
                    max_tokens=500,
                )

                content = response.choices[0].message.content
                print(f"📝 Відповідь ({len(content)} символів):")
                print(f"   {content[:200]}{'...' if len(content) > 200 else ''}")
                print()

            except Exception as e:
                print(f"❌ Помилка: {e}")
                print()


async def demo_function_calling():
    """Демонстрація function calling."""
    print("\n🔧 Демонстрація Function Calling")
    print("=" * 50)

    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        return

    client = GitHubModelsClient(github_token)

    # Визначаємо функції
    tools = [
        {
            "type": "function",
            "function": {
                "name": "analyze_code_complexity",
                "description": "Аналізує складність коду",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "code": {"type": "string", "description": "Код для аналізу"},
                        "language": {
                            "type": "string",
                            "description": "Мова програмування",
                        },
                    },
                    "required": ["code", "language"],
                },
            },
        },
        {
            "type": "function",
            "function": {
                "name": "get_best_practices",
                "description": "Повертає best practices для мови програмування",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "language": {
                            "type": "string",
                            "description": "Мова програмування",
                        },
                        "category": {
                            "type": "string",
                            "enum": ["performance", "security", "readability"],
                            "description": "Категорія best practices",
                        },
                    },
                    "required": ["language"],
                },
            },
        },
    ]

    prompt = """Проаналізуй цей Python код і дай рекомендації:

def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)

Використай доступні функції для аналізу."""

    try:
        response = await client.chat_completion(
            [{"role": "user", "content": prompt}],
            model="gpt-4o",
            tools=tools,
            tool_choice="auto",
        )

        message = response.choices[0].message

        if hasattr(message, "tool_calls") and message.tool_calls:
            print("🔧 Модель викликала функції:")
            for tool_call in message.tool_calls:
                print(f"   • {tool_call.function.name}")
                print(f"   📋 Параметри: {tool_call.function.arguments}")
        else:
            print("💬 Звичайна відповідь:")
            print(f"   {message.content}")

    except Exception as e:
        print(f"❌ Помилка function calling: {e}")


async def demo_streaming():
    """Демонстрація streaming responses."""
    print("\n📡 Демонстрація Streaming")
    print("=" * 40)

    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        return

    client = GitHubModelsClient(github_token)

    prompt = "Напиши короткий tutorial по створенню REST API на Python Flask"

    print(f"❓ Запит: {prompt}")
    print("📝 Streaming відповідь:")
    print("-" * 40)

    try:
        async for chunk in client.streaming_completion(
            [{"role": "user", "content": prompt}], model="gpt-4o-mini"
        ):

            if chunk.choices[0].delta.content:
                print(chunk.choices[0].delta.content, end="", flush=True)

        print("\n")
        print("-" * 40)
        print("✅ Streaming завершено")

    except Exception as e:
        print(f"❌ Помилка streaming: {e}")


def show_usage_examples():
    """Показує приклади використання в коді."""
    print("\n💻 Приклади використання в коді")
    print("=" * 50)

    examples = [
        {
            "title": "Базовий запит",
            "code": """
from github_models import GitHubModelsClient

client = GitHubModelsClient("your_github_token")

response = await client.chat_completion([
    {"role": "user", "content": "Поясни принцип SOLID"}
])

print(response.choices[0].message.content)
""",
        },
        {
            "title": "Function Calling",
            "code": """
tools = [{
    "type": "function",
    "function": {
        "name": "search_docs",
        "description": "Шукає в документації",
        "parameters": {
            "type": "object",
            "properties": {
                "query": {"type": "string"}
            }
        }
    }
}]

response = await client.chat_completion([
    {"role": "user", "content": "Знайди інформацію про asyncio"}
], tools=tools)
""",
        },
        {
            "title": "Streaming",
            "code": """
async for chunk in client.streaming_completion([
    {"role": "user", "content": "Розкажи про Python"}
]):
    if chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="")
""",
        },
    ]

    for example in examples:
        print(f"\n📌 {example['title']}:")
        print("```python")
        print(example["code"].strip())
        print("```")


async def main():
    """Головна функція демонстрації."""
    print("🚀 GitHub Models - Повний огляд можливостей")
    print("=" * 70)

    await demo_model_comparison()
    await demo_function_calling()
    await demo_streaming()
    show_usage_examples()

    print("\n🎯 Підсумок:")
    print("✅ GitHub Models надає безкоштовний доступ до GPT-4o та GPT-4o-mini")
    print("✅ Підтримує всі сучасні можливості: function calling, streaming, тощо")
    print("✅ Ідеально підходить для розробки та експериментів")
    print("✅ Наш MCP сервер використовує всі ці можливості для VS Code")
    print("\n🔗 Документація: https://github.com/marketplace/models")


if __name__ == "__main__":
    asyncio.run(main())
