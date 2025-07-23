#!/usr/bin/env python3
"""
Простий демо-скрипт для використання AI моделей
"""

from openai import OpenAI
from github_models_mcp.config.settings import get_settings
import os
import sys
sys.path.append('/workspaces/codespaces-models/github-models-mcp-server')


def chat_with_ai(model_alias: str = "llama-3.1-8b", message: str = None):
    """Проста функція для чату з AI."""

    # Завантажуємо налаштування
    settings = get_settings()

    # Перевіряємо модель
    if model_alias not in settings.models.models:
        print(f"❌ Модель '{model_alias}' не знайдено.")
        print(f"Доступні моделі: {list(settings.models.models.keys())}")
        return

    # Ініціалізуємо клієнт
    client = OpenAI(
        base_url="https://models.inference.ai.azure.com",
        api_key=os.getenv('GITHUB_TOKEN')
    )

    real_model = settings.models.models[model_alias]

    if not message:
        message = input("💬 Ваше питання: ")

    print(f"🤖 Модель: {model_alias} ({real_model})")
    print(f"🔄 Генерую відповідь...")

    try:
        response = client.chat.completions.create(
            model=real_model,
            messages=[{"role": "user", "content": message}],
            max_tokens=500,
            temperature=0.7
        )

        if response.choices:
            content = response.choices[0].message.content
            print(f"✅ Відповідь:\n{content}")
        else:
            print(f"❌ Порожня відповідь")

    except Exception as e:
        print(f"❌ Помилка: {e}")


def list_available_models():
    """Показує всі доступні моделі."""
    settings = get_settings()

    print("🤖 Доступні AI моделі:")
    print("=" * 40)

    for alias, real_name in settings.models.models.items():
        print(f"• {alias:<20} → {real_name}")

    print(f"\n📊 Всього: {len(settings.models.models)} моделей")
    print(f"🎯 За замовчуванням: {settings.models.default_model}")


if __name__ == "__main__":
    print("🚀 AI Chat Demo")
    print("=" * 30)

    # Показуємо доступні моделі
    list_available_models()

    print("\n" + "=" * 30)

    # Приклади використання
    examples = [
        ("llama-3.1-8b", "Напиши привітання українською"),
        ("phi-3-mini-4k", "Що таке Python?"),
        ("gpt-4o-mini", "Створи простий список покупок"),
    ]

    print("📝 Приклади:")
    for model, question in examples:
        print(f"\n🔸 Модель: {model}")
        chat_with_ai(model, question)
        print("-" * 30)

    print("\n💡 Використання:")
    print("python3 ai_demo.py")
    print("\n📚 Код для ваших скриптів:")
    print("""
from github_models_mcp.config.settings import get_settings
from openai import OpenAI
import os

settings = get_settings()
client = OpenAI(
    base_url="https://models.inference.ai.azure.com",
    api_key=os.getenv('GITHUB_TOKEN')
)

response = client.chat.completions.create(
    model=settings.models.models['llama-3.1-8b'],  # найшвидша!
    messages=[{"role": "user", "content": "Ваше питання"}],
    max_tokens=200
)

print(response.choices[0].message.content)
""")
