#!/usr/bin/env python3
"""
Тест Mistral моделі через OpenAI сумісний клієнт
"""

import os
import sys


def test_mistral_with_openai_client():
    """Тестує Mistral через OpenAI сумісний API."""

    try:
        from openai import OpenAI
    except ImportError:
        print("❌ OpenAI клієнт не встановлено")
        return False

    token = os.getenv('GITHUB_TOKEN')
    if not token:
        print("❌ GITHUB_TOKEN не встановлено")
        return False

    # Налаштування клієнта для GitHub Models
    client = OpenAI(
        base_url="https://models.inference.ai.azure.com",
        api_key=token,
    )

    # Список моделей для тестування
    models_to_test = [
        "Mistral-large-2407",
        "mistral-large-2407",
        "Mistral-large",
        "mistral-large"
    ]

    for model_name in models_to_test:
        print(f"\n🧪 Тестуємо модель: {model_name}")

        try:
            response = client.chat.completions.create(
                model=model_name,
                messages=[
                    {"role": "user", "content": "Привіт! Відповідай українською."}
                ],
                max_tokens=50,
                temperature=0.7
            )

            if response.choices:
                answer = response.choices[0].message.content
                print(f"✅ Успіх! Відповідь: {answer}")
                print(f"📊 Використання: {response.usage}")
                return True
            else:
                print(f"❌ Порожня відповідь")

        except Exception as e:
            print(f"❌ Помилка: {e}")
            continue

    print("❌ Жодна з варіацій назв не працює")
    return False


def test_working_model():
    """Тестує робочу модель для порівняння."""

    try:
        from openai import OpenAI
    except ImportError:
        print("❌ OpenAI клієнт не встановлено")
        return False

    token = os.getenv('GITHUB_TOKEN')
    if not token:
        print("❌ GITHUB_TOKEN не встановлено")
        return False

    client = OpenAI(
        base_url="https://models.inference.ai.azure.com",
        api_key=token,
    )

    print(f"\n🧪 Тестуємо робочу модель: gpt-4o-mini")

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "user", "content": "Hi! How are you?"}
            ],
            max_tokens=20,
            temperature=0.7
        )

        if response.choices:
            answer = response.choices[0].message.content
            print(f"✅ Успіх! Відповідь: {answer}")
            return True
        else:
            print(f"❌ Порожня відповідь")
            return False

    except Exception as e:
        print(f"❌ Помилка: {e}")
        return False


if __name__ == "__main__":
    print("🧪 Тестування Mistral моделі через OpenAI клієнт")
    print("=" * 60)

    # Спочатку тестуємо робочу модель
    working = test_working_model()

    if working:
        print("\n" + "-" * 60)
        # Потім тестуємо Mistral
        mistral_success = test_mistral_with_openai_client()

        print("\n" + "=" * 60)
        print("📊 Результат:")
        if mistral_success:
            print("🎉 Mistral-large-2407 працює!")
        else:
            print("⚠️  Mistral-large-2407 не працює")
    else:
        print("❌ API взагалі не працює")
