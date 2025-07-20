#!/usr/bin/env python3
"""
GitHub Models MCP CLI Client
Інтерактивний CLI клієнт для тестування MCP сервера локально.
"""

import asyncio
import os
import sys
from pathlib import Path
from typing import List, Tuple, Any

from ..models.github_models import GitHubModelsClient
from ..agents.reasoning_agent import ReasoningAgent


class MCPCLIClient:
    """CLI клієнт для тестування MCP сервера."""

    def __init__(self):
        """Ініціалізація CLI клієнта."""
        self.client = None
        self.agent = None
        self.history: List[Tuple[str, dict[str, Any]]] = []

    async def initialize(self) -> bool:
        """Ініціалізація клієнтів."""
        github_token = os.getenv("GITHUB_TOKEN")
        if not github_token:
            print("❌ GITHUB_TOKEN не знайдено в змінних середовища")
            print("💡 Запустіть: export GITHUB_TOKEN=your_token")
            return False

        try:
            self.client = GitHubModelsClient(github_token)
            self.agent = ReasoningAgent(self.client)
            print("✅ MCP клієнт ініціалізовано")
            return True
        except Exception as e:
            print(f"❌ Помилка ініціалізації: {e}")
            return False

    def print_help(self):
        """Виводить список команд."""
        help_text = """
🧠 GitHub Models MCP CLI Client
============================================================

📋 Доступні команди:

1. analyze <language>     - Аналіз коду (введіть код у наступному рядку)
2. reasoning <question>   - Reasoning conversation
3. generate <requirements> - Генерація коду
4. project <path>         - Аналіз проекту
5. help                   - Ця довідка
6. history                - Історія команд
7. clear                  - Очистити історію
8. exit/quit              - Вихід

📝 Приклади:
> analyze python
> reasoning Як покращити продуктивність цього алгоритму?
> generate REST API для управління користувачами
> project /workspaces/codespaces-models

============================================================
"""
        print(help_text)

    async def handle_analyze(self, language: str = "python"):
        """Обробка команди аналізу коду."""
        print(
            f"📝 Введіть код для аналізу ({language}). Закінчіть вводом 'END':")

        code_lines = []
        while True:
            line = input("> ")
            if line.strip() == "END":
                break
            code_lines.append(line)

        code = "\n".join(code_lines)
        if not code.strip():
            print("❌ Код не введено")
            return

        print("🔍 Аналізую код...")
        try:
            result = await self.agent.analyze_code(code, language, "all")
            print(f"\n📊 Результат аналізу:\n{result}\n")
            self.history.append(
                ("analyze", {"code": code,
                 "language": language, "result": result})
            )
        except Exception as e:
            print(f"❌ Помилка аналізу: {e}")

    async def handle_reasoning(self, question: str):
        """Обробка reasoning conversation."""
        if not question:
            print("❌ Введіть питання")
            return

        print(f"💭 Reasoning: {question}")
        try:
            result = await self.agent.reasoning_conversation(question, "", 3)
            print(f"\n🧠 Результат reasoning:\n{result}\n")
            self.history.append(
                ("reasoning", {"question": question, "result": result}))
        except Exception as e:
            print(f"❌ Помилка reasoning: {e}")

    async def handle_generate(self, requirements: str):
        """Обробка генерації коду."""
        if not requirements:
            print("❌ Введіть вимоги до коду")
            return

        print(f"🏗️ Генерую код: {requirements}")
        try:
            result = await self.agent.generate_code(requirements, "python", True)
            print(f"\n💻 Згенерований код:\n{result}\n")
            self.history.append(
                ("generate", {"requirements": requirements, "result": result})
            )
        except Exception as e:
            print(f"❌ Помилка генерації: {e}")

    async def handle_project(self, path: str):
        """Обробка аналізу проекту."""
        if not path:
            print("❌ Введіть шлях до проекту")
            return

        if not os.path.exists(path):
            print(f"❌ Шлях не існує: {path}")
            return

        print(f"📁 Аналізую проект: {path}")
        try:
            result = await self.agent.analyze_project(path, "medium")
            print(f"\n📋 Аналіз проекту:\n{result}\n")
            self.history.append(("project", {"path": path, "result": result}))
        except Exception as e:
            print(f"❌ Помилка аналізу проекту: {e}")

    def handle_history(self):
        """Показує історію команд."""
        if not self.history:
            print("📝 Історія порожня")
            return

        print("📜 Історія команд:")
        for i, (command, data) in enumerate(self.history, 1):
            if command == "analyze":
                print(
                    f"{i}. Аналіз коду ({data['language']}): {data['code'][:50]}...")
            elif command == "reasoning":
                print(f"{i}. Reasoning: {data['question']}")
            elif command == "generate":
                print(f"{i}. Генерація: {data['requirements']}")
            elif command == "project":
                print(f"{i}. Проект: {data['path']}")

    def handle_clear(self):
        """Очищає історію."""
        self.history.clear()
        print("🗑️ Історію очищено")

    async def run(self):
        """Основний цикл CLI."""
        print("🚀 Запуск GitHub Models MCP CLI Client")

        if not await self.initialize():
            return

        self.print_help()

        while True:
            try:
                user_input = input("\n🤖 mcp> ").strip()

                if not user_input:
                    continue

                if user_input.lower() in ["exit", "quit"]:
                    print("👋 До побачення!")
                    break

                parts = user_input.split(" ", 1)
                command = parts[0].lower()
                args = parts[1] if len(parts) > 1 else ""

                if command == "help":
                    self.print_help()
                elif command == "analyze":
                    await self.handle_analyze(args or "python")
                elif command == "reasoning":
                    await self.handle_reasoning(args)
                elif command == "generate":
                    await self.handle_generate(args)
                elif command == "project":
                    await self.handle_project(args)
                elif command == "history":
                    self.handle_history()
                elif command == "clear":
                    self.handle_clear()
                else:
                    print(f"❌ Невідома команда: {command}")
                    print("💡 Введіть 'help' для списку команд")

            except KeyboardInterrupt:
                print("\n👋 До побачення!")
                break
            except Exception as e:
                print(f"❌ Помилка: {e}")


async def main():
    """Головна функція."""
    client = MCPCLIClient()
    await client.run()


if __name__ == "__main__":
    asyncio.run(main())
