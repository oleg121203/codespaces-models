#!/usr/bin/env python3
"""
Показує доступні моделі GitHub Models
"""

import asyncio
import os
import sys
from pathlib import Path

from github_models import GitHubModelsClient

# Додаємо src до PATH
sys.path.insert(0, str(Path(__file__).parent / "src"))


async def show_available_models():
    """Показує доступні моделі GitHub Models."""
    print("🤖 Доступні моделі GitHub Models")
    print("=" * 60)

    # Перевірка токена
    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        print("❌ GITHUB_TOKEN не знайдено в змінних середовища")
        print("💡 Запустіть: export GITHUB_TOKEN=your_token")
        return False

    try:
        # Ініціалізація клієнта
        print("🔄 Підключення до GitHub Models...")
        client = GitHubModelsClient(github_token)

        # Список моделей
        print("\n📋 Доступні моделі:")
        print("-" * 60)

        models = [
            {
                "name": "gpt-4o",
                "description": "Найпотужніша модель для складних завдань reasoning",
                "use_cases": [
                    "Складний аналіз коду",
                    "Архітектурні рішення",
                    "Багатоетапне reasoning",
                ],
                "context": "128k токенів",
                "speed": "Повільна, але найякісніша",
            },
            {
                "name": "gpt-4o-mini",
                "description": "Швидка та ефективна модель для більшості завдань",
                "use_cases": [
                    "Базовий аналіз коду",
                    "Відповіді на запитання",
                    "Генерація коду",
                ],
                "context": "128k токенів",
                "speed": "Швидка і економічна",
            },
            {
                "name": "o1-preview",
                "description": "Експериментальна модель з покращеним reasoning",
                "use_cases": [
                    "Складні логічні завдання",
                    "Математичні обчислення",
                    "Наукові задачі",
                ],
                "context": "128k токенів",
                "speed": "Повільна, фокус на якості reasoning",
            },
            {
                "name": "o1-mini",
                "description": "Компактна версія o1 для швидших завдань",
                "use_cases": ["Швидкий reasoning", "Логічні завдання", "Програмування"],
                "context": "128k токенів",
                "speed": "Швидше за o1-preview",
            },
        ]

        for i, model in enumerate(models, 1):
            print(f"\n{i}. 🤖 **{model['name']}**")
            print(f"   📝 {model['description']}")
            print(f"   🎯 Використання: {', '.join(model['use_cases'])}")
            print(f"   📊 Контекст: {model['context']}")
            print(f"   ⚡ Швидкість: {model['speed']}")

        # Тестування підключення
        # Тест з gpt-4o-mini (найшвидша)
        print("\n🧪 Тестування підключення...")
        print("🔍 Тестування gpt-4o-mini...")
        response = await client.chat_completion(
            [{"role": "user", "content": "Скажи 'привіт' українською"}],
            model="gpt-4o-mini",
        )
        print(f"✅ gpt-4o-mini: {response.choices[0].message.content}")

        # Тест з gpt-4o
        print("🔍 Тестування gpt-4o...")
        response = await client.chat_completion(
            [{"role": "user", "content": "Скажи 'як справи?' українською"}],
            model="gpt-4o",
        )
        print(f"✅ gpt-4o: {response.choices[0].message.content}")

        print("\n🎉 Підключення до GitHub Models успішне!")
        print("💡 Ви можете використовувати всі ці моделі в нашому MCP сервері")

        return True

    except Exception as e:
        print(f"❌ Помилка підключення: {e}")
        return False


async def show_pricing_info():
    """Показує інформацію про ціни та ліміти."""
    print("\n💰 Інформація про ціни та ліміти GitHub Models")
    print("=" * 60)
    print("✅ **БЕЗКОШТОВНО** для публічних репозиторіїв!")
    print("✅ Ліміт: 15,000 токенів на хвилину")
    print("✅ Ліміт: 150 запитів на хвилину")
    print("✅ Ліміт: 10 запитів на хвилину для o1 моделей")
    print()
    print("📋 Порівняння з іншими сервісами:")
    print("   • OpenAI API: $0.01-0.06 за 1k токенів")
    print("   • Claude API: $0.008-0.075 за 1k токенів")
    print("   • GitHub Models: **БЕЗКОШТОВНО** 🎉")
    print()
    print("🔗 Більше інформації: https://github.com/marketplace/models")


if __name__ == "__main__":
    asyncio.run(show_available_models())
    asyncio.run(show_pricing_info())
