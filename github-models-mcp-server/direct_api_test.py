#!/usr/bin/env python3
"""
Прямий тест реального запиту до GitHub Models API
"""

import asyncio
import os

from github_models_mcp.models.github_models import GitHubModelsClient


async def direct_api_test():
    """Прямий тест API GitHub Models."""
    print("🚀 ПРЯМИЙ ТЕСТ API GITHUB MODELS")
    print("=" * 50)

    # Перевірка токена
    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        print("❌ GITHUB_TOKEN не встановлено")
        return

    print("✅ GITHUB_TOKEN знайдено")

    try:
        # Створюємо клієнта
        client = GitHubModelsClient(token=github_token)
        print("✅ GitHub Models Client створено")

        # Тестуємо простий запит
        print("\n🔄 Виконуємо тестовий запит...")
        print("📋 Запит: 'Поясни що таке MCP простими словами'")

        response = await client.chat_completion(
            messages=[{
                "role": "user",
                "content": "Поясни що таке Model Context Protocol (MCP) простими словами в 2-3 реченнях"
            }],
            model="gpt-4o-mini"
        )

        print("\n✅ ВІДПОВІДЬ ОТРИМАНО:")
        print("-" * 40)

        try:
            if hasattr(response, 'choices') and response.choices:
                content = response.choices[0].message.content
                print(f"🤖 {content}")
            elif isinstance(response, dict) and 'choices' in response:
                content = response['choices'][0]['message']['content']
                print(f"🤖 {content}")
            else:
                print(f"📋 Raw response: {response}")
        except Exception as e:
            print(f"⚠️ Помилка обробки відповіді: {e}")
            print(f"📋 Raw response: {response}")

        print("\n" + "=" * 50)
        print("🎉 API ТЕСТ УСПІШНИЙ!")
        print("✨ GitHub Models MCP працює!")

    except Exception as e:
        print(f"\n❌ Помилка API: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(direct_api_test())
