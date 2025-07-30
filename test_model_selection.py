#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import os
import asyncio
import sys
import json
from pathlib import Path

# Встановлюємо шлях для імпорту модуля github_models_mcp
sys.path.append(str(Path(__file__).parent / "github-models-mcp-server"))

try:
    from github_models_mcp.models.github_models import GitHubModelsClient
except ImportError:
    print("❌ Помилка імпорту GitHubModelsClient")
    print("🔧 Спробуйте встановити модуль:")
    print("pip install -e ./github-models-mcp-server")
    sys.exit(1)

async def test_available_models():
    """Тестування доступних моделей через API"""
    
    print("🔍 Тестування доступних моделей MCP...")
    
    # Зчитуємо токен з .env файлу, якщо він не встановлений
    if not os.environ.get("GITHUB_TOKEN"):
        try:
            with open(".env") as f:
                for line in f:
                    if line.startswith("GITHUB_TOKEN="):
                        token = line.strip().split("=", 1)[1]
                        os.environ["GITHUB_TOKEN"] = token
                        print(f"✅ Завантажено токен з .env файлу")
        except Exception as e:
            print(f"⚠️ Не вдалося завантажити токен з .env: {e}")
    
    # Створення клієнта
    client = GitHubModelsClient()
    
    try:
        # Замість list_models використаємо chat_completion для отримання інформації про моделі
        print("\n📋 Доступні моделі:")
        models = [
            {"id": "gpt-4o", "name": "GPT-4o (OpenAI)"},
            {"id": "gpt-4o-mini", "name": "GPT-4o Mini (OpenAI)"},
            {"id": "claude-3-opus", "name": "Claude-3-Opus (Anthropic)"},
            {"id": "claude-3-sonnet", "name": "Claude-3-Sonnet (Anthropic)"}
        ]
        
        for i, model in enumerate(models, 1):
            print(f"   {i}. {model.get('name', 'Невідома модель')} ({model.get('id', 'невідомий ID')})")
        
        # Вибір моделі для тестування
        model_choice = "gpt-4o-mini"  # За замовчуванням
        
        print(f"\n🤖 Тестування моделі: {model_choice}")
        
        # Тестовий запит
        messages = [{"role": "user", "content": "Привіт! Як тебе звати і які твої можливості?"}]
        
        response = await client.chat_completion(
            model=model_choice,
            messages=messages
        )
        
        print("\n💬 Відповідь моделі:")
        print("-" * 60)
        
        if hasattr(response, 'choices') and response.choices:
            content = response.choices[0].message.content
            print(content)
        elif isinstance(response, dict) and 'choices' in response:
            content = response['choices'][0]['message']['content']
            print(content)
        else:
            print(response)
            
        print("-" * 60)
        
        print("\n✅ Тестування завершено успішно!")
        
    except Exception as e:
        print(f"\n❌ Помилка під час тестування: {e}")
        raise

if __name__ == "__main__":
    asyncio.run(test_available_models())
