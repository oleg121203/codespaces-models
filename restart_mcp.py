#!/usr/bin/env python3
"""
Скрипт для перезапуску MCP сервера
"""
import subprocess
import sys
import time
import os

def restart_mcp_server():
    print("🔄 Перезапуск GitHub Models MCP Server...")
    
    # Змінюємо директорію
    os.chdir("/workspaces/codespaces-models/github-models-mcp-server")
    
    # Запускаємо сервер
    try:
        subprocess.run([
            "/usr/local/python/current/bin/python3",
            "-m", 
            "github_models_mcp.core.server"
        ], env={**os.environ, "GITHUB_TOKEN": os.environ.get("GITHUB_TOKEN", "")})
    except KeyboardInterrupt:
        print("\n⏹️  Сервер зупинено користувачем")
    except Exception as e:
        print(f"❌ Помилка запуску сервера: {e}")

if __name__ == "__main__":
    restart_mcp_server()
