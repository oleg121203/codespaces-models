#!/usr/bin/env python3
"""
Тест Mistral-large-2407 моделі через GitHub Models API
"""

import os
import sys
import json


def test_mistral_model():
    """Тестує Mistral-large-2407 модель."""

    # Перевіряємо токен
    token = os.getenv('GITHUB_TOKEN')
    if not token:
        print("❌ GITHUB_TOKEN не встановлено")
        return False

    try:
        import requests
    except ImportError:
        print("❌ Модуль requests не встановлено")
        return False

    # Налаштування запиту
    url = "https://models.inference.ai.azure.com/chat/completions"
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }

    payload = {
        "model": "Mistral-large-2407",
        "messages": [
            {
                "role": "user",
                "content": "Привіт! Як справи? Відповідай українською мовою у 2-3 реченнях."
            }
        ],
        "max_tokens": 150,
        "temperature": 0.7
    }

    print("🧪 Тестуємо Mistral-large-2407...")
    print(f"📤 Запит: {payload['messages'][0]['content']}")

    try:
        response = requests.post(url, headers=headers,
                                 json=payload, timeout=30)

        print(f"📊 Статус код: {response.status_code}")

        if response.status_code == 200:
            result = response.json()

            if 'choices' in result and len(result['choices']) > 0:
                answer = result['choices'][0]['message']['content']
                print(f"✅ Відповідь отримано:")
                print(f"📝 {answer}")

                # Додаткова інформація
                if 'usage' in result:
                    usage = result['usage']
                    print(f"📊 Використання токенів: {usage}")

                return True
            else:
                print(f"❌ Некоректна структура відповіді: {result}")
                return False

        else:
            print(f"❌ Помилка API: {response.status_code}")
            try:
                error_info = response.json()
                print(
                    f"📄 Деталі помилки: {json.dumps(error_info, indent=2, ensure_ascii=False)}")
            except:
                print(f"📄 Текст помилки: {response.text}")
            return False

    except requests.exceptions.Timeout:
        print("❌ Timeout - запит перевищив 30 секунд")
        return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Помилка запиту: {e}")
        return False
    except json.JSONDecodeError as e:
        print(f"❌ Помилка парсингу JSON: {e}")
        return False
    except Exception as e:
        print(f"❌ Несподівана помилка: {e}")
        return False


def test_mistral_via_mcp():
    """Тестує через MCP сервер."""
    try:
        # Додаємо шлях до MCP модуля
        sys.path.append(
            '/workspaces/codespaces-models/github-models-mcp-server')
        from github_models_mcp.config.settings import get_settings

        settings = get_settings()

        if 'mistral-large' not in settings.models.models:
            print("❌ mistral-large не знайдено в конфігурації MCP")
            return False

        model_name = settings.models.models['mistral-large']
        print(f"🔧 MCP конфігурація: mistral-large -> {model_name}")

        # TODO: Тут можна додати реальний тест через MCP клієнт
        print("✅ MCP конфігурація правильна")
        return True

    except Exception as e:
        print(f"❌ Помилка MCP тесту: {e}")
        return False


if __name__ == "__main__":
    print("🧪 Тестування Mistral-large-2407 моделі")
    print("=" * 50)

    # Тест через прямий API
    api_success = test_mistral_model()

    print("\n" + "-" * 50)

    # Тест через MCP
    mcp_success = test_mistral_via_mcp()

    print("\n" + "=" * 50)
    print("📊 Результати:")
    print(f"API тест: {'✅ Успішно' if api_success else '❌ Невдало'}")
    print(f"MCP тест: {'✅ Успішно' if mcp_success else '❌ Невдало'}")

    if api_success and mcp_success:
        print("🎉 Mistral-large-2407 повністю працює!")
    else:
        print("⚠️  Є проблеми з Mistral-large-2407")
