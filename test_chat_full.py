#!/usr/bin/env python3

import json
import os
import subprocess
import time

def test_chat_functionality():
    """Тестирование функциональности чата MCP Enhanced"""
    
    print("🧪 Тестирование функциональности MCP Enhanced...")
    
    # Проверяем, что GitHub токен установлен
    github_token = os.environ.get('GITHUB_TOKEN')
    if not github_token:
        print("❌ GITHUB_TOKEN не установлен")
        # Устанавливаем токен из .env файла
        try:
            with open('/workspaces/codespaces-models/.env', 'r') as f:
                for line in f:
                    if line.startswith('GITHUB_TOKEN='):
                        github_token = line.split('=', 1)[1].strip()
                        os.environ['GITHUB_TOKEN'] = github_token
                        print(f"✅ GitHub токен загружен из .env: {github_token[:10]}...")
                        break
        except FileNotFoundError:
            print("❌ Файл .env не найден")
            return False
    else:
        print(f"✅ GitHub токен найден: {github_token[:10]}...")
    
    # Тестируем команды VS Code
    commands_to_test = [
        'copilot-mcp.selectModel',
        'copilot-mcp.openSettings',
        'workbench.panel.chat.view.copilot.focus'
    ]
    
    successful_commands = 0
    
    for command in commands_to_test:
        try:
            print(f"🎯 Тестирование команды: {command}")
            
            # Запускаем команду через code CLI
            result = subprocess.run([
                'code', 
                '--command', 
                command
            ], capture_output=True, text=True, timeout=15)
            
            if result.returncode == 0:
                print(f"✅ Команда {command} выполнена успешно")
                successful_commands += 1
            else:
                print(f"⚠️  Команда {command} вернула код: {result.returncode}")
                if result.stderr:
                    print(f"   Ошибка: {result.stderr.strip()}")
                
        except subprocess.TimeoutExpired:
            print(f"⏰ Таймаут для команды: {command}")
        except Exception as e:
            print(f"❌ Ошибка выполнения команды {command}: {e}")
    
    print(f"\n📊 Результаты: {successful_commands}/{len(commands_to_test)} команд выполнено успешно")
    
    # Дополнительные тесты
    print("\n🔍 Дополнительное тестирование...")
    
    # Проверяем, что расширение установлено
    try:
        result = subprocess.run([
            'code', '--list-extensions'
        ], capture_output=True, text=True, timeout=10)
        
        if 'copilot-mcp-enhanced' in result.stdout:
            print("✅ Расширение MCP Enhanced установлено")
        else:
            print("❌ Расширение MCP Enhanced не найдено в списке")
            
    except Exception as e:
        print(f"❌ Ошибка проверки расширений: {e}")
    
    print("\n🎉 Тест завершен!")
    print("\n💡 Для полного тестирования:")
    print("1. Откройте VS Code")
    print("2. Используйте Ctrl+Shift+P > 'Select Model'")
    print("3. Откройте чат и введите '@mcp Привіт!'")
    print("4. Попробуйте '@mcp /model' и '@mcp /test'")
    
    return successful_commands > 0

if __name__ == "__main__":
    test_chat_functionality()
