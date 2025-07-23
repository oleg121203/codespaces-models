import subprocess
import json
import os

def test_vscode_extensions():
    """Тест активації розширень VS Code"""
    print("🔍 Перевірка розширень VS Code...")
    
    try:
        # Список розширень
        result = subprocess.run(['code', '--list-extensions'], 
                              capture_output=True, text=True)
        extensions = result.stdout.strip().split('\n')
        
        mcp_extensions = [ext for ext in extensions if 'mcp' in ext.lower() or 'copilot' in ext.lower()]
        
        print(f"📦 Знайдено {len(mcp_extensions)} Copilot/MCP розширень:")
        for ext in mcp_extensions:
            print(f"  ✅ {ext}")
            
        return len(mcp_extensions) > 0
        
    except Exception as e:
        print(f"❌ Помилка перевірки: {e}")
        return False

def test_github_token():
    """Тест GitHub токена"""
    print("\n🔑 Перевірка GitHub токена...")
    
    token = os.getenv('GITHUB_TOKEN')
    if not token:
        print("❌ GITHUB_TOKEN не встановлений")
        return False
        
    print(f"✅ Токен встановлений ({len(token)} символів)")
    return True

def test_api_access():
    """Тест доступу до GitHub Models API"""
    print("\n🌐 Перевірка доступу до API...")
    
    try:
        import requests
        token = os.getenv('GITHUB_TOKEN')
        
        response = requests.get(
            'https://models.inference.ai.azure.com/models',
            headers={'Authorization': f'Bearer {token}'},
            timeout=10
        )
        
        if response.status_code == 200:
            models = response.json()
            print(f"✅ API доступний, знайдено {len(models)} моделей")
            return True
        else:
            print(f"❌ API недоступний: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ Помилка API: {e}")
        return False

def main():
    print("🧪 Тестування MCP Enhanced активації\n")
    
    tests = [
        ("VS Code розширення", test_vscode_extensions),
        ("GitHub токен", test_github_token), 
        ("API доступ", test_api_access),
    ]
    
    results = []
    for name, test_func in tests:
        result = test_func()
        results.append((name, result))
    
    print(f"\n📊 Результати тестування:")
    passed = sum(1 for _, result in results if result)
    
    for name, result in results:
        status = "✅ ПРОЙДЕНО" if result else "❌ ПОМИЛКА"
        print(f"  {name}: {status}")
    
    print(f"\nЗагалом: {passed}/{len(results)} тестів пройдено")
    
    if passed == len(results):
        print("\n🎉 Все працює! Спробуйте команди в VS Code:")
        print("   @mcp-enhanced help")
        print("   Ctrl+Shift+P → 'Copilot MCP: Select AI Model'")
    else:
        print("\n⚠️ Потрібно виправити помилки перед використанням")

if __name__ == "__main__":
    main()
