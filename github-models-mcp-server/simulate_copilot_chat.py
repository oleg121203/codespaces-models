#!/usr/bin/env python3
"""
Скрипт для демонстрации работы с Copilot Chat через GitHub Models MCP Server.
Этот скрипт эмулирует взаимодействие, которое вы получите в Copilot Chat.
"""

import os
import sys
import asyncio
from typing import List, Dict, Any
import time

# Добавляем src в PYTHONPATH
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "src"))

try:
    from github_models import GitHubModelsClient
    from reasoning_agent import ReasoningAgent
except ImportError:
    print("❌ Ошибка импорта модулей GitHub Models MCP Server")
    print("Убедитесь, что вы находитесь в корректной директории и выполнили:")
    print("export PYTHONPATH=./src")
    sys.exit(1)


async def simulate_copilot_chat():
    """Симуляция работы с Copilot Chat через GitHub Models MCP Server."""
    print("\n🤖 Симуляция работы с GitHub Models в Copilot Chat\n" + "=" * 50)

    # Проверка токена
    github_token = os.environ.get("GITHUB_TOKEN")
    if not github_token:
        print("❌ GITHUB_TOKEN не установлен!")
        print("Установите токен с помощью команды:")
        print("export GITHUB_TOKEN=your_token_here")
        return

    # Инициализация клиента и агента
    print("🔄 Инициализация клиента GitHub Models...")
    client = GitHubModelsClient(api_token=github_token)
    agent = ReasoningAgent(client)

    # Примеры запросов, которые можно использовать в Copilot Chat
    example_queries = [
        "Проанализируй этот код и предложи улучшения:\n```python\ndef fibonacci(n):\n    if n <= 1:\n        return n\n    return fibonacci(n-1) + fibonacci(n-2)\n```",
        "Объясни принцип работы алгоритма бинарного поиска",
        "Как реализовать простой REST API на Python?"
    ]

    # Выбор запроса для демонстрации
    print("\n📝 Примеры запросов для Copilot Chat:")
    for i, query in enumerate(example_queries, 1):
        print(f"{i}. {query.split(':', 1)[0] if ':' in query else query}")

    try:
        choice = int(input("\nВыберите запрос (1-3) или 0 для ввода своего: "))
        if choice == 0:
            query = input("\nВведите ваш запрос: ")
        elif 1 <= choice <= len(example_queries):
            query = example_queries[choice-1]
        else:
            print("❌ Некорректный выбор, используем первый запрос")
            query = example_queries[0]
    except ValueError:
        print("❌ Некорректный ввод, используем первый запрос")
        query = example_queries[0]

    # Симуляция отправки запроса в Copilot Chat
    print("\n🧑‍💻 VS Code Copilot Chat:")
    print(f"Вы: {query.split(':', 1)[0] if ':' in query else query}")

    # Анимация "печати"
    print("\nGitHub Models Assistant: ", end="", flush=True)
    for _ in range(3):
        time.sleep(0.5)
        print(".", end="", flush=True)
    print("\n")

    # Обработка запроса через Reasoning Agent
    try:
        response = await agent.process_request(query)

        # Вывод ответа с эффектом печати
        for char in response:
            print(char, end="", flush=True)
            time.sleep(0.005)
        print("\n")

        print("=" * 50)
        print("✅ Демонстрация завершена")
        print("""
💡 В реальном Copilot Chat:
1. Выберите GitHub Models Assistant из выпадающего меню
2. Или используйте префикс @github-models перед запросом
3. Подробнее в файле COPILOT_CHAT_USAGE.md
        """)
    except Exception as e:
        print(f"❌ Ошибка при обработке запроса: {str(e)}")

if __name__ == "__main__":
    asyncio.run(simulate_copilot_chat())
