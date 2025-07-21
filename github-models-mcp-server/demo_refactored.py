#!/usr/bin/env python3
"""
Демонстрація рефакторених компонентів GitHub Models MCP Server

Цей скрипт показує основні можливості оновленого API.
"""

import asyncio
import sys
from pathlib import Path

from github_models_mcp import (
    __version__,
    create_client,
    create_server,
    get_settings,
    setup_logging,
)
from github_models_mcp.models.client_factory import get_model_client_factory

# Додаємо шлях до пакету
sys.path.insert(0, str(Path(__file__).parent.parent))


async def main():
    """Основна демонстраційна функція."""
    print(f"🚀 GitHub Models MCP Server v{__version__} - Демо рефакторингу")
    print("=" * 60)

    # Налаштування логування
    logger = setup_logging("INFO")
    logger.info("Демонстрація розпочато")

    # Показ налаштувань
    print("\n📋 Налаштування:")
    settings = get_settings()
    print(f"  Сервер: {settings.server.name} v{settings.server.version}")
    print(f"  Хост: {settings.server.host}:{settings.server.port}")
    print(f"  Модель за замовчуванням: {settings.models.default_model}")
    print(f"  Рівень логування: {settings.log_level}")
    print(
        f"  GitHub токен: {'✅ Встановлено' if settings.github_token else '❌ Не знайдено'}")

    # Перевірка токена
    if not settings.github_token:
        print("\n❌ GITHUB_TOKEN не встановлено.")
        print("Встановіть токен: export GITHUB_TOKEN=your_token")
        return

    # Демонстрація фабрики клієнтів
    print("\n🏭 Фабрика клієнтів:")
    factory = get_model_client_factory()
    available_models = factory.get_available_models()
    print(f"  Доступні моделі: {list(available_models.keys())}")

    # Створення клієнта
    print("\n🤖 Створення клієнта:")
    try:
        client = create_client()
        print(f"  Клієнт створено: {type(client).__name__}")
        print(f"  Статистика: {client.get_stats()}")

        # Демонстрація smart model selection
        print("\n🧠 Smart Model Selection:")
        test_tasks = [
            "light_analysis",
            "deep_analysis",
            "reasoning",
            "code_generation",
            "logic_analysis"
        ]

        for task in test_tasks:
            model = client.get_model_for_task(task)
            print(f"  {task:15} → {model}")

        # Тестовий API виклик
        print("\n📞 Тестовий API виклик:")
        response = await client.chat_completion(
            messages=[
                {"role": "user", "content": "Привіт! Як справи?"}
            ],
            max_tokens=50
        )

        if response and "choices" in response:
            content = response["choices"][0]["message"]["content"]
            print(f"  Відповідь: {content[:100]}...")
            print(
                f"  Токени: {response.get('usage', {}).get('total_tokens', 'N/A')}")

            # Оновлена статистика
            stats = client.get_stats()
            print(f"  Запитів: {stats['request_count']}")
            print(f"  Помилок: {stats['error_count']}")

        # Демонстрація smart completion
        print("\n🎯 Smart Completion (reasoning task):")
        reasoning_response = await client.smart_completion(
            messages=[
                {"role": "user", "content": "Що таке 2 + 2? Поясни детально."}
            ],
            task_type="reasoning",
            max_tokens=100
        )

        if reasoning_response and "choices" in reasoning_response:
            content = reasoning_response["choices"][0]["message"]["content"]
            print(f"  Reasoning відповідь: {content[:150]}...")

        # Демонстрація потокової відповіді
        print("\n🌊 Streaming відповідь:")
        print("  Генерую відповідь потоково: ", end="", flush=True)

        try:
            async for chunk in client.stream_completion(
                messages=[
                    {"role": "user", "content": "Розкажи коротку історію про програміста"}
                ],
                max_tokens=100
            ):
                print(chunk, end="", flush=True)
                await asyncio.sleep(0.1)  # Імітація реального часу
            print("\n")
        except Exception as e:
            print(f"\n  Помилка в streaming: {e}")

        # Фінальна статистика
        final_stats = client.get_stats()
        print("\n📊 Фінальна статистика:")
        print(f"  Всього запитів: {final_stats['request_count']}")
        print(f"  Помилки: {final_stats['error_count']}")
        print(f"  Коефіцієнт помилок: {final_stats['error_rate']:.2%}")
        print(f"  Запитів/сек: {final_stats['requests_per_second']:.2f}")

    except Exception as e:
        logger.error(f"Помилка в демонстрації: {e}")
        print(f"❌ Помилка: {e}")

    # Демонстрація створення серверу
    print("\n🖥️ Створення MCP серверу:")
    try:
        server = create_server()
        print(f"  Сервер створено: {type(server).__name__}")
    except Exception as e:
        print(f"  Помилка створення серверу: {e}")

    print("\n✅ Демонстрація завершена!")
    logger.info("Демонстрація завершено успішно")


if __name__ == "__main__":
    # Запуск демонстрації
    asyncio.run(main())
