#!/usr/bin/env python3
"""
Демонстрация доступных моделей GitHub и их возможностей.
"""

from github_models import GitHubModelsClient
import os
import sys
import asyncio
from typing import List, Dict, Any
from pprint import pprint

# Добавляем src в PYTHONPATH
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "src"))


async def demo_models():
    """Демонстрация различных моделей GitHub."""
    print("🧠 Демонстрация моделей GitHub\n" + "=" * 40)

    # Проверка токена
    github_token = os.environ.get("GITHUB_TOKEN")
    if not github_token:
        print("❌ GITHUB_TOKEN не установлен!")
        print("Установите токен с помощью команды:")
        print("export GITHUB_TOKEN=your_token_here")
        return

    # Инициализация клиента
    client = GitHubModelsClient(api_token=github_token)

    # Получение списка моделей
    print("\n📋 Доступные модели:")
    models = await client.list_models()

    for i, model in enumerate(models, 1):
        print(
            f"{i}. {model['id']} - {model.get('description', 'Нет описания')}")

    # Демонстрация возможностей разных моделей
    models_to_demo = ["gpt-4o", "gpt-4o-mini", "o1-preview", "o1-mini"]
    code_sample = """
def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)
    
# Вызов функции для вычисления 10-го числа Фибоначчи
result = fibonacci(10)
print(f"Fibonacci(10) = {result}")
"""

    print("\n🧪 Сравнение анализа кода разными моделями:")
    for model_id in models_to_demo:
        if any(m['id'] == model_id for m in models):
            print(f"\n💻 Модель: {model_id}")
            try:
                response = await client.chat_completion(
                    messages=[
                        {"role": "system", "content": "Вы - эксперт по программированию. Проанализируйте код максимально кратко."},
                        {"role": "user",
                            "content": f"Проанализируйте этот код и предложите оптимизации (очень кратко):\n{code_sample}"}
                    ],
                    model=model_id,
                    max_tokens=200
                )
                analysis = response.get('choices', [{}])[0].get(
                    'message', {}).get('content', '').strip()
                print(f"📝 Анализ: {analysis[:150]}...")
            except Exception as e:
                print(f"❌ Ошибка: {str(e)}")
        else:
            print(f"\n⚠️ Модель {model_id} недоступна")

    print("\n✅ Демонстрация завершена")

if __name__ == "__main__":
    asyncio.run(demo_models())
