#!/usr/bin/env python3

import json
import os

def setup_default_models():
    """Настройка моделей по умолчанию для MCP Enhanced"""
    
    # Модели GitHub, которые доступны бесплатно
    default_models = {
        "gpt-4o": {
            "name": "GPT-4o (GitHub)",
            "provider": "github",
            "model": "gpt-4o",
            "apiKey": "${env:GITHUB_TOKEN}",
            "maxTokens": 4096,
            "temperature": 0.7,
            "enabled": True,
            "capabilities": ["completion", "chat"],
            "pricing": {
                "input": 0.0,
                "output": 0.0
            }
        },
        "gpt-4o-mini": {
            "name": "GPT-4o Mini (GitHub)",
            "provider": "github", 
            "model": "gpt-4o-mini",
            "apiKey": "${env:GITHUB_TOKEN}",
            "maxTokens": 4096,
            "temperature": 0.7,
            "enabled": True,
            "capabilities": ["completion", "chat"],
            "pricing": {
                "input": 0.0,
                "output": 0.0
            }
        },
        "meta-llama-3.1-405b-instruct": {
            "name": "Llama 3.1 405B (GitHub)",
            "provider": "github",
            "model": "meta-llama-3.1-405b-instruct", 
            "apiKey": "${env:GITHUB_TOKEN}",
            "maxTokens": 4096,
            "temperature": 0.7,
            "enabled": True,
            "capabilities": ["completion", "chat"],
            "pricing": {
                "input": 0.0,
                "output": 0.0
            }
        },
        "o1-preview": {
            "name": "o1-preview (GitHub)",
            "provider": "github",
            "model": "o1-preview",
            "apiKey": "${env:GITHUB_TOKEN}",
            "maxTokens": 32768,
            "temperature": 1.0,
            "enabled": True,
            "capabilities": ["completion", "chat"],
            "pricing": {
                "input": 0.0,
                "output": 0.0
            }
        },
        "o1-mini": {
            "name": "o1-mini (GitHub)",
            "provider": "github",
            "model": "o1-mini",
            "apiKey": "${env:GITHUB_TOKEN}",
            "maxTokens": 65536,
            "temperature": 1.0,
            "enabled": True,
            "capabilities": ["completion", "chat"],
            "pricing": {
                "input": 0.0,
                "output": 0.0
            }
        }
    }
    
    config_content = {
        "copilot-mcp": {
            "aiModels": default_models,
            "activeModel": "gpt-4o",
            "mcpServers": {},
            "agents": {}
        }
    }
    
    print("📋 Настройка моделей по умолчанию:")
    for model_id, model in default_models.items():
        print(f"  ✅ {model['name']} ({model_id})")
    
    print(f"\n🎯 Активная модель по умолчанию: {config_content['copilot-mcp']['activeModel']}")
    
    # Сохраняем в JSON для импорта в VS Code
    with open('/workspaces/codespaces-models/default_models_config.json', 'w') as f:
        json.dump(config_content, f, indent=2)
    
    print("\n✅ Конфигурация сохранена в default_models_config.json")
    print("💡 Для применения настроек выполните команду 'copilot-mcp.selectModel' в VS Code")

if __name__ == "__main__":
    setup_default_models()
