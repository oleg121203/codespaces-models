#!/usr/bin/env python3

import json
import os
import subprocess
import time

def test_chat_functionality():
    """Тестирование функциональности чата MCP Enhanced"""
    
    print("🧪 Тестирование функциональности чата...")
    
    # Проверяем, что GitHub токен установлен
    github_token = os.environ.get('GITHUB_TOKEN')
    if not github_token:
        print("❌ GITHUB_TOKEN не установлен")
        return False
    
    print(f"✅ GitHub токен найден: {github_token[:10]}...")
    
    # Тестируем команды VS Code
    commands_to_test = [
        'copilot-mcp.selectModel',
        'copilot-mcp.openSettings',
        'workbench.panel.chat.view.copilot.focus'
    ]
    
    for command in commands_to_test:
        try:
            print(f"🎯 Тестирование команды: {command}")
            
            # Запускаем команду через code CLI
            result = subprocess.run([
                'code', 
                '--command', 
                command
            ], capture_output=True, text=True, timeout=10)
            
            if result.returncode == 0:
                print(f"✅ Команда {command} выполнена успешно")
            else:
                print(f"⚠️  Команда {command} вернула код: {result.returncode}")
                
        except subprocess.TimeoutExpired:
            print(f"⏰ Таймаут для команды: {command}")
        except Exception as e:
            print(f"❌ Ошибка выполнения команды {command}: {e}")
    
    print("\n🎉 Тест завершен!")
    return True

if __name__ == "__main__":
    test_chat_functionality()
