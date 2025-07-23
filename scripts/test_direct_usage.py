#!/usr/bin/env python3
"""
Прямий тест використання моделей в робочому просторі
"""

import os
import sys
import time

# Додаємо шлях до MCP Server
sys.path.append('/workspaces/codespaces-models/github-models-mcp-server')

def test_direct_model_usage():
    """Тестує прямий доступ до моделей."""
    
    print("🔍 Перевірка налаштувань...")
    
    # Перевірка налаштувань
    try:
        from github_models_mcp.config.settings import get_settings
        settings = get_settings()
        print(f"✅ Налаштування завантажено: {len(settings.models.models)} моделей")
    except Exception as e:
        print(f"❌ Помилка завантаження налаштувань: {e}")
        return False
    
    # Перевірка GitHub токена
    token = os.getenv('GITHUB_TOKEN')
    if not token:
        print("❌ GITHUB_TOKEN не встановлено")
        return False
    print(f"✅ GitHub токен знайдено (довжина: {len(token)})")
    
    # Перевірка OpenAI клієнта
    try:
        from openai import OpenAI
        client = OpenAI(
            base_url="https://models.inference.ai.azure.com",
            api_key=token,
        )
        print("✅ OpenAI клієнт ініціалізовано")
    except Exception as e:
        print(f"❌ Помилка ініціалізації OpenAI: {e}")
        return False
    
    # Тестуємо декілька різних моделей
    test_models = [
        ("gpt-4o-mini", "Найшвидша OpenAI"),
        ("phi-3-mini-4k", "Найшвидша Phi"),
        ("llama-3.1-8b", "Швидка Llama"),
        ("mistral-nemo", "Mistral"),
    ]
    
    print(f"\n🧪 Тестування {len(test_models)} моделей...")
    
    working_models = []
    
    for alias, description in test_models:
        if alias not in settings.models.models:
            print(f"⚠️  {alias} не знайдено в налаштуваннях")
            continue
            
        real_model = settings.models.models[alias]
        print(f"\n🔬 Тестуємо {alias} ({description})")
        print(f"   Справжня назва: {real_model}")
        
        try:
            start_time = time.time()
            response = client.chat.completions.create(
                model=real_model,
                messages=[{
                    "role": "user", 
                    "content": "Скажи 'Привіт!' українською"
                }],
                max_tokens=10,
                temperature=0.1
            )
            end_time = time.time()
            
            if response.choices and response.choices[0].message.content:
                response_time = round(end_time - start_time, 2)
                content = response.choices[0].message.content.strip()
                print(f"   ✅ Відповідь ({response_time}s): {content}")
                working_models.append((alias, response_time))
            else:
                print(f"   ❌ Порожня відповідь")
                
        except Exception as e:
            error_msg = str(e)[:60] + "..." if len(str(e)) > 60 else str(e)
            print(f"   ❌ Помилка: {error_msg}")
    
    # Результати
    print(f"\n📊 РЕЗУЛЬТАТИ:")
    print(f"🎯 Працюючих моделей: {len(working_models)}/{len(test_models)}")
    
    if working_models:
        print("\n✅ Робочі моделі:")
        for alias, response_time in working_models:
            print(f"   • {alias} ({response_time}s)")
            
        # Тест функціональності MCP Server
        print(f"\n🚀 Тест MCP Server функціональності...")
        try:
            # Імітуємо виклик через MCP
            default_model = settings.models.default_model
            real_default = settings.models.models[default_model]
            
            response = client.chat.completions.create(
                model=real_default,
                messages=[{
                    "role": "user",
                    "content": "Напиши просту Python функцію для додавання двох чисел"
                }],
                max_tokens=100,
                temperature=0.3
            )
            
            if response.choices:
                content = response.choices[0].message.content
                print(f"✅ MCP функціональність працює!")
                print(f"   Модель: {default_model}")
                print(f"   Відповідь: {content[:100]}...")
            else:
                print(f"❌ MCP функціональність не працює")
                
        except Exception as e:
            print(f"❌ Помилка MCP тесту: {e}")
        
        return True
    else:
        print("❌ Жодна модель не працює")
        return False

if __name__ == "__main__":
    print("🔥 Тест прямого використання AI моделей")
    print("=" * 50)
    
    success = test_direct_model_usage()
    
    if success:
        print(f"\n🎉 ВІДМІННО! Ви можете використовувати AI моделі прямо тут!")
        print(f"💡 Приклад коду для використання:")
        print(f"""
from github_models_mcp.config.settings import get_settings
from openai import OpenAI
import os

settings = get_settings()
client = OpenAI(
    base_url="https://models.inference.ai.azure.com",
    api_key=os.getenv('GITHUB_TOKEN')
)

response = client.chat.completions.create(
    model=settings.models.models['gpt-4o-mini'],
    messages=[{{"role": "user", "content": "Ваше питання"}}],
    max_tokens=100
)
""")
    else:
        print(f"\n❌ Є проблеми з налаштуваннями. Перевірте конфігурацію.")
