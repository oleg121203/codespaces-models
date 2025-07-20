#!/usr/bin/env python3
"""
Тестовий скрипт для мультимодального аналізу
"""

import asyncio
import os
from github_models_mcp.models.github_models import GitHubModelsClient
from github_models_mcp.agents.reasoning_agent import ReasoningAgent


async def test_multimodal():
    """Тестує мультимодальний аналіз"""

    # Перевіряємо токен
    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        print("❌ GITHUB_TOKEN не встановлено")
        return

    print("🌟 Тестування мультимодального аналізу...")

    # Ініціалізуємо клієнт та агент
    client = GitHubModelsClient(github_token)
    agent = ReasoningAgent(client)

    # Тестуємо на поточному проекті
    project_path = "/workspaces/codespaces-models/github-models-mcp-server/github_models_mcp"
    goal = "оптимізувати архітектуру та покращити продуктивність"

    print(f"📁 Проект: {project_path}")
    print(f"🎯 Ціль: {goal}")

    try:
        print("\n🔍 Запуск ультра-глибокого аналізу з моделлю поведінки...")
        result = await agent.ultra_deep_analyze(project_path, f"аналіз для досягнення цілі: {goal}")

        print(f"\n✅ Результат:")
        print(f"Status: {result.get('status')}")

        if result.get('status') == 'success':
            data = result.get('data', {})
            print(f"Task ID: {data.get('task_id')}")
            print(f"Файлів аналізовано: {data.get('total_files_analyzed')}")

            # Перевіряємо модель поведінки
            behavior_model = data.get('behavior_model')
            if behavior_model:
                print(f"\n🧠 Модель поведінки створено!")
                print(f"Цілей: {len(behavior_model.get('goals', []))}")
                print(f"Дій: {len(behavior_model.get('actions', []))}")
                print(
                    f"Послідовностей: {len(behavior_model.get('action_sequences', []))}")

                # Показуємо деякі цілі
                goals = behavior_model.get('goals', [])
                if goals:
                    print(f"\n🎯 Перші цілі:")
                    for i, goal in enumerate(goals[:3], 1):
                        print(
                            f"  {i}. {goal.get('description', 'Опис недоступний')}")
            else:
                print("⚠️ Модель поведінки не створена")

            print(
                f"\nФінальний аналіз: {data.get('final_analysis', '')[:300]}...")
        else:
            print(f"Помилка: {result.get('message')}")

    except Exception as e:
        print(f"❌ Помилка: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    asyncio.run(test_multimodal())
