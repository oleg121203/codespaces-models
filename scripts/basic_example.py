#!/usr/bin/env python3
"""
Демонстрація роботи з GitHub Models - приклад базових можливостей
"""

import os
from dotenv import load_dotenv
from openai import OpenAI

# Завантажуємо змінні середовища з .env файлу
load_dotenv()

# Отримуємо токен з .env файлу або змінних середовища
token = os.getenv("GITHUB_TOKEN")
if not token:
    raise ValueError(
        "GITHUB_TOKEN не знайдено! Будь ласка, запустіть github_token_setup.py")

# Налаштування
endpoint = "https://models.github.ai/inference"
model_name = "openai/gpt-4o-mini"  # Використовуємо gpt-4o-mini

# Ініціалізація клієнта
client = OpenAI(
    base_url=endpoint,
    api_key=token,
)


def test_basic_chat():
    """Базовий чат з AI"""
    print("🤖 Тестуємо базовий чат...")

    response = client.chat.completions.create(
        messages=[
            {"role": "system", "content": "Ти - дружній AI асистент, який відповідає українською мовою."},
            {"role": "user", "content": "Розкажи коротко про переваги використання AI у програмуванні"}
        ],
        model=model_name,
        temperature=0.7,
        max_tokens=300
    )

    print("Відповідь AI:")
    print(response.choices[0].message.content)
    print("-" * 50)


def test_code_generation():
    """Генерація коду"""
    print("💻 Тестуємо генерацію коду...")

    response = client.chat.completions.create(
        messages=[
            {"role": "system", "content": "Ти - експерт програміст. Пиши чистий, добре документований код."},
            {"role": "user", "content": "Напиши функцію Python для обчислення чисел Фібоначчі з використанням мемоізації"}
        ],
        model=model_name,
        temperature=0.3,
        max_tokens=500
    )

    print("Згенерований код:")
    print(response.choices[0].message.content)
    print("-" * 50)


def test_different_models():
    """Тестування різних моделей"""
    print("🎯 Тестуємо різні моделі...")

    models = [
        "openai/gpt-4o-mini",
        "openai/gpt-4o",
        "openai/o1-preview",
        "openai/o1-mini",
        # "Phi-3.5-mini-instruct",  # Можливо доступні інші моделі
    ]

    question = "Що таке штучний інтелект? Відповідь одним реченням."

    for model in models:
        try:
            print(f"\n📌 Модель: {model}")
            response = client.chat.completions.create(
                messages=[
                    {"role": "user", "content": question}
                ],
                model=model,
                max_tokens=100
            )
            print(f"Відповідь: {response.choices[0].message.content}")
        except Exception as e:
            print(f"Помилка з моделлю {model}: {e}")

    print("-" * 50)


if __name__ == "__main__":
    print("🚀 Демонстрація можливостей GitHub Models!")
    print("=" * 50)

    try:
        test_basic_chat()
        test_code_generation()
        test_different_models()

        print("✅ Всі тести виконані успішно!")

    except Exception as e:
        print(f"❌ Помилка: {e}")
        print("Можливо, потрібно перевірити GITHUB_TOKEN або доступ до GitHub Models")
