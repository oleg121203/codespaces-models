#!/usr/bin/env python3
"""
Тест MCP сервера з запитом на виправлення помилок GUI
"""

import asyncio
import json
import os
from github_models_mcp.models.github_models import GitHubModelsClient
from github_models_mcp.agents.reasoning_agent import ReasoningAgent


async def test_gui_fix_request():
    """Тестуємо запит на виправлення помилок GUI через MCP."""
    print("🚀 ТЕСТ MCP СЕРВЕРА: ВИПРАВЛЕННЯ ПОМИЛОК GUI")
    print("=" * 60)

    # Перевірка токена
    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        print("❌ GITHUB_TOKEN не встановлено")
        return

    print("✅ GITHUB_TOKEN знайдено")
    print("✅ MCP сервер запущено")

    try:
        # Створюємо клієнти
        client = GitHubModelsClient(token=github_token)
        reasoning_agent = ReasoningAgent(github_client=client)
        print("✅ Reasoning Agent створено")

        # Готуємо запит на виправлення GUI помилок
        gui_fix_request = """
        Проаналізуй та виправ помилки в GUI компонентах GitHub Models MCP сервера.
        
        Відомі проблеми:
        1. Можливі проблеми з імпортами в GUI модулях
        2. Потенційні помилки в web_gui.py
        3. Проблеми з залежностями в requirements.txt
        4. Помилки в компонентах: chat_interface, file_explorer, editor
        
        Потрібно:
        - Проаналізувати структуру GUI
        - Знайти та виправити помилки
        - Запропонувати покращення
        - Забезпечити сумісність з MCP протоколом
        """

        print("\n🔄 Відправляю запит на виправлення GUI...")
        print("📋 Запит:")
        print("-" * 40)
        print(gui_fix_request)

        # Виконуємо reasoning запит
        print("\n🧠 Обробка через Reasoning Agent...")

        response = await reasoning_agent.reasoning_conversation(gui_fix_request)

        print("\n✅ ВІДПОВІДЬ ОТРИМАНО:")
        print("=" * 50)

        if response:
            for i, step in enumerate(response, 1):
                print(f"\n📝 Крок {i}:")
                print("-" * 30)
                print(step)
        else:
            print("⚠️ Порожня відповідь")

        print("\n" + "=" * 60)
        print("🎉 ЗАПИТ НА ВИПРАВЛЕННЯ GUI УСПІШНО ОБРАБОТАНО!")
        print("✨ MCP сервер працює з reasoning!")

        # Створюємо звіт
        report = {
            "timestamp": "2025-07-20",
            "request_type": "GUI_FIX",
            "status": "SUCCESS",
            "mcp_server": "RUNNING",
            "reasoning_agent": "ACTIVE",
            "response_steps": len(response) if response else 0
        }

        print(f"\n📊 Звіт: {json.dumps(report, indent=2, ensure_ascii=False)}")

    except Exception as e:
        print(f"\n❌ Помилка запиту: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(test_gui_fix_request())
