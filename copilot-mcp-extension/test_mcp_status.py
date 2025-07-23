#!/usr/bin/env python3
"""
Тест статусу MCP Enhanced розширення
"""
import subprocess
import os
import json
import requests

def check_extensions():
    """Перевірка встановлених розширень"""
    print("🔍 Перевірка розширень VS Code...")
    
    try:
        result = subprocess.run(['code', '--list-extensions'], 
                              capture_output=True, text=True)
        extensions = result.stdout.strip().split('\n')
        
        copilot_extensions = [ext for ext in extensions if 'copilot' in ext.lower()]
        mcp_extensions = [ext for ext in extensions if 'mcp' in ext.lower()]
        
        print(f"📦 Copilot розширення ({len(copilot_extensions)}):")
        for ext in copilot_extensions:
            print(f"  ✅ {ext}")
            
        print(f"�� MCP розширення ({len(mcp_extensions)}):")
        for ext in mcp_extensions:
            print(f"  ✅ {ext}")
            
        return len(mcp_extensions) > 0
        
    except Exception as e:
        print(f"❌ Помилка: {e}")
        return False

def check_github_api():
    """Перевірка GitHub Models API"""
    print("\n🌐 Перевірка GitHub Models API...")
    
    token = os.getenv('GITHUB_TOKEN')
    if not token:
        print("❌ GITHUB_TOKEN не встановлений")
        return False
    
    try:
        response = requests.get(
            'https://models.inference.ai.azure.com/models',
            headers={'Authorization': f'Bearer {token}'},
            timeout=10
        )
        
        if response.status_code == 200:
            models = response.json()
            chat_models = [m for m in models if m.get('task') == 'chat-completion']
            embed_models = [m for m in models if m.get('task') == 'embeddings']
            
            print(f"✅ API працює!")
            print(f"  💬 Chat моделей: {len(chat_models)}")
            print(f"  📊 Embedding моделей: {len(embed_models)}")
            print(f"  🎯 Всього: {len(models)}")
            
            return True
        else:
            print(f"❌ API помилка: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Помилка API: {e}")
        return False

def check_vscode_settings():
    """Перевірка налаштувань VS Code"""
    print("\n⚙️ Перевірка налаштувань VS Code...")
    
    settings_path = '/workspaces/codespaces-models/.vscode/settings.json'
    
    if os.path.exists(settings_path):
        try:
            with open(settings_path, 'r') as f:
                settings = json.load(f)
            
            mcp_settings = {k: v for k, v in settings.items() if 'mcp' in k.lower()}
            copilot_settings = {k: v for k, v in settings.items() if 'copilot' in k.lower()}
            
            print(f"✅ Налаштування знайдені:")
            print(f"  🔧 MCP налаштувань: {len(mcp_settings)}")
            print(f"  🤖 Copilot налаштувань: {len(copilot_settings)}")
            
            if mcp_settings:
                print(f"  📋 MCP конфігурація:")
                for key, value in mcp_settings.items():
                    print(f"    • {key}: {type(value).__name__}")
                    
            return True
            
        except Exception as e:
            print(f"❌ Помилка читання налаштувань: {e}")
            return False
    else:
        print(f"❌ Файл налаштувань не знайдений: {settings_path}")
        return False

def main():
    print("🧪 Діагностика MCP Enhanced\n")
    
    tests = [
        ("Розширення VS Code", check_extensions),
        ("GitHub Models API", check_github_api),
        ("Налаштування VS Code", check_vscode_settings),
    ]
    
    results = []
    for name, test_func in tests:
        print(f"{'='*50}")
        result = test_func()
        results.append((name, result))
        print()
    
    # Підсумок
    print(f"{'='*50}")
    print("📊 ПІДСУМОК ДІАГНОСТИКИ")
    print(f"{'='*50}")
    
    passed = 0
    for name, result in results:
        status = "✅ ПРОЙДЕНО" if result else "❌ ПОМИЛКА"
        print(f"{name:<25} | {status}")
        if result:
            passed += 1
    
    print(f"\nРезультат: {passed}/{len(results)} тестів пройдено")
    
    if passed == len(results):
        print("\n🎉 ВСЕ ГОТОВО! Тепер можна використовувати:")
        print("   1. Відкрийте Copilot Chat (Ctrl+Shift+I)")
        print("   2. Введіть: @mcp-enhanced help")
        print("   3. Або: Ctrl+Shift+P → 'Copilot MCP: Select AI Model'")
    else:
        print(f"\n⚠️ Потрібно виправити {len(results) - passed} проблем(и)")
        
        if passed == 0:
            print("🔧 Спробуйте перезавантажити VS Code:")
            print("   code --reload-window")

if __name__ == "__main__":
    main()
