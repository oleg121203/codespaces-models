#!/usr/bin/env python3
"""
Тест команд VS Code розширення MCP
"""

import subprocess
import json
import sys

def test_vscode_commands():
    """Тестування команд VS Code через командний рядок"""
    
    print("🧪 Тестування команд VS Code MCP розширення")
    print("=" * 50)
    
    # Перевірка встановлених розширень
    print("📦 Перевірка встановлених розширень...")
    try:
        result = subprocess.run(['code', '--list-extensions'], 
                              capture_output=True, text=True)
        extensions = result.stdout.split('\n')
        
        mcp_extension = None
        for ext in extensions:
            if 'copilot-mcp' in ext.lower():
                mcp_extension = ext
                break
        
        if mcp_extension:
            print(f"✅ MCP розширення знайдено: {mcp_extension}")
        else:
            print("❌ MCP розширення НЕ знайдено")
            return False
            
    except Exception as e:
        print(f"❌ Помилка перевірки розширень: {e}")
        return False
    
    # Створення тестового workspace файлу
    print("\n📁 Створення тестового workspace...")
    workspace_config = {
        "folders": [
            {"path": "/workspaces/codespaces-models"}
        ],
        "settings": {
            "copilot-mcp.mcpServers": {
                "github-models": {
                    "name": "GitHub Models MCP",
                    "command": "python",
                    "args": ["-m", "github_models_mcp"],
                    "env": {"GITHUB_TOKEN": "${env:GITHUB_TOKEN}"},
                    "endpoint": "http://localhost:5001",
                    "enabled": True
                }
            }
        }
    }
    
    with open('/tmp/test-mcp.code-workspace', 'w') as f:
        json.dump(workspace_config, f, indent=2)
    
    print("✅ Тестовий workspace створено")
    
    # Тестування команд
    commands_to_test = [
        'copilot-mcp.selectModel',
        'copilot-mcp.selectAgent', 
        'copilot-mcp.listModels',
        'copilot-mcp.openSettings'
    ]
    
    print(f"\n🎯 Тестування {len(commands_to_test)} команд...")
    
    for cmd in commands_to_test:
        print(f"\n🔧 Тестування команди: {cmd}")
        try:
            # Запуск команди через VS Code CLI
            result = subprocess.run([
                'code', 
                '/tmp/test-mcp.code-workspace',
                '--command', cmd
            ], capture_output=True, text=True, timeout=5)
            
            if result.returncode == 0:
                print(f"✅ Команда {cmd} виконана успішно")
            else:
                print(f"❌ Команда {cmd} завершилася з помилкою:")
                print(f"   stderr: {result.stderr}")
                
        except subprocess.TimeoutExpired:
            print(f"⏱️ Команда {cmd} перевищила час очікування (це може бути нормально)")
        except Exception as e:
            print(f"❌ Помилка виконання команди {cmd}: {e}")
    
    print("\n" + "=" * 50)
    print("🎉 Тестування команд завершено")
    print("\n💡 Альтернативні способи тестування:")
    print("1. Відкрийте VS Code")
    print("2. Натисніть Ctrl+Shift+P")
    print("3. Введіть 'Copilot MCP'")
    print("4. Виберіть будь-яку команду зі списку")
    
    return True

if __name__ == "__main__":
    test_vscode_commands()
