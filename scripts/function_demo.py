#!/usr/bin/env python3
"""
Демонстрація використання GitHub Models з OpenAI API та Function Calling.
"""

import os
import json
from dotenv import load_dotenv
from openai import OpenAI

# Завантажуємо змінні середовища з .env файлу
load_dotenv()

# Отримуємо токен з .env файлу або змінних середовища
token = os.getenv("GITHUB_TOKEN")
if not token:
    raise ValueError(
        "GITHUB_TOKEN не знайдено! Будь ласка, запустіть github_token_setup.py")

# Налаштування клієнта
endpoint = "https://models.github.ai/inference"
model_name = "openai/gpt-4o-mini"  # Використовуємо gpt-4o-mini

client = OpenAI(
    base_url=endpoint,
    api_key=token,
)


def get_completion_with_streaming(prompt, system_message="Ви - корисний помічник."):
    """Отримати відповідь від моделі зі стрімінгом"""
    try:
        print(f"🔄 Надсилаємо запит до моделі {model_name} (зі стрімінгом)...")

        stream = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": system_message,
                },
                {
                    "role": "user",
                    "content": prompt,
                },
            ],
            model=model_name,
            temperature=0.7,
            max_tokens=800,
            stream=True,
        )

        # Виводимо результати потоком
        result = ""
        for chunk in stream:
            if chunk.choices[0].delta.content:
                content = chunk.choices[0].delta.content
                print(content, end="", flush=True)
                result += content
        print()  # Переведення рядка в кінці

        return result
    except Exception as e:
        print(f"❌ Помилка: {str(e)}")
        return None


def function_calling_example():
    """Приклад виклику функцій"""
    print("\n📝 Демонстрація function calling (виклик функцій моделлю)")

    # Визначаємо функцію, яку може викликати модель
    tools = [
        {
            "type": "function",
            "function": {
                "name": "get_weather",
                "description": "Отримати погоду для вказаного міста",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "city": {
                            "type": "string",
                            "description": "Назва міста, наприклад 'Київ', 'Львів'"
                        },
                        "date": {
                            "type": "string",
                            "description": "Дата для прогнозу у форматі РРРР-ММ-ДД"
                        }
                    },
                    "required": ["city"]
                }
            }
        }
    ]

    try:
        # Відправляємо запит моделі з інструментами
        print("Запит до моделі: 'Яка погода у Києві сьогодні?'")
        response = client.chat.completions.create(
            model=model_name,
            messages=[
                {"role": "system", "content": "Ви - метеорологічний помічник."},
                {"role": "user", "content": "Яка погода у Києві сьогодні?"}
            ],
            tools=tools,
            tool_choice="auto"
        )

        response_message = response.choices[0].message

        # Перевіряємо, чи модель хоче викликати функцію
        if response_message.tool_calls:
            print("📞 Модель викликає функцію:")
            for tool_call in response_message.tool_calls:
                function_name = tool_call.function.name
                function_args = json.loads(tool_call.function.arguments)

                print(f"   Функція: {function_name}")
                print(
                    f"   Аргументи: {json.dumps(function_args, ensure_ascii=False, indent=2)}")

                # Тут ми б викликали реальну функцію, але для прикладу повернемо фіктивні дані
                if function_name == "get_weather":
                    city = function_args.get("city", "")
                    weather_data = {
                        "city": city, "temperature": "25°C", "condition": "Сонячно"}

                    # Надсилаємо результат функції назад моделі
                    messages = [
                        {"role": "system", "content": "Ви - метеорологічний помічник."},
                        {"role": "user", "content": "Яка погода у Києві сьогодні?"},
                        response_message,
                        {
                            "role": "tool",
                            "tool_call_id": tool_call.id,
                            "name": function_name,
                            "content": json.dumps(weather_data, ensure_ascii=False)
                        }
                    ]

                    second_response = client.chat.completions.create(
                        model=model_name,
                        messages=messages
                    )

                    print("\n💬 Відповідь моделі після виклику функції:")
                    print(second_response.choices[0].message.content)
        else:
            print("\n💬 Відповідь моделі:")
            print(response_message.content)

    except Exception as e:
        print(f"❌ Помилка: {str(e)}")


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


def main():
    """Головна функція"""
    print("=" * 60)
    print("🤖 Демонстрація роботи з GitHub Models")
    print("=" * 60)

    try:
        # Приклад 1: Базовий чат
        test_basic_chat()

        # Приклад 2: Стрімінг
        print("\n📝 Приклад: Стрімінг відповіді")
        prompt = "Розкажи про використання AI у сучасній розробці програмного забезпечення"
        print("\n💬 Відповідь моделі:")
        get_completion_with_streaming(prompt)

        print("\n" + "=" * 60)

        # Приклад 3: Виклик функцій
        function_calling_example()

        print("\n" + "=" * 60)
        print("✅ Демонстрація завершена!")

    except Exception as e:
        print(f"❌ Помилка: {e}")
        print("Можливо, потрібно перевірити GITHUB_TOKEN або доступ до GitHub Models")


if __name__ == "__main__":
    main()
