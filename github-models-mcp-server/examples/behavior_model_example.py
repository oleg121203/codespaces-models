#!/usr/bin/env python3
"""
Приклад використання агента моделювання поведінки.
"""

import asyncio
import json
import os
import sys

from github_models_mcp.agents.behavior_modeling_agent import BehaviorModelingAgent
from github_models_mcp.models.github_models import GitHubModelsClient

# Додаємо шлях до проекту
sys.path.insert(0, os.path.abspath(
    os.path.join(os.path.dirname(__file__), '..')))


async def main():
    """Демонстрація використання моделей поведінки."""
    # Отримуємо токен GitHub
    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        print("❌ GITHUB_TOKEN не знайдено в змінних середовища")
        return

    # Створюємо клієнт GitHub Models API
    client = GitHubModelsClient(token=github_token)

    # Створюємо агента моделювання поведінки
    agent = BehaviorModelingAgent(github_client=client)

    # Приклад аналізу проекту (спрощений)
    project_analysis = {
        "project_name": "GitHub Models MCP Server",
        "description": "Сервер для роботи з моделями GitHub через MCP",
        "architecture": {
            "components": [
                {"name": "models", "description": "Клієнти для моделей"},
                {"name": "agents", "description": "Агенти для різних задач"},
                {"name": "core", "description": "Ядро сервера"},
                {"name": "cli", "description": "Інтерфейс командного рядка"}
            ]
        },
        "pain_points": [
            "Складно масштабувати для великих проектів",
            "Обмежена підтримка моделей",
            "Необхідність кращого керування пам'яттю"
        ],
        "opportunities": [
            "Додати мультимодальні можливості",
            "Покращити інтеграцію з IDE",
            "Оптимізувати роботу з токенами"
        ]
    }

    # Цілі користувача
    user_goals = [
        "Покращити продуктивність розробки",
        "Зменшити кількість помилок",
        "Оптимізувати використання ресурсів"
    ]

    print("⏳ Створюємо модель поведінки...")
    model = await agent.create_behavior_model(project_analysis, user_goals)

    print(f"✅ Модель створена: {model.model_id}")
    print(f"✅ Цілі: {len(model.goals)}")
    print(f"✅ Дії: {len(model.actions)}")
    print(f"✅ Послідовності: {len(model.action_sequences)}")

    # Зберігаємо модель у файл
    storage_path = "ultra_deep_storage"
    os.makedirs(storage_path, exist_ok=True)
    model_path = agent.save_model(model)

    print(f"✅ Модель збережена: {model_path}")

    # Аналізуємо модель
    print("\n⏳ Аналізуємо модель...")
    analysis = await agent.analyze_model(model)

    print("\n📊 Результати аналізу:")
    print(f"✅ Alignment Score: {analysis.get('alignment_score', 'N/A')}")
    print(f"✅ Completeness Score: {analysis.get('completeness_score', 'N/A')}")
    print(f"✅ Efficiency Score: {analysis.get('efficiency_score', 'N/A')}")

    print("\n💪 Сильні сторони:")
    for strength in analysis.get('strengths', []):
        print(f"  ✓ {strength}")

    print("\n🚀 Рекомендації:")
    for rec in analysis.get('recommendations', []):
        print(f"  ◆ [{rec.get('area')}] {rec.get('description')}")

    # Зберігаємо результати аналізу
    analysis_path = os.path.join(
        storage_path, f"{model.model_id}_analysis.json")
    with open(analysis_path, 'w', encoding='utf-8') as f:
        json.dump(analysis, f, ensure_ascii=False, indent=2)

    print(f"\n✅ Аналіз збережено: {analysis_path}")

    # Генеруємо код компонента
    print("\n⏳ Генеруємо код на основі моделі...")
    code_result = await agent.generate_code_from_model(
        model,
        "memory_manager.py",
        "component"
    )

    print("\n✅ Код згенеровано!")
    print(f"📝 Опис: {code_result.get('description', 'Не надано')}")

    # Зберігаємо згенерований код
    code_path = os.path.join(
        storage_path, f"{model.model_id}_generated_code.py")
    with open(code_path, 'w', encoding='utf-8') as f:
        f.write(code_result.get('code', ''))

    print(f"\n✅ Код збережено: {code_path}")

    # Генеруємо CLI інтеграцію
    print("\n⏳ Генеруємо CLI інтеграцію...")
    cli_result = await agent.generate_cli_integration(model)

    # Зберігаємо згенерований CLI код
    cli_path = os.path.join(storage_path, f"{model.model_id}_cli.py")
    with open(cli_path, 'w', encoding='utf-8') as f:
        f.write(cli_result.get('code', ''))

    print(f"\n✅ CLI інтеграцію збережено: {cli_path}")

    print("\n✅ Демонстрація завершена!")


if __name__ == "__main__":
    asyncio.run(main())
