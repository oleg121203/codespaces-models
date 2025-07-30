#!/usr/bin/env python3
"""
Тестування всіх доступних моделей GitHub Models API
"""

import os
import requests
import json
from pathlib import Path

def test_all_api_models():
    """Тестує всі моделі з API."""
    token = os.getenv("GITHUB_TOKEN")
    if not token:
        print("❌ GITHUB_TOKEN не встановлений!")
        return
    
    print("🔍 Отримання списку моделей з API...")
    
    # Отримати всі моделі з API
    try:
        response = requests.get(
            "https://models.inference.ai.azure.com/models", 
            headers={"Authorization": f"Bearer {token}"}
        )
        response.raise_for_status()
        models = response.json()
    except Exception as e:
        print(f"❌ Помилка отримання моделей: {e}")
        return
    
    print(f"✅ Знайдено {len(models)} моделей в API\n")
    
    # Групувати за типом
    chat_models = []
    embedding_models = []
    
    for model in models:
        if model['task'] == 'chat-completion':
            chat_models.append(model['name'])
        elif model['task'] == 'embeddings':
            embedding_models.append(model['name'])
    
    print(f"💬 Chat моделі ({len(chat_models)}):")
    for i, m in enumerate(sorted(chat_models), 1):
        print(f"  {i:2d}. {m}")
    
    print(f"\n📊 Embedding моделі ({len(embedding_models)}):")
    for i, m in enumerate(sorted(embedding_models), 1):
        print(f"  {i:2d}. {m}")
    
    print(f"\n📈 Загальна статистика:")
    print(f"  - Chat моделі: {len(chat_models)}")
    print(f"  - Embedding моделі: {len(embedding_models)}")
    print(f"  - Всього: {len(models)}")
    
    return chat_models, embedding_models

def test_configured_models():
    """Тестує моделі з нашої конфігурації."""
    try:
        import sys
        sys.path.append('/workspaces/codespaces-models/github-models-mcp-server')
        from github_models_mcp.config.settings import Settings
        
        settings = Settings()
        configured_models = settings.models.models
        
        print(f"\n🔧 Моделі в конфігурації ({len(configured_models)}):")
        for i, (key, model_name) in enumerate(sorted(configured_models.items()), 1):
            print(f"  {i:2d}. {key} → {model_name}")
        
        # Перевірка embedding моделей якщо є
        if hasattr(settings.models, 'embedding_models'):
            embedding_configured = settings.models.embedding_models
            print(f"\n📊 Embedding моделі в конфігурації ({len(embedding_configured)}):")
            for i, (key, model_name) in enumerate(sorted(embedding_configured.items()), 1):
                print(f"  {i:2d}. {key} → {model_name}")
        
        return configured_models
        
    except Exception as e:
        print(f"❌ Помилка завантаження конфігурації: {e}")
        return {}

def quick_model_test():
    """Швидкий тест кількох моделей."""
    token = os.getenv("GITHUB_TOKEN")
    if not token:
        print("❌ GITHUB_TOKEN не встановлений!")
        return
    
    test_models = [
        "gpt-4o-mini",
        "Phi-3.5-mini-instruct", 
        "Meta-Llama-3.1-8B-Instruct",
        "Mistral-Nemo"
    ]
    
    print(f"\n🚀 Швидкий тест {len(test_models)} моделей:")
    
    for model in test_models:
        try:
            response = requests.post(
                "https://models.inference.ai.azure.com/chat/completions",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": model,
                    "messages": [{"role": "user", "content": "Say 'Hello' in one word"}],
                    "max_tokens": 5
                },
                timeout=10
            )
            
            if response.status_code == 200:
                result = response.json()
                message = result['choices'][0]['message']['content'].strip()
                print(f"  ✅ {model}: {message}")
            else:
                print(f"  ❌ {model}: HTTP {response.status_code}")
                
        except Exception as e:
            print(f"  ❌ {model}: {str(e)}")

if __name__ == "__main__":
    print("=== Тестування GitHub Models API ===\n")
    
    # Тест API моделей
    result = test_all_api_models()
    if result:
        api_chat, api_embedding = result
    else:
        api_chat, api_embedding = [], []
    
    # Тест конфігурації
    configured = test_configured_models()
    
    # Швидкий тест
    quick_model_test()
    
    print(f"\n📋 Підсумок:")
    print(f"  - API chat моделі: {len(api_chat)}")
    print(f"  - API embedding моделі: {len(api_embedding)}")
    print(f"  - Конфігуровані моделі: {len(configured)}")
    
    if api_chat and configured:
        missing_in_config = set(api_chat) - set(configured.values())
        if missing_in_config:
            print(f"  - Відсутні в конфігурації: {len(missing_in_config)} моделей")
            for model in sorted(missing_in_config):
                print(f"    • {model}")
