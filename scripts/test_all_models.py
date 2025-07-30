#!/usr/bin/env python3
"""
Тест всіх налаштованих AI моделей в GitHub Models MCP Server
"""

import os
import sys
import asyncio
from typing import Dict, List, Tuple
import json
import time

# Додаємо шлях до модуля
sys.path.append('/workspaces/codespaces-models/github-models-mcp-server')


def test_model_with_openai_client(model_name: str, display_name: str = None) -> Tuple[bool, str, dict]:
    """
    Тестує одну модель через OpenAI сумісний клієнт.

    Returns:
        (success, error_message, response_info)
    """
    try:
        from openai import OpenAI
    except ImportError:
        return False, "OpenAI клієнт не встановлено", {}

    token = os.getenv('GITHUB_TOKEN')
    if not token:
        return False, "GITHUB_TOKEN не встановлено", {}

    client = OpenAI(
        base_url="https://models.inference.ai.azure.com",
        api_key=token,
    )

    display = display_name or model_name

    try:
        # Короткий тест
        start_time = time.time()
        response = client.chat.completions.create(
            model=model_name,
            messages=[
                {"role": "user", "content": "Hi"}
            ],
            max_tokens=10,
            temperature=0.1
        )
        end_time = time.time()

        if response.choices and response.choices[0].message.content:
            response_time = round(end_time - start_time, 2)
            content = response.choices[0].message.content.strip()

            info = {
                "response_time": response_time,
                "content": content[:50] + "..." if len(content) > 50 else content,
                "usage": response.usage.dict() if response.usage else None
            }

            return True, "", info
        else:
            return False, "Порожня відповідь від моделі", {}

    except Exception as e:
        error_msg = str(e)
        # Скорочуємо довгі повідомлення про помилки
        if len(error_msg) > 100:
            error_msg = error_msg[:100] + "..."
        return False, error_msg, {}


def test_all_models():
    """Тестує всі налаштовані моделі."""

    # Отримуємо налаштування
    try:
        from github_models_mcp.config.settings import get_settings
        settings = get_settings()
        models = settings.models.models
    except Exception as e:
        print(f"❌ Помилка завантаження налаштувань: {e}")
        return

    print(f"🧪 Тестування {len(models)} AI моделей")
    print("=" * 80)

    # Групуємо моделі по категоріях
    categories = {
        "OpenAI": [],
        "Meta Llama": [],
        "Microsoft Phi": [],
        "Mistral": [],
        "Cohere": [],
        "AI21 Labs": [],
        "Embeddings": []
    }

    for alias, model_name in models.items():
        if alias.startswith("gpt"):
            categories["OpenAI"].append((alias, model_name))
        elif alias.startswith("llama"):
            categories["Meta Llama"].append((alias, model_name))
        elif alias.startswith("phi"):
            categories["Microsoft Phi"].append((alias, model_name))
        elif alias.startswith("mistral"):
            categories["Mistral"].append((alias, model_name))
        elif alias.startswith("cohere") and "embed" not in alias:
            categories["Cohere"].append((alias, model_name))
        elif alias.startswith("jamba"):
            categories["AI21 Labs"].append((alias, model_name))
        elif "embed" in alias:
            categories["Embeddings"].append((alias, model_name))

    # Результати
    results = {
        "working": [],
        "failed": [],
        "total_tested": 0,
        "total_working": 0
    }

    # Тестуємо по категоріях
    for category, model_list in categories.items():
        if not model_list:
            continue

        print(f"\n🔍 {category} ({len(model_list)} моделей):")
        print("-" * 60)

        for alias, model_name in model_list:
            print(f"🧪 Тестуємо {alias} ({model_name})...", end=" ", flush=True)

            success, error, info = test_model_with_openai_client(
                model_name, alias)
            results["total_tested"] += 1

            if success:
                results["working"].append((alias, model_name, info))
                results["total_working"] += 1

                response_time = info.get("response_time", 0)
                content = info.get("content", "")
                usage = info.get("usage", {})

                print(f"✅ OK ({response_time}s)")
                print(f"   📝 Відповідь: {content}")
                if usage:
                    tokens = usage.get("total_tokens", 0)
                    print(f"   📊 Токени: {tokens}")

            else:
                results["failed"].append((alias, model_name, error))
                print(f"❌ ПОМИЛКА")
                print(f"   🚫 {error}")

            # Невелика пауза між запитами
            time.sleep(0.5)

    # Підсумок
    print("\n" + "=" * 80)
    print("📊 ПІДСУМОК ТЕСТУВАННЯ:")
    print(
        f"📈 Працюючих моделей: {results['total_working']}/{results['total_tested']}")

    success_rate = (results['total_working'] / results['total_tested']
                    ) * 100 if results['total_tested'] > 0 else 0
    print(f"📈 Відсоток успіху: {success_rate:.1f}%")

    if results["working"]:
        print(f"\n✅ ПРАЦЮЮЧІ МОДЕЛІ ({len(results['working'])}):")
        for alias, model_name, info in results["working"]:
            response_time = info.get("response_time", 0)
            print(f"  • {alias} -> {model_name} ({response_time}s)")

    if results["failed"]:
        print(f"\n❌ НЕПРАЦЮЮЧІ МОДЕЛІ ({len(results['failed'])}):")
        for alias, model_name, error in results["failed"]:
            print(f"  • {alias} -> {model_name}")
            print(f"    🚫 {error}")

    # Рекомендації
    print(f"\n🎯 РЕКОМЕНДАЦІЇ:")
    if results["working"]:
        fastest = min(results["working"], key=lambda x: x[2].get(
            "response_time", float('inf')))
        print(
            f"⚡ Найшвидша модель: {fastest[0]} ({fastest[2].get('response_time')}s)")

        # Рекомендуємо надійні моделі
        reliable_models = [
            alias for alias, _, _ in results["working"] if alias.startswith(("gpt", "llama"))]
        if reliable_models:
            print(f"🛡️  Надійні моделі: {', '.join(reliable_models[:3])}")

    return results


