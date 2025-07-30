#!/usr/bin/env python3
"""
Прямий доступ до ваших 16 AI моделей
"""

import os
import sys
import time
import json

# Додаємо шлях до MCP сервера
sys.path.append('/workspaces/codespaces-models/github-models-mcp-server')

def chat_with_models():
    """Інтерактивний чат з AI моделями."""
    
    print("🤖 ПРЯМИЙ ДОСТУП ДО 16 AI МОДЕЛЕЙ")
    print("=" * 50)
    
    try:
        from github_models_mcp.config.settings import get_settings
        from openai import OpenAI
        
        # Завантажуємо налаштування
        settings = get_settings()
        
        # Ініціалізуємо клієнт
        client = OpenAI(
            base_url="https://models.inference.ai.azure.com",
            api_key=os.getenv('GITHUB_TOKEN')
        )
        
        print(f"✅ Підключено до GitHub Models API")
        print(f"🎯 Доступно {len(settings.models.models)} AI моделей")
        
        # Показуємо топ моделі
        top_models = {
            'llama-3.1-8b': 'Meta-Llama-3.1-8B-Instruct',
            'phi-3-mini-4k': 'Phi-3-mini-4k-instruct', 
            'gpt-4o-mini': 'gpt-4o-mini',
            'mistral-nemo': 'Mistral-Nemo'
        }
        
        print(f"\n🚀 Топ-4 швидкі моделі:")
        for alias, real_name in top_models.items():
            print(f"   • {alias} → {real_name}")
        
        print(f"\n💬 Спробуємо чат з найшвидшою моделлю (llama-3.1-8b):")
        
        # Тестовий запит
        prompt = "Привіт! Які моделі доступні? Відповідай українською."
        
        print(f"   Запит: {prompt}")
        print(f"   Модель: Meta-Llama-3.1-8B-Instruct")
        print(f"   Генеруємо відповідь...")
        
        start_time = time.time()
        response = client.chat.completions.create(
            model='Meta-Llama-3.1-8B-Instruct',
            messages=[{"role": "user", "content": prompt}],
            max_tokens=300,
            temperature=0.7
        )
        end_time = time.time()
        
        if response.choices:
            content = response.choices[0].message.content
            response_time = round(end_time - start_time, 2)
            
            print(f"\n✅ ВІДПОВІДЬ ({response_time}s):")
            print(f"   {content}")
            
            print(f"\n🎉 УСПІХ! AI моделі працюють!")
            
            # Показуємо всі доступні моделі
            print(f"\n📋 ВСІ ДОСТУПНІ МОДЕЛІ:")
            for i, (alias, real_name) in enumerate(settings.models.models.items(), 1):
                print(f"   {i:2d}. {alias:<20} → {real_name}")
            
            print(f"\n💡 Використання:")
            print(f"   • Прямо тут: запустіть цей скрипт знову")
            print(f"   • В коді: імпортуйте OpenAI клієнт та використовуйте")
            print(f"   • В Copilot Chat: @mcp-enhanced (після активації розширення)")
            
        else:
            print(f"❌ Порожня відповідь")
            
    except Exception as e:
        print(f"❌ Помилка: {e}")
        print(f"💡 Перевірте:")
        print(f"   • GitHub токен встановлено")
        print(f"   • MCP сервер запущений")
        print(f"   • Інтернет з'єднання")

def interactive_chat():
    """Інтерактивний чат з можливістю вибору моделі."""
    
    print(f"\n🎮 ІНТЕРАКТИВНИЙ РЕЖИМ")
    print(f"Введіть 'quit' для виходу")
    
    try:
        from github_models_mcp.config.settings import get_settings
        from openai import OpenAI
        
        settings = get_settings()
        client = OpenAI(
            base_url="https://models.inference.ai.azure.com",
            api_key=os.getenv('GITHUB_TOKEN')
        )
        
        # Швидкі моделі
        quick_models = {
            '1': ('llama-3.1-8b', 'Meta-Llama-3.1-8B-Instruct'),
            '2': ('phi-3-mini-4k', 'Phi-3-mini-4k-instruct'),
            '3': ('gpt-4o-mini', 'gpt-4o-mini'),
            '4': ('mistral-nemo', 'Mistral-Nemo')
        }
        
        print(f"\nШвидкий вибір моделі:")
        for key, (alias, _) in quick_models.items():
            print(f"   {key}. {alias}")
        
        while True:
            print(f"\n" + "-" * 30)
            model_choice = input("Оберіть модель (1-4) або 'quit': ").strip()
            
            if model_choice.lower() == 'quit':
                break
                
            if model_choice in quick_models:
                alias, real_model = quick_models[model_choice]
                
                user_input = input(f"Ваше питання для {alias}: ").strip()
                if not user_input:
                    continue
                
                print(f"🔄 Генерую відповідь...")
                
                try:
                    start_time = time.time()
                    response = client.chat.completions.create(
                        model=real_model,
                        messages=[{"role": "user", "content": user_input}],
                        max_tokens=200,
                        temperature=0.7
                    )
                    end_time = time.time()
                    
                    if response.choices:
                        content = response.choices[0].message.content
                        response_time = round(end_time - start_time, 2)
                        
                        print(f"\n🤖 {alias} ({response_time}s):")
                        print(f"{content}")
                    else:
                        print(f"❌ Порожня відповідь")
                        
                except Exception as e:
                    print(f"❌ Помилка: {e}")
            else:
                print(f"❌ Невірний вибір")
                
    except Exception as e:
        print(f"❌ Помилка ініціалізації: {e}")

if __name__ == "__main__":
    print("🔥 ЗАПУСК AI ЧАТУ")
    
    # Спочатку тестовий запит
    chat_with_models()
    
    # Потім інтерактивний режим
    try:
        interactive_choice = input(f"\n🎮 Запустити інтерактивний чат? (y/n): ").strip().lower()
        if interactive_choice == 'y':
            interactive_chat()
    except KeyboardInterrupt:
        print(f"\n👋 До побачення!")
    
    print(f"\n✨ Ваші AI моделі готові до використання!")
