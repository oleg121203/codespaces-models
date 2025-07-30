#!/usr/bin/env python3
"""
Діагностика активації MCP розширення в VS Code
"""

import os
import json
import glob
import subprocess
from pathlib import Path

def check_extension_logs():
    """Перевірка логів розширення VS Code"""
    
    print("🔍 Діагностика MCP розширення в VS Code")
    print("=" * 50)
    
    # Знайти логи VS Code
    vscode_data_dirs = [
        "~/.vscode-server/data/logs",
        "~/.vscode/logs",
        "/tmp/vscode-logs"
    ]
    
    for log_dir in vscode_data_dirs:
        expanded_dir = os.path.expanduser(log_dir)
        if os.path.exists(expanded_dir):
            print(f"📁 Знайдено директорію логів: {expanded_dir}")
            
            # Шукаємо лог файли розширень
            log_files = glob.glob(f"{expanded_dir}/**/exthost*.log", recursive=True)
            
            for log_file in log_files:
                print(f"📄 Перевірка файлу: {log_file}")
                try:
                    with open(log_file, 'r') as f:
                        content = f.read()
                        
                        # Шукаємо згадки про MCP розширення
                        if 'copilot-mcp' in content or 'mcp-enhanced' in content:
                            print("🔍 Знайдено згадки про MCP розширення:")
                            lines = content.split('\n')
                            for i, line in enumerate(lines):
                                if 'copilot-mcp' in line or 'mcp-enhanced' in line:
                                    print(f"   {i}: {line.strip()}")
                                    
                except Exception as e:
                    print(f"❌ Помилка читання {log_file}: {e}")
    
    # Перевірка активних розширень
    print("\n🔌 Перевірка активних розширень...")
    try:
        result = subprocess.run([
            'code', '--list-extensions', '--show-versions'
        ], capture_output=True, text=True)
        
        extensions = result.stdout.split('\n')
        mcp_extensions = [ext for ext in extensions if 'copilot' in ext.lower()]
        
        print("📦 Знайдені Copilot розширення:")
        for ext in mcp_extensions:
            if ext.strip():
                print(f"   - {ext}")
                
    except Exception as e:
        print(f"❌ Помилка перевірки розширень: {e}")

def check_workspace_settings():
    """Перевірка налаштувань workspace"""
    
    print("\n⚙️ Перевірка налаштувань workspace...")
    
    # Перевірка глобальних налаштувань
    settings_files = [
        "~/.vscode-server/data/Machine/settings.json",
        "~/.vscode/settings.json",
        ".vscode/settings.json"
    ]
    
    for settings_file in settings_files:
        expanded_file = os.path.expanduser(settings_file)
        if os.path.exists(expanded_file):
            print(f"📄 Знайдено файл налаштувань: {expanded_file}")
            try:
                with open(expanded_file, 'r') as f:
                    settings = json.load(f)
                    
                    # Шукаємо MCP налаштування
                    for key, value in settings.items():
                        if 'mcp' in key.lower() or 'copilot-mcp' in key.lower():
                            print(f"   🔧 {key}: {value}")
                            
            except Exception as e:
                print(f"❌ Помилка читання налаштувань: {e}")

def suggest_fixes():
    """Пропозиції виправлень"""
    
    print("\n🔧 Пропозиції виправлень:")
    print("=" * 50)
    
    fixes = [
        "1. Перезавантажте VS Code повністю (закрийте всі вікна)",
        "2. Видаліть та перевстановіть MCP розширення:",
        "   code --uninstall-extension mcp-enhanced.copilot-mcp-enhanced",
        "   code --install-extension ./copilot-mcp-extension/copilot-mcp-enhanced-*.vsix",
        "3. Очистіть кеш розширень:",
        "   rm -rf ~/.vscode-server/extensions/mcp-enhanced*",
        "4. Перевірте, чи не конфліктує з іншими Copilot розширеннями",
        "5. Спробуйте запустити VS Code з чистим профілем:",
        "   code --user-data-dir=/tmp/clean-vscode"
    ]
    
    for fix in fixes:
        print(f"   {fix}")

if __name__ == "__main__":
    check_extension_logs()
    check_workspace_settings()
    suggest_fixes()
