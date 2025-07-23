#!/usr/bin/env python3
"""
Тест для проверки доступности моделей O1 в конфигурации
"""

from github_models_mcp.config.settings import get_settings
import sys
import os

# Добавляем путь к модулю
sys.path.insert(0, os.path.join(os.path.dirname(
    __file__), 'github-models-mcp-server'))


def test_o1_models():
    """Проверяет наличие моделей O1 в конфигурации"""
    print("🔍 Проверка конфигурации моделей...")

    settings = get_settings()
    models = settings.models.models

    print(f"\n📋 Доступные модели ({len(models)}):")
    for model_name, model_path in models.items():
        print(f"  • {model_name}: {model_path}")

    # Проверяем наличие O1 моделей
    o1_models = [name for name in models.keys() if 'o1' in name]

    if o1_models:
        print(f"\n✅ Найдены модели O1: {', '.join(o1_models)}")
        return True
    else:
        print("\n❌ Модели O1 не найдены!")
        return False


def test_gui_config():
    """Проверяет конфигурацию GUI"""
    try:
        from github_models_mcp.gui.core.config import get_config

        print("\n🎨 Проверка GUI конфигурации...")
        config_class = get_config()
        config = config_class()

        available_models = config.AVAILABLE_MODELS
        print(f"\n📋 GUI модели ({len(available_models)}):")
        for model_id, model_info in available_models.items():
            print(f"  • {model_id}: {model_info.get('name', 'Unknown')}")

        # Проверяем O1 модели в GUI
        o1_models_gui = [
            name for name in available_models.keys() if 'o1' in name]

        if o1_models_gui:
            print(f"\n✅ GUI O1 модели: {', '.join(o1_models_gui)}")
            return True
        else:
            print("\n❌ O1 модели не найдены в GUI конфигурации!")
            return False

    except ImportError as e:
        print(f"\n⚠️ Не удалось загрузить GUI конфигурацию: {e}")
        return False


if __name__ == "__main__":
    print("🚀 Тест доступности моделей O1\n")

    # Тестируем основную конфигурацию
    main_config_ok = test_o1_models()

    # Тестируем GUI конфигурацию
    gui_config_ok = test_gui_config()

    print("\n" + "="*50)
    if main_config_ok and gui_config_ok:
        print("✅ Все тесты пройдены! Модели O1 доступны.")
        sys.exit(0)
    else:
        print("❌ Некоторые тесты не прошли.")
        sys.exit(1)
