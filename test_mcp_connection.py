#!/usr/bin/env python3
"""
Тест підключення до MCP сервера
"""
import requests
import json

def test_mcp_connection():
    try:
        # Спробуємо підключитися до сервера
        print("🔍 Тестування підключення до MCP сервера...")
        
        # Перевіряємо, чи сервер відповідає на localhost:3000
        import socket
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        result = sock.connect_ex(('localhost', 3000))
        sock.close()
        
        if result == 0:
            print("✅ MCP сервер доступний на localhost:3000")
            return True
        else:
            print("❌ MCP сервер недоступний на localhost:3000")
            return False
            
    except Exception as e:
        print(f"❌ Помилка тестування: {e}")
        return False

if __name__ == "__main__":
    test_mcp_connection()
