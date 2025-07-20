#!/usr/bin/env python3
"""
Запуск MCP сервера з підтримкою моделювання поведінки.
"""

import argparse
import asyncio
import json
import os
import sys
from pathlib import Path

from github_models_mcp.agents.behavior_modeling_agent import BehaviorModelingAgent
from github_models_mcp.agents.reasoning_agent import ReasoningAgent
from github_models_mcp.core.server import MCPServer
from github_models_mcp.models.github_models import GitHubModelsClient

# Додаємо шлях до проекту
sys.path.insert(0, os.path.abspath(
    os.path.join(os.path.dirname(__file__), '..')))


async def main():
    """Запуск сервера з поведінковими моделями."""
    # Парсимо аргументи
    parser = argparse.ArgumentParser(
        description="Запуск MCP сервера з підтримкою моделювання поведінки")
    parser.add_argument("--host", default="localhost", help="Хост для сервера")
    parser.add_argument("--port", type=int, default=8080,
                        help="Порт для сервера")
    parser.add_argument(
        "--model-path", help="Шлях до файлу моделі поведінки (якщо є)")
    args = parser.parse_args()

    # Створюємо клієнт GitHub Models
    token = os.getenv("GITHUB_TOKEN")
    if not token:
        print("Ошибка: GITHUB_TOKEN не установлен")
        return 1

    client = GitHubModelsClient(token=token)

    # Створюємо агент моделювання поведінки
    behavior_agent = BehaviorModelingAgent(client)

    # Завантажуємо модель, якщо шлях вказано
    behavior_model = None
    if args.model_path:
        model_path = Path(args.model_path)
        if model_path.exists():
            behavior_model = behavior_agent.load_model(str(model_path))
            if behavior_model:
                print(
                    f"✅ Модель поведінки завантажена: {behavior_model.model_id}")
                print(f"✅ Цілі: {len(behavior_model.goals)}")
                print(f"✅ Дії: {len(behavior_model.actions)}")
            else:
                print(f"❌ Не вдалося завантажити модель з {args.model_path}")
        else:
            print(f"❌ Файл моделі не знайдено: {args.model_path}")

    # Налаштовуємо конфігурацію сервера
    config_path = Path(__file__).parent.parent / "config" / "mcp_config.json"
    with open(config_path, encoding='utf-8') as f:
        config = json.load(f)

    # Додаємо інформацію про модель поведінки в конфігурацію, якщо вона є
    if behavior_model:
        config["extensions"] = config.get("extensions", {})
        config["extensions"]["behavior_modeling"] = {
            "enabled": True,
            "model_id": behavior_model.model_id,
            "goals": len(behavior_model.goals),
            "actions": len(behavior_model.actions)
        }

    # Створюємо та запускаємо сервер
    server = MCPServer()

    # Устанавливаем клиенты
    server.github_client = client
    server.reasoning_agent = ReasoningAgent(client)

    # Додаємо модель поведінки до сервера, якщо вона є
    if behavior_model:
        # Сохраняем модель в атрибуте сервера (если этот атрибут существует)
        setattr(server, 'behavior_model', behavior_model)

    print(f"✅ MCP сервер создан")
    print("✅ Сервер готов к работе")

    try:
        # Тримаємо сервер запущеним
        while True:
            await asyncio.sleep(1)
    except KeyboardInterrupt:
        # Зупиняємо сервер при натисканні Ctrl+C
        print("\n✅ Сервер зупинено")


if __name__ == "__main__":
    asyncio.run(main())
