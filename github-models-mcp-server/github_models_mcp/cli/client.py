#!/usr/bin/env python3
"""
GitHub Models MCP CLI Client
Інтерактивний CLI клієнт для тестування MCP сервера локально.
"""

import asyncio
import os
import sys
from pathlib import Path
from typing import List, Tuple, Any, Optional

from ..models.github_models import GitHubModelsClient
from ..agents.reasoning_agent import ReasoningAgent


class MCPCLIClient:
    """CLI клієнт для тестування MCP сервера."""

    def __init__(self):
        """Ініціалізація CLI клієнта."""
        self.client: Optional[GitHubModelsClient] = None
        self.agent: Optional[ReasoningAgent] = None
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
5. ultra_deep <path> <prompt> - Ультра-глибокий аналіз проекту
6. multimodal <path> <goal> - Повний мультимодальний аналіз + модель поведінки + генерація
7. help                   - Ця довідка
8. history                - Історія команд
9. clear                  - Очистити історію
10. exit/quit             - Вихід

📝 Приклади:
> analyze python
> reasoning Як покращити продуктивність цього алгоритму?
> generate REST API для управління користувачами
> project /workspaces/codespaces-models
> ultra_deep /path/to/project "знайти проблеми безпеки та рефакторинг"
> multimodal /path/to/project "створити REST API для користувачів"

