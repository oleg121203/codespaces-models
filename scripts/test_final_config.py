#!/usr/bin/env python3
"""
Швидкий тест оновленої конфігурації з 16 моделями
"""

import os
import sys
import time
from typing import Tuple

# Додаємо шлях до модуля
sys.path.append('/workspaces/codespaces-models/github-models-mcp-server')


def quick_test_model(model_name: str) -> Tuple[bool, str, float]:
    """Швидкий тест однієї моделі."""
    try:
        from openai import OpenAI
    except ImportError:
        return False, "OpenAI клієнт не встановлено", 0.0

    token = os.getenv('GITHUB_TOKEN')
    if not token:
        return False, "GITHUB_TOKEN не встановлено", 0.0

    client = OpenAI(
        base_url="https://models.inference.ai.azure.com",
        api_key=token,
    )

    try:
        start_time = time.time()
        response = client.chat.completions.create(
            model=model_name,
            messages=[{"role": "user", "content": "Hi"}],
            max_tokens=5,
            temperature=0.1
        )
        end_time = time.time()

        if response.choices and response.choices[0].message.content:
            response_time = round(end_time - start_time, 2)
            return True, "OK", response_time
        else:
            return False, "Порожня відповідь", 0.0

    except Exception as e:
        error_msg = str(e)[:80] + "..." if len(str(e)) > 80 else str(e)
        return False, error_msg, 0.0


def test_updated_config():
    """Тестує оновлену конфігурацію."""

    print("🧪 ТЕСТ ОНОВЛЕНОЇ КОНФІГУРАЦІЇ (16 моделей)")
    print("=" * 60)

    # Завантажуємо налаштування
    try:
        from github_models_mcp.config.settings import get_settings
        settings = get_settings()
        models = settings.models.models

        print(f"📊 Завантажено {len(models)} моделей")
        print(f"🎯 За замовчуванням: {settings.models.default_model}")
        print()

    except Exception as e:
        print(f"❌ Помилка завантаження налаштувань: {e}")
        return False

    # Тестуємо кожну модель
    results = {"success": [], "failed": []}

    for i, (alias, model_name) in enumerate(models.items(), 1):
        print(f"[{i:2d}/{len(models)}] {alias:<20} -> {model_name:<35} ",
              end="", flush=True)

        success, message, response_time = quick_test_model(model_name)

        if success:
            results["success"].append((alias, model_name, response_time))
            print(f"✅ {response_time}s")
        else:
            results["failed"].append((alias, model_name, message))
            print(f"❌ {message}")

        # Невелика пауза між запитами
        time.sleep(0.3)

    # Підсумок
    total = len(models)
    success_count = len(results["success"])
    success_rate = (success_count / total) * 100

    print("\n" + "=" * 60)
    print("📊 ПІДСУМОК ТЕСТУ:")
    print(f"✅ Працюють: {success_count}/{total} моделей ({success_rate:.1f}%)")

    if results["failed"]:
        print(f"❌ Не працюють: {len(results['failed'])} моделей")
        print("\nПроблемні моделі:")
        for alias, model_name, error in results["failed"]:
            print(f"  • {alias} -> {model_name}")
            print(f"    🚫 {error}")

    if success_count == total:
        print("\n🎉 ВІДМІННО! Всі моделі в оновленій конфігурації працюють!")

        # Показуємо топ швидких моделей
        fastest = sorted(results["success"], key=lambda x: x[2])[:3]
        print(f"\n⚡ Найшвидші моделі:")
        for alias, model_name, response_time in fastest:
            print(f"  {response_time}s - {alias}")

        return True
    else:
        print(
            f"\n⚠️  Потрібно видалити {len(results['failed'])} проблемних моделей")
        return False


def test_specific_scenarios():
    """Тест специфічних сценаріїв використання."""

    print("\n🎯 ТЕСТ СПЕЦИФІЧНИХ СЦЕНАРІЇВ:")
    print("-" * 40)

    scenarios = [
        ("gpt-4o-mini", "Модель за замовчуванням"),
        ("phi-3-mini-4k", "Найшвидша модель"),
        ("llama-3.1-405b", "Найбільша модель"),
        ("phi-3-medium-128k", "Великий контекст"),
    ]

    for model_name, description in scenarios:
        print(f"\n🔍 {description}: {model_name}")
        success, message, response_time = quick_test_model(model_name)

        if success:
            print(f"✅ Працює ({response_time}s)")
        else:
            print(f"❌ Помилка: {message}")


if __name__ == "__main__":
    print("🚀 ПЕРЕВІРКА ЧИННОЇ КОНФІГУРАЦІЇ")
    print("GitHub Models MCP Server - 16 моделей")
    print("=" * 60)

    # Перевіряємо базові вимоги
    token = os.getenv('GITHUB_TOKEN')
    if not token:
        print("❌ GITHUB_TOKEN не встановлено!")
        sys.exit(1)

    try:
        from openai import OpenAI
        print("✅ OpenAI клієнт доступний")
    except ImportError:
        print("❌ OpenAI клієнт не встановлено!")
        sys.exit(1)

    print("✅ GitHub токен встановлено")
    print()

    # Основний тест
    config_success = test_updated_config()

    # Специфічні тести
    test_specific_scenarios()

    # Фінальний висновок
    if config_success:
        print(f"\n🎉 КОНФІГУРАЦІЯ ГОТОВА ДО РОБОТИ!")
        print(f"🚀 Всі 16 моделей протестовані і працюють стабільно.")
    else:
        print(f"\n😞 Потрібні додаткові виправлення конфігурації.")
