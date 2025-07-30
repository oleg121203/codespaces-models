#!/usr/bin/env python3
"""
Утиліта для перегляду всіх доступних AI моделей через GitHub Models API
"""

import json
import os
import sys
from typing import Dict, List
import requests


def get_available_models() -> List[Dict]:
    """Отримує список всіх доступних моделей."""
    token = os.getenv('GITHUB_TOKEN')
    if not token:
        print("❌ GITHUB_TOKEN не встановлено")
        sys.exit(1)

    url = "https://models.inference.ai.azure.com/models"
    headers = {"Authorization": f"Bearer {token}"}

    try:
        response = requests.get(url, headers=headers)
        response.raise_for_status()
        return response.json()
    except requests.RequestException as e:
        print(f"❌ Помилка при отриманні моделей: {e}")
        sys.exit(1)


def group_models_by_type(models: List[Dict]) -> Dict[str, List[Dict]]:
    """Групує моделі по типах."""
    grouped = {
        "Text Generation": [],
        "Embedding": [],
        "Other": []
    }

    for model in models:
        name = model.get('name', '').lower()
        if 'embed' in name:
            grouped["Embedding"].append(model)
        elif any(keyword in name for keyword in ['gpt', 'llama', 'phi', 'mistral', 'command', 'jamba']):
            grouped["Text Generation"].append(model)
        else:
            grouped["Other"].append(model)

    return grouped


def group_models_by_publisher(models: List[Dict]) -> Dict[str, List[Dict]]:
    """Групує моделі по видавцях."""
    grouped = {}
    for model in models:
        publisher = model.get('publisher', 'Unknown')
        if publisher not in grouped:
            grouped[publisher] = []
        grouped[publisher].append(model)
    return grouped


def print_models_summary():
    """Виводить зведення по моделях."""
    models = get_available_models()

    print(f"🤖 Загальна кількість доступних моделей: {len(models)}")
    print("=" * 60)

    # Групування по типах
    by_type = group_models_by_type(models)
    print("\n📊 Розподіл по типах:")
    for model_type, type_models in by_type.items():
        if type_models:
            print(f"  {model_type}: {len(type_models)} моделей")

    # Групування по видавцях
    by_publisher = group_models_by_publisher(models)
    print("\n🏢 Розподіл по видавцях:")
    for publisher, pub_models in sorted(by_publisher.items()):
        print(f"  {publisher}: {len(pub_models)} моделей")

    print("\n" + "=" * 60)

    # Детальний список
    print("\n📝 Повний список моделей:")
    for model_type, type_models in by_type.items():
        if type_models:
            print(f"\n{model_type.upper()}:")
            for model in sorted(type_models, key=lambda x: x.get('name', '')):
                name = model.get('name', 'Unknown')
                publisher = model.get('publisher', 'Unknown')
                print(f"  • {name} ({publisher})")


def print_configured_models():
    """Виводить налаштовані в MCP сервері моделі."""
    try:
        sys.path.append(
            '/workspaces/codespaces-models/github-models-mcp-server')
        from github_models_mcp.config.settings import get_settings

        settings = get_settings()
        print(
            f"\n🔧 Налаштовані в MCP сервері: {len(settings.models.models)} моделей")
        print(f"📌 Модель за замовчуванням: {settings.models.default_model}")
        print("\nНалаштовані моделі:")
        for alias, model_name in sorted(settings.models.models.items()):
            print(f"  • {alias} -> {model_name}")

    except Exception as e:
        print(f"❌ Помилка при завантаженні конфігурації MCP: {e}")


if __name__ == "__main__":
    print_models_summary()
    print_configured_models()
