#!/usr/bin/env python3
"""
Комплексний тест системи налаштувань GitHub Models MCP Server
"""

import os
import sys
from pathlib import Path

# Додаємо шлях до модуля
sys.path.append('/workspaces/codespaces-models/github-models-mcp-server')


def test_settings_import():
    """Тестує імпорт модуля налаштувань."""
    try:
        from github_models_mcp.config.settings import (
            Settings, ModelSettings, ServerSettings,
            ReasoningSettings, AnalysisSettings, get_settings
        )
        print("✅ Успішний імпорт всіх класів налаштувань")
        return True
    except ImportError as e:
        print(f"❌ Помилка імпорту: {e}")
        return False
    except Exception as e:
        print(f"❌ Неочікувана помилка при імпорті: {e}")
        return False


def test_settings_creation():
    """Тестує створення об'єкту налаштувань."""
    try:
        from github_models_mcp.config.settings import Settings

        settings = Settings()
        print("✅ Успішне створення об'єкту Settings")

        # Перевіряємо основні властивості
        print(f"📊 GitHub токен присутній: {bool(settings.github_token)}")
        print(f"📊 Сервер: {settings.server.name} v{settings.server.version}")
        print(f"📊 Хост: {settings.server.host}:{settings.server.port}")
        print(f"📊 Модель за замовчуванням: {settings.models.default_model}")
        print(f"📊 Кількість моделей: {len(settings.models.models)}")
        print(f"📊 Рівень логування: {settings.log_level}")

        return True
    except Exception as e:
        print(f"❌ Помилка створення Settings: {e}")
        return False


def test_model_settings():
    """Тестує налаштування моделей."""
    try:
        from github_models_mcp.config.settings import get_settings

        settings = get_settings()
        models = settings.models.models

        print(f"\n🤖 Аналіз моделей ({len(models)} загалом):")

        # Групуємо по типах
        categories = {
            "OpenAI": [],
            "Meta Llama": [],
            "Microsoft Phi": [],
            "Mistral": [],
            "Cohere": [],
            "AI21": [],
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
                categories["AI21"].append((alias, model_name))
            elif "embed" in alias:
                categories["Embeddings"].append((alias, model_name))

        for category, model_list in categories.items():
            if model_list:
                print(f"\n  {category} ({len(model_list)}):")
                for alias, model_name in model_list:
                    print(f"    • {alias} -> {model_name}")

        # Перевіряємо модель за замовчуванням
        default = settings.models.default_model
        if default in models:
            print(f"\n✅ Модель за замовчуванням '{default}' знайдена в списку")
        else:
            print(
                f"\n❌ Модель за замовчуванням '{default}' НЕ знайдена в списку!")
            return False

        return True
    except Exception as e:
        print(f"❌ Помилка тестування моделей: {e}")
        return False


def test_reasoning_and_analysis():
    """Тестує налаштування reasoning та аналізу."""
    try:
        from github_models_mcp.config.settings import get_settings

        settings = get_settings()

        print(f"\n🧠 Reasoning налаштування:")
        print(f"  Кроків за замовчуванням: {settings.reasoning.default_steps}")
        print(f"  Максимум кроків: {settings.reasoning.max_steps}")
        print(f"  Температура: {settings.reasoning.temperature}")

        print(f"\n🔍 Analysis налаштування:")
        print(
            f"  Підтримувані мови ({len(settings.analysis.supported_languages)}):")
        for lang in settings.analysis.supported_languages:
            print(f"    • {lang}")
        print(f"  Типи аналізу ({len(settings.analysis.analysis_types)}):")
        for analysis_type in settings.analysis.analysis_types:
            print(f"    • {analysis_type}")
        print(
            f"  Максимальний розмір файлу: {settings.analysis.max_file_size / (1024*1024)} MB")

        return True
    except Exception as e:
        print(f"❌ Помилка тестування reasoning/analysis: {e}")
        return False


def test_config_serialization():
    """Тестує серіалізацію конфігурації."""
    try:
        from github_models_mcp.config.settings import get_settings

        settings = get_settings()

        # Тестуємо конвертацію в словник
        config_dict = settings.dict()
        print(f"\n💾 Серіалізація в dict: ✅ ({len(config_dict)} ключів)")

        # Тестуємо збереження в файл (тимчасово)
        temp_path = Path("/tmp/test_mcp_config.json")
        settings.save_config(temp_path)

        if temp_path.exists():
            print(f"💾 Збереження в файл: ✅ ({temp_path.stat().st_size} bytes)")

            # Тестуємо завантаження
            from github_models_mcp.config.settings import Settings
            loaded_settings = Settings.load_config(temp_path)

            if loaded_settings.models.default_model == settings.models.default_model:
                print("💾 Завантаження з файлу: ✅")
            else:
                print("💾 Завантаження з файлу: ❌ (дані не співпадають)")
                return False

            # Видаляємо тимчасовий файл
            temp_path.unlink()
        else:
            print("💾 Збереження в файл: ❌")
            return False

        return True
    except Exception as e:
        print(f"❌ Помилка серіалізації: {e}")
        return False


def test_environment_integration():
    """Тестує інтеграцію зі змінними середовища."""
    try:
        from github_models_mcp.config.settings import Settings

        # Перевіряємо токен з середовища
        github_token = os.getenv("GITHUB_TOKEN")
        settings = Settings()

        print(f"\n🌍 Інтеграція з середовищем:")
        print(f"  GITHUB_TOKEN в env: {'✅' if github_token else '❌'}")
        print(
            f"  GITHUB_TOKEN в settings: {'✅' if settings.github_token else '❌'}")

        if github_token and settings.github_token:
            print(
                f"  Токени співпадають: {'✅' if github_token == settings.github_token else '❌'}")

        return True
    except Exception as e:
        print(f"❌ Помилка інтеграції з середовищем: {e}")
        return False


def main():
    """Головна функція тестування."""
    print("🧪 Комплексний тест системи налаштувань MCP Server")
    print("=" * 60)

    tests = [
        ("Імпорт модулів", test_settings_import),
        ("Створення Settings", test_settings_creation),
        ("Налаштування моделей", test_model_settings),
        ("Reasoning & Analysis", test_reasoning_and_analysis),
        ("Серіалізація", test_config_serialization),
        ("Інтеграція з середовищем", test_environment_integration),
    ]

    results = []

    for test_name, test_func in tests:
        print(f"\n🔄 {test_name}...")
        try:
            result = test_func()
            results.append((test_name, result))
        except Exception as e:
            print(f"❌ Критична помилка в {test_name}: {e}")
            results.append((test_name, False))

    print("\n" + "=" * 60)
    print("📊 РЕЗУЛЬТАТИ ТЕСТУВАННЯ:")

    passed = 0
    for test_name, result in results:
        status = "✅ ПРОЙДЕНО" if result else "❌ ПОМИЛКА"
        print(f"  {test_name}: {status}")
        if result:
            passed += 1

    print(f"\n🎯 Загальний результат: {passed}/{len(results)} тестів пройдено")

    if passed == len(results):
        print("🎉 ВСІ ТЕСТИ ПРОЙДЕНО! Система налаштувань працює коректно.")
    else:
        print("⚠️  Є проблеми в системі налаштувань.")

    return passed == len(results)


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
