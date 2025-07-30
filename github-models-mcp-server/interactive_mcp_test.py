#!/usr/bin/env python3
"""
Інтерактивний тест MCP сервера з прямими запитами
"""

import asyncio
import os

from github_models_mcp.models.github_models import GitHubModelsClient


async def interactive_mcp_test():
    """Інтерактивний тест MCP з прямими запитами."""
    print("🚀 ІНТЕРАКТИВНИЙ ТЕСТ MCP СЕРВЕРА")
    print("=" * 50)

    # Перевірка токена
    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        print("❌ GITHUB_TOKEN не встановлено")
        return

    print("✅ GITHUB_TOKEN знайдено")
    print("✅ Створюємо прямий клієнт...")

    try:
        # Створюємо прямий клієнт
        client = GitHubModelsClient(token=github_token)
        print("✅ GitHub Models Client створено")

        print("\n🎯 ІНТЕРАКТИВНИЙ РЕЖИМ")
        print("Введіть ваші запити (або 'exit' для виходу)")
        print("-" * 40)

        while True:
            try:
                # Отримуємо запит від користувача
                user_input = input("\n💬 Ваш запит: ").strip()

                if user_input.lower() in ['exit', 'quit', 'вихід']:
                    print("👋 До побачення!")
                    break

                if not user_input:
                    print("⚠️ Порожній запит, спробуйте знову")
                    continue

                print(f"\n🔄 Обробляю запит: '{user_input}'")
                print("⏳ Очікування відповіді...")

                # Відправляємо запит через MCP
                response = await client.chat_completion(
                    messages=[{
                        "role": "user",
                        "content": user_input
                    }],
                    model="gpt-4o-mini"
                )

                print("\n✅ ВІДПОВІДЬ:")
                print("-" * 30)

                # Обробляємо відповідь
                try:
                    if hasattr(response, 'choices') and response.choices:
                        content = response.choices[0].message.content
                        print(f"🤖 {content}")
                    else:
                        print(f"📋 Raw response: {response}")
                except Exception:
                    print(f"🤖 {str(response)}")

                print("\n" + "=" * 40)

            except KeyboardInterrupt:
                print("\n\n⚠️ Перервано користувачем")
                break
            except EOFError:
                print("\n\n👋 До побачення!")
                break
            except Exception as e:
                print(f"\n❌ Помилка запиту: {e}")
                continue

    except Exception as e:
        print(f"\n❌ Помилка ініціалізації: {e}")
        import traceback
        traceback.print_exc()


async def gui_specific_test():
    """Специфічний тест для GUI компонентів."""
    print("\n🎨 ТЕСТ GUI КОМПОНЕНТІВ")
    print("=" * 40)

    github_token = os.getenv("GITHUB_TOKEN")
    if not github_token:
        return

    client = GitHubModelsClient(token=github_token)

    # Список специфічних GUI запитів
    gui_requests = [
        "Як виправити помилки імпорту в Python GUI модулях?",
        "Поясни архітектуру веб-GUI для MCP сервера",
        "Які залежності потрібні для Flask веб-інтерфейсу?",
        "Як створити chat interface компонент?",
        "Опиши file explorer для браузера файлів"
    ]

    print("🔄 Виконую GUI-специфічні запити:")

    for i, request in enumerate(gui_requests, 1):
        print(f"\n📝 Запит {i}: {request}")

        try:
            response = await client.chat_completion(
                messages=[{"role": "user", "content": request}],
                model="gpt-4o-mini"
            )

            try:
                if hasattr(response, 'choices') and response.choices:
                    content = response.choices[0].message.content
                    # Перші 200 символів
                    print(f"✅ Відповідь: {content[:200]}...")
                else:
                    print("⚠️ Некоректна відповідь")
            except Exception:
                print(f"✅ Відповідь отримано: {str(response)[:200]}...")

        except Exception as e:
            print(f"❌ Помилка: {e}")

        # Пауза між запитами
        await asyncio.sleep(1)


async def main():
    """Головна функція."""
    print("🎯 ВИБІР РЕЖИМУ ТЕСТУВАННЯ:")
    print("1. Інтерактивний режим (введення запитів)")
    print("2. Автоматичний тест GUI компонентів")
    print("3. Обидва режими")

    choice = input("\nВаш вибір (1/2/3): ").strip()

    if choice == "1":
        await interactive_mcp_test()
    elif choice == "2":
        await gui_specific_test()
    elif choice == "3":
        await gui_specific_test()
        await interactive_mcp_test()
    else:
        print("❌ Некоректний вибір")

if __name__ == "__main__":
    asyncio.run(main())
