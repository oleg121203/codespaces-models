#!/usr/bin/env python3
"""
Простий скрипт для показу доступних моделей
"""
import sys
import os

# Додаємо шлях до модуля
sys.path.insert(0, '/workspaces/codespaces-models/github-models-mcp-server')

try:
    from github_models_mcp.config.settings import get_settings
    
    settings = get_settings()
    
    print(f"🎯 За замовчуванням: {settings.models.default_model}")
    print(f"📊 Всього моделей: {len(settings.models.models)}")
    print("\n🤖 Список моделей:")
    
    for i, (key, value) in enumerate(settings.models.models.items(), 1):
        print(f"  {i:2d}. {key:25} -> {value}")
        
except Exception as e:
    print(f"❌ Помилка: {e}")
    sys.exit(1)