============================================================
"""
        print(help_text)

    async def handle_analyze(self, language: str = "python"):
        """Обробка команди аналізу коду."""
        if not self.agent:
            print("❌ Агент не ініціалізовано")
            return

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
        if not self.agent:
            print("❌ Агент не ініціалізовано")
            return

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
        if not self.agent:
            print("❌ Агент не ініціалізовано")
            return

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
        if not self.agent:
            print("❌ Агент не ініціалізовано")
            return

        if not path:
            print("❌ Введіть шлях до проекту")
            return

        if not os.path.exists(path):
            print(f"❌ Шлях не існує: {path}")
            return

        print(f"📁 Аналізую проект: {path}")
        try:
            result = await self.agent.analyze_project(path, 2)
            print(f"\n📋 Аналіз проекту:\n{result}\n")
            self.history.append(("project", {"path": path, "result": result}))
        except Exception as e:
            print(f"❌ Помилка аналізу проекту: {e}")

    async def handle_ultra_deep(self, path: str, prompt: str):
        """Обробка ультра-глибокого аналізу проекту."""
        if not self.agent:
            print("❌ Агент не ініціалізовано")
            return

        if not path:
            print("❌ Введіть шлях до проекту")
            return

        if not prompt:
            print("❌ Введіть prompt для аналізу")
            return

        if not os.path.exists(path):
            print(f"❌ Шлях не існує: {path}")
            return

        print(f"🚀 Запускаю ультра-глибокий аналіз проекту: {path}")
        print(f"📋 Завдання: {prompt}")

        try:
            result = await self.agent.ultra_deep_analyze(path, prompt)

            if result.get("status") == "success":
                data = result.get("data", {})
                print(f"\n🎉 Ультра-глибокий аналіз завершено!")
                print(f"📊 Task ID: {data.get('task_id', 'N/A')}")
                print(
                    f"💾 Аналізовано файлів: {data.get('total_files_analyzed', 0)}")
                print(
                    f"\n📋 Фінальний аналіз:\n{data.get('final_analysis', '')}")

                self.history.append(("ultra_deep", {
                    "path": path,
                    "prompt": prompt,
                    "result": data
                }))
            else:
                print(f"❌ {result.get('message', 'Невідома помилка')}")

        except Exception as e:
            print(f"❌ Помилка ультра-глибокого аналізу: {e}")

    async def handle_multimodal(self, path: str, goal: str):
        """Обробка повного мультимодального аналізу."""
        if not self.agent:
            print("❌ Агент не ініціалізовано")
            return

        if not path:
            print("❌ Введіть шлях до проекту")
            return

        if not goal:
            print("❌ Введіть ціль для досягнення")
            return

        if not os.path.exists(path):
            print(f"❌ Шлях не існує: {path}")
            return

        print(f"🌟 Запускаю повний мультимодальний аналіз проекту: {path}")
        print(f"🎯 Ціль: {goal}")
        print("📋 Етапи: Аналіз → Модель поведінки → Генерація коду → Оптимізація")

        try:
            # Крок 1: Ультра-глибокий аналіз
            print("\n🔍 Крок 1: Ультра-глибокий аналіз...")
            analysis_result = await self.agent.ultra_deep_analyze(path, f"аналіз для досягнення цілі: {goal}")

            if analysis_result.get("status") != "success":
                print(f"❌ Аналіз не вдався: {analysis_result.get('message')}")
                return

            data = analysis_result.get("data", {})
            behavior_model = data.get("behavior_model")

            if behavior_model:
                print(f"\n✅ Мультимодальний аналіз завершено!")
                print(f"📊 Task ID: {data.get('task_id', 'N/A')}")
                print(
                    f"💾 Аналізовано файлів: {data.get('total_files_analyzed', 0)}")
                print(
                    f"🧠 Модель поведінки створено з {len(behavior_model.get('goals', []))} цілями")
                print(
                    f"🔧 Запропоновано {len(behavior_model.get('actions', []))} дій")

                print(
                    f"\n📋 Фінальний аналіз:\n{data.get('final_analysis', '')}")

                # Показуємо цілі та дії з моделі поведінки
                if behavior_model.get('goals'):
                    print(f"\n🎯 Основні цілі:")
                    for i, goal in enumerate(behavior_model['goals'][:3], 1):
                        if isinstance(goal, dict):
                            goal_desc = goal.get(
                                'description', 'Ціль не описана')
                        else:
                            goal_desc = str(goal)
                        print(f"  {i}. {goal_desc}")

                if behavior_model.get('actions'):
                    print(f"\n🔧 Рекомендовані дії:")
                    for i, action in enumerate(behavior_model['actions'][:3], 1):
                        if isinstance(action, dict):
                            action_name = action.get('name', 'Дія не названа')
                        else:
                            action_name = str(action)
                        print(f"  {i}. {action_name}")

                self.history.append(("multimodal", {
                    "path": path,
                    "goal": goal,
                    "result": data
                }))
            else:
                print("⚠️ Модель поведінки не була створена")

        except Exception as e:
            print(f"❌ Помилка мультимодального аналізу: {e}")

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
            elif command == "ultra_deep":
                print(
                    f"{i}. Ultra Deep: {data['path']} - {data['prompt'][:30]}...")
            elif command == "multimodal":
                print(
                    f"{i}. Multimodal: {data['path']} - {data['goal'][:30]}...")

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
                elif command == "ultra_deep":
                    # Розбираємо аргументи: шлях та prompt
                    if args:
                        parts = args.split(" ", 1)
                        if len(parts) >= 2:
                            path = parts[0]
                            prompt = parts[1]
                            await self.handle_ultra_deep(path, prompt)
                        else:
                            print("❌ Формат: ultra_deep <path> <prompt>")
                            print(
                                "💡 Приклад: ultra_deep /path/to/project 'знайти проблеми безпеки'")
                    else:
                        print("❌ Формат: ultra_deep <path> <prompt>")
                elif command == "multimodal":
                    # Розбираємо аргументи: шлях та ціль
                    if args:
                        parts = args.split(" ", 1)
                        if len(parts) >= 2:
                            path = parts[0]
                            goal = parts[1]
                            await self.handle_multimodal(path, goal)
                        else:
                            print("❌ Формат: multimodal <path> <goal>")
                            print(
                                "💡 Приклад: multimodal /path/to/project 'створити REST API'")
                    else:
                        print("❌ Формат: multimodal <path> <goal>")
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
