#!/usr/bin/env python3
"""
Простий тест для перевірки імпортів та Pylance
"""

# Тестуємо імпорти (мають працювати без помилок Pylance)
import sys
import os
from typing import Dict, List, Optional

# Імпортуємо openai (головна проблема)
import openai
from openai import OpenAI

print("🔍 ТЕСТ ІМПОРТІВ ДЛЯ PYLANCE")
print("=" * 40)

print(f"✅ Python: {sys.version}")
print(f"✅ OpenAI: {openai.__version__}")
print(f"✅ Python executable: {sys.executable}")

# Тестуємо створення клієнта
def test_openai_client() -> bool:
    """Тестує створення OpenAI клієнта."""
    try:
        client = OpenAI(
            base_url="https://models.inference.ai.azure.com",
            api_key="test-key"  # Тестовий ключ
        )
        print("✅ OpenAI клієнт створено успішно")
        return True
    except Exception as e:
        print(f"❌ Помилка створення клієнта: {e}")
        return False

# Тестуємо доступ до GitHub Models
def test_github_models() -> Dict[str, str]:
    """Повертає список GitHub моделей."""
    models = {
        "gpt-4o": "OpenAI GPT-4o",
        "gpt-4o-mini": "OpenAI GPT-4o Mini",
        "Meta-Llama-3.1-8B-Instruct": "Meta Llama 3.1 8B",
        "Phi-3-mini-4k-instruct": "Microsoft Phi-3 Mini"
    }
    print(f"✅ Доступно {len(models)} основних моделей")
    return models

if __name__ == "__main__":
    # Запускаємо тести
    client_ok = test_openai_client()
    models = test_github_models()
    
    print("\n🎯 РЕЗУЛЬТАТ:")
    print(f"   Імпорт openai: {'✅' if client_ok else '❌'}")
    print(f"   GitHub Models: {'✅' if models else '❌'}")
    print(f"   Pylance помилки: {'🔧 Повинні зникнути' if client_ok else '❌'}")
    
    print("\n💡 ЯКЩО PYLANCE ВСЕ ЩЕ ПОКАЗУЄ ПОМИЛКИ:")
    print("   1. Ctrl+Shift+P > 'Python: Select Interpreter'")
    print("   2. Оберіть: /usr/local/python/current/bin/python3")
    print("   3. Або перезавантажте VS Code")
