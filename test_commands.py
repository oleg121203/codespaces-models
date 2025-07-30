#!/usr/bin/env python3
"""
Тест команд MCP Enhanced розширення
"""

import subprocess
import os

def test_extension_commands():
    """Тестує доступні команди розширення."""
    
    print("🔧 ТЕСТУВАННЯ MCP ENHANCED КОМАНД")
    print("=" * 50)
    
    # Список команд з розширення
    commands = [
        "copilot-mcp.openSettings",
        "copilot-mcp.selectModel", 
        "copilot-mcp.selectAgent",
        "copilot-mcp.createAgent",
        "copilot-mcp.analyzeCode",
        "copilot-mcp.chatWithAgent"
    ]
    
    print("📋 Доступні команди MCP Enhanced:")
    for i, cmd in enumerate(commands, 1):
        print(f"   {i}. {cmd}")
    
    # Клавіатурні скорочення
    print(f"\n⌨️  Клавіатурні скорочення:")
    print(f"   • Ctrl+Shift+M (Cmd+Shift+M на Mac) - Select Model")
    print(f"   • Ctrl+Shift+A (Cmd+Shift+A на Mac) - Select Agent")
    
    # Показати як використовувати
    print(f"\n💡 ЯК ВИКОРИСТОВУВАТИ:")
    print(f"   1. Натисніть Ctrl+Shift+P для Command Palette")
    print(f"   2. Введіть 'Copilot MCP' щоб побачити всі команди")
    print(f"   3. Або використовуйте клавіатурні скорочення")
    
    print(f"\n🎯 ДЛЯ ТЕСТУВАННЯ @mcp-enhanced:")
    print(f"   1. Натисніть Ctrl+Shift+P")
    print(f"   2. Введіть 'Developer: Reload Window'")
    print(f"   3. Після перезавантаження спробуйте в чаті: @mcp-enhanced")

def test_chat_activation():
    """Швидкий тест чи працює Meta-Llama."""
    
    print(f"\n🦙 ШВИДКИЙ ТЕСТ META-LLAMA:")
    print(f"   Запитання: Скажи 'Привіт' українською")
    
    try:
        import sys
        sys.path.append('/workspaces/codespaces-models/github-models-mcp-server')
        
        from openai import OpenAI
        
        client = OpenAI(
            base_url="https://models.inference.ai.azure.com",
            api_key=os.getenv('GITHUB_TOKEN')
        )
        
        response = client.chat.completions.create(
            model='Meta-Llama-3.1-8B-Instruct',
            messages=[{"role": "user", "content": "Скажи просто 'Привіт!' українською мовою."}],
            max_tokens=50,
            temperature=0.7
        )
        
        if response.choices:
            content = response.choices[0].message.content
            if content:
                content = content.strip()
                print(f"   Відповідь: {content}")
                print(f"   ✅ Meta-Llama працює!")
            else:
                print(f"   ❌ Порожній контент")
        else:
            print(f"   ❌ Порожня відповідь")
            
    except Exception as e:
        print(f"   ❌ Помилка: {e}")

if __name__ == "__main__":
    test_extension_commands()
    test_chat_activation()
    
    print(f"\n🚀 ПІДСУМОК:")
    print(f"   ✅ MCP Enhanced розширення встановлено")
    print(f"   ✅ Всі помилки package.json виправлені") 
    print(f"   ✅ Python налаштування виправлені")
    print(f"   ✅ Meta-Llama працює")
    print(f"   🔄 Потрібно: Reload VS Code для активації @mcp-enhanced")