def test_specific_models():
    """Тестує специфічні моделі, які нас цікавлять."""

    print("\n🎯 СПЕЦИФІЧНЕ ТЕСТУВАННЯ КЛЮЧОВИХ МОДЕЛЕЙ:")
    print("=" * 80)

    key_models = [
        ("gpt-4o-mini", "Основна модель за замовчуванням"),
        ("gpt-4o", "Найпотужніша OpenAI модель"),
        ("Mistral-large-2407", "Проблемна Mistral модель"),
        ("Meta-Llama-3.1-70B-Instruct", "Велика Llama модель"),
        ("Phi-3.5-mini-instruct", "Нова Microsoft модель")
    ]

    for model_name, description in key_models:
        print(f"\n🔍 {model_name}")
        print(f"📝 {description}")
        print("-" * 40)

        success, error, info = test_model_with_openai_client(model_name)

        if success:
            print("✅ ПРАЦЮЄ")
            content = info.get("content", "")
            response_time = info.get("response_time", 0)
            usage = info.get("usage", {})

            print(f"⏱️  Час відповіді: {response_time}s")
            print(f"📝 Відповідь: {content}")
            if usage:
                print(f"📊 Використано токенів: {usage.get('total_tokens', 0)}")
        else:
            print("❌ НЕ ПРАЦЮЄ")
            print(f"🚫 Помилка: {error}")


if __name__ == "__main__":
    print("🚀 КОМПЛЕКСНЕ ТЕСТУВАННЯ ВСІХ AI МОДЕЛЕЙ")
    print("GitHub Models MCP Server")
    print("=" * 80)

    # Перевіряємо базові вимоги
    token = os.getenv('GITHUB_TOKEN')
    if not token:
        print("❌ GITHUB_TOKEN не встановлено!")
        sys.exit(1)

    try:
        from openai import OpenAI
        print("✅ OpenAI клієнт доступний")
    except ImportError:
        print("❌ OpenAI клієнт не встановлено!")
        sys.exit(1)

    # Основне тестування
    results = test_all_models()

    # Специфічне тестування
    test_specific_models()

    # Фінальний висновок
    if results and results["total_working"] > 0:
        print(
            f"\n🎉 УСПІХ! {results['total_working']} моделей готові до роботи!")
    else:
        print(f"\n😞 Жодна модель не працює. Перевірте налаштування API.")
