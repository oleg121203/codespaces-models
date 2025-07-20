#!/usr/bin/env python3
"""
Тестовий скрипт для ultra_deep аналізу з обмеженою кількістю файлів
"""

import asyncio
import os
from github_models_mcp.models.github_models import GitHubModelsClient
from github_models_mcp.agents.reasoning_agent import ReasoningAgent


async def test_ultra_deep_limited():
    """Тестує ultra_deep аналіз з обмеженими файлами"""

    # Перевіряємо токен
    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        print("❌ GITHUB_TOKEN не встановлено")
        return

    print("🚀 Тестування Ultra Deep аналізу (обмежена версія)...")

    # Ініціалізуємо клієнт та агент
    client = GitHubModelsClient(github_token)
    agent = ReasoningAgent(client)

    # Тестуємо на меншому проекті - тільки папка з агентами
    project_path = "/workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/agents"
    prompt = "аналіз архітектури агентів та пошук можливостей покращення"

    print(f"📁 Проект: {project_path}")
    print(f"🎯 Завдання: {prompt}")

    try:
        result = await agent.ultra_deep_analyze(project_path, prompt)

        print(f"\n✅ Результат:")
        print(f"Status: {result.get('status')}")

        if result.get('status') == 'success':
            data = result.get('data', {})
            print(f"Task ID: {data.get('task_id')}")
            print(f"Файлів аналізовано: {data.get('total_files_analyzed')}")
            print(f"\n📋 Фінальний аналіз:")
            print(data.get('final_analysis', ''))

            print(f"\n📊 Резюме по етапах:")
            for i, summary in enumerate(data.get('stage_summaries', []), 1):
                print(f"Етап {i}: {summary[:100]}...")
        else:
            print(f"Помилка: {result.get('message')}")

    except Exception as e:
        print(f"❌ Помилка: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    asyncio.run(test_ultra_deep_limited())
