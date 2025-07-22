#!/usr/bin/env python3
"""
Тест інтеграції MCP Enhanced розширення з GitHub Models
"""

import requests
import time
import json


def test_mcp_server():
    """Тестує підключення до MCP сервера"""
    try:
        response = requests.get('http://localhost:3000/health', timeout=5)
        if response.status_code == 200:
            print("✅ MCP сервер працює")
            return True
    except Exception as e:
        print(f"❌ MCP сервер недоступний: {e}")
        return False


def test_github_models():
    """Тестує доступ до GitHub Models API"""
    try:
        response = requests.get('http://localhost:3000/models', timeout=10)
        if response.status_code == 200:
            models = response.json()
            print(f"✅ Доступні моделі: {len(models.get('models', []))}")
            for model in models.get('models', [])[:3]:
                print(f"  - {model}")
            return True
    except Exception as e:
        print(f"❌ Помилка отримання моделей: {e}")
        return False


def main():
    print("🔧 Тестування MCP Enhanced розширення...")
    print("=" * 50)

    # Чекаємо на запуск сервера
    print("⏳ Очікування запуску MCP сервера...")
    time.sleep(3)

    # Тест MCP сервера
    mcp_ok = test_mcp_server()

    # Тест GitHub Models
    models_ok = test_github_models()

    print("=" * 50)
    if mcp_ok and models_ok:
        print("✅ Всі тести пройшли успішно!")
        print("🚀 MCP Enhanced розширення готове до роботи!")
    else:
        print("❌ Деякі тести не пройшли")
        print("🔧 Перевірте конфігурацію")


if __name__ == "__main__":
    main()
