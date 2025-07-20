#!/usr/bin/env python3
"""
GitHub Models MCP CLI Client
Інтегрований CLI клієнт для всіх систем: ultra deep analysis, behavior modeling, multimodal AI.
"""

import asyncio
import json
import os
import subprocess
from pathlib import Path
from typing import Any

from ..agents.behavior_modeling_agent import BehaviorModelingAgent
from ..agents.reasoning_agent import ReasoningAgent
from ..agents.ultra_deep_analyzer import UltraDeepAnalyzer
from ..models.github_models import GitHubModelsClient


class MCPCLIClient:
    """Інтегрований CLI клієнт для всіх систем MCP сервера."""

    def __init__(self):
        """Ініціалізація CLI клієнта."""
        self.client: GitHubModelsClient | None = None
        self.agent: ReasoningAgent | None = None
        self.ultra_analyzer: UltraDeepAnalyzer | None = None
        self.behavior_agent: BehaviorModelingAgent | None = None
        self.history: list[tuple[str, dict[str, Any]]] = []
        self.current_behavior_model = None
        self.current_analysis_state = None

    async def initialize(self) -> bool:
        """Ініціалізація всіх клієнтів та агентів."""
        github_token = os.getenv("GITHUB_TOKEN")
        if not github_token:
            print("❌ GITHUB_TOKEN не знайдено в змінних середовища")
            print("💡 Запустіть: export GITHUB_TOKEN=your_token")
            return False

        try:
            # Ініціалізуємо клієнт GitHub Models
            self.client = GitHubModelsClient(token=github_token)

            # Ініціалізуємо всі агенти
            self.agent = ReasoningAgent(github_client=self.client)
            self.ultra_analyzer = UltraDeepAnalyzer(reasoning_agent=self.agent)
            self.behavior_agent = BehaviorModelingAgent(
                github_client=self.client)

            print("✅ Всі агенти MCP клієнта ініціалізовано:")
            print("  🧠 Reasoning Agent - багатоетапне мислення")
            print("  🔍 Ultra Deep Analyzer - глибокий аналіз проектів")
            print("  🎯 Behavior Modeling Agent - моделювання поведінки")
            print("  🎨 Multimodal AI - мультимодальний аналіз")
            return True
        except Exception as e:
            print(f"❌ Помилка ініціалізації: {e}")
            return False

    def print_help(self):
        """Виводить список команд."""
        help_text = """
🧠 GitHub Models MCP Інтегрований CLI Client
============================================================

📋 Загальні команди:
  help                    - Показати цю довідку
  history                 - Показати історію команд
  clear                   - Очистити історію
  status                  - Показати статус всіх агентів
  exit/quit               - Вихід з CLI

🧠 Reasoning команди:
  reasoning <запит>       - Запустити reasoning діалог
  reason <запит>          - Коротка форма reasoning

🔍 Ultra Deep Analysis команди:
  analyze-project <шлях>  - Глибокий аналіз проекту
  analyze-status          - Статус поточного аналізу
  analyze-resume          - Продовжити аналіз
  analyze-results         - Показати результати аналізу

🎯 Behavior Modeling команди:
  behavior-load <файл>    - Завантажити модель поведінки
  behavior-analyze        - Аналізувати поточну модель
  behavior-apply <файл>   - Застосувати модель до файлу
  behavior-generate <тип> - Згенерувати код на основі моделі

🎨 Multimodal команди:
  multimodal <тип> <запит> - Мультимодальний аналіз
  image-analyze <файл>     - Аналіз зображення

🔄 Інтеграційні команди:
  create-diff <файл>      - Створити diff на основі аналізу
  apply-changes <diff>    - Застосувати зміни з diff
  integrate-all           - Інтегрувати всі результати

============================================================
"""
        print(help_text)

    async def handle_command(self, command: str) -> bool:
        """Обробляє команду користувача."""
        if not command.strip():
            return True

        parts = command.strip().split()
        cmd = parts[0].lower()
        args = parts[1:] if len(parts) > 1 else []

        # Загальні команди
        if cmd in ["help", "h"]:
            self.print_help()
        elif cmd == "history":
            await self.show_history()
        elif cmd == "clear":
            self.history.clear()
            print("✅ Історія очищена")
        elif cmd == "status":
            await self.show_status()
        elif cmd in ["exit", "quit", "q"]:
            return False

        # Reasoning команди
        elif cmd in ["reasoning", "reason"]:
            if not args:
                print("❌ Введіть запит для reasoning")
                return True
            query = " ".join(args)
            await self.handle_reasoning(query)

        # Ultra Deep Analysis команди
        elif cmd == "analyze-project":
            if not args:
                print("❌ Введіть шлях до проекту")
                return True
            project_path = " ".join(args)
            await self.handle_ultra_analysis(project_path)
        elif cmd == "analyze-status":
            print("📊 Статус аналізу:")
            await self.show_status()
        elif cmd == "analyze-resume":
            print("🔄 Функція продовження аналізу ще не реалізована")
        elif cmd == "analyze-results":
            print("📋 Результати аналізу:")
            await self.show_status()

        # Behavior Modeling команди
        elif cmd == "behavior-load":
            if not args:
                print("❌ Введіть шлях до файлу моделі")
                return True
            model_path = " ".join(args)
            await self.load_behavior_model(model_path)
        elif cmd == "behavior-analyze":
            await self.analyze_behavior_model()
        elif cmd == "behavior-apply":
            if not args:
                print("❌ Введіть шлях до файлу")
                return True
            file_path = " ".join(args)
            await self.apply_behavior_model(file_path)
        elif cmd == "behavior-generate":
            if not args:
                print("❌ Введіть тип генерації (component, function, class, module)")
                return True
            gen_type = args[0]
            await self.generate_from_behavior(gen_type)

        # Multimodal команди
        elif cmd == "multimodal":
            if len(args) < 2:
                print("❌ Введіть тип та запит")
                return True
            task_type = args[0]
            query = " ".join(args[1:])
            await self.handle_multimodal(task_type, query)
        elif cmd == "image-analyze":
            if not args:
                print("❌ Введіть шлях до зображення")
                return True
            image_path = " ".join(args)
            await self.analyze_image(image_path)

        # Інтеграційні команди
        elif cmd == "create-diff":
            if not args:
                print("❌ Введіть шлях до файлу")
                return True
            file_path = " ".join(args)
            await self.create_diff(file_path)
        elif cmd == "apply-changes":
            if not args:
                print("❌ Введіть шлях до diff файлу")
                return True
            diff_path = " ".join(args)
            await self.apply_changes(diff_path)
        elif cmd == "integrate-all":
            await self.integrate_all_results()

        else:
            print(f"❌ Невідома команда: {cmd}")
            print("💡 Введіть 'help' для списку команд")

        return True

    async def handle_reasoning(self, query: str):
        """Обробляє reasoning запит."""
        if not self.agent:
            print("❌ Reasoning агент не ініціалізований")
            return

        try:
            print(f"🧠 Reasoning: {query}")
            result = await self.agent.multi_step_reasoning(query)

            if result.get("status") == "success":
                print("\n✅ Результат reasoning:")
                for step in result.get("reasoning_steps", []):
                    print(f"  {step.get('step', '')}: {step.get('thought', '')}")

                print(f"\n🎯 Висновок: {result.get('conclusion', '')}")
                print(f"🔧 Рекомендації: {result.get('recommendations', [])}")
            else:
                print(
                    f"❌ Помилка reasoning: {result.get('error', 'Невідома помилка')}")

            self.history.append(
                ("reasoning", {"query": query, "result": result}))

        except Exception as e:
            print(f"❌ Помилка під час reasoning: {e}")

    async def handle_ultra_analysis(self, project_path: str):
        """Запускає ultra deep analysis проекту."""
        if not self.ultra_analyzer:
            print("❌ Ultra Deep Analyzer не ініціалізований")
            return

        try:
            project_path_obj = Path(project_path).resolve()
            if not project_path_obj.exists():
                print(f"❌ Шлях не існує: {project_path_obj}")
                return

            print(f"🔍 Запускаємо Ultra Deep Analysis: {project_path_obj}")

            # Запускаємо аналіз проекту
            self.current_analysis_state = await self.ultra_analyzer.analyze_project(
                str(project_path_obj),
                f"Глибокий аналіз проекту {project_path_obj.name}"
            )

            if self.current_analysis_state:
                print("✅ Ultra Deep Analysis запущений")

                # Перевіряємо тип результату
                if hasattr(self.current_analysis_state, 'task_id'):
                    print(
                        f"📊 ID завдання: {getattr(self.current_analysis_state, 'task_id', 'N/A')}")
                    print(
                        f"📁 Файлів знайдено: {getattr(self.current_analysis_state, 'total_files', 0)}")
                    relevant_files = getattr(
                        self.current_analysis_state, 'relevant_files', [])
                    print(
                        f"📋 Релевантних файлів: {len(relevant_files) if relevant_files else 0}")
                    print(
                        f"🔄 Поточна фаза: {getattr(self.current_analysis_state, 'current_phase', 'N/A')}")
                else:
                    # Якщо це dict, показуємо базову інформацію
                    print(f"📊 Результат: {type(self.current_analysis_state)}")
                    if isinstance(self.current_analysis_state, dict):
                        print(
                            f"📋 Ключі: {list(self.current_analysis_state.keys())}")
            else:
                print("❌ Не вдалося запустити аналіз")

            self.history.append(("ultra_analysis", {"project_path": str(
                project_path), "state": self.current_analysis_state}))

        except Exception as e:
            print(f"❌ Помилка під час аналізу: {e}")

    async def load_behavior_model(self, model_path: str):
        """Завантажує модель поведінки."""
        if not self.behavior_agent:
            print("❌ Behavior Modeling Agent не ініціалізований")
            return

        try:
            model_path_obj = Path(model_path)
            if not model_path_obj.exists():
                print(f"❌ Файл моделі не існує: {model_path_obj}")
                return

            self.current_behavior_model = self.behavior_agent.load_model(
                str(model_path_obj))

            if self.current_behavior_model:
                print(
                    f"✅ Модель поведінки завантажена: {self.current_behavior_model.model_id}")
                print(f"🎯 Цілі: {len(self.current_behavior_model.goals)}")
                print(f"🔧 Дії: {len(self.current_behavior_model.actions)}")
                print(
                    f"📋 Послідовності: {len(self.current_behavior_model.action_sequences)}")
            else:
                print("❌ Не вдалося завантажити модель поведінки")

            self.history.append(("behavior_load", {"model_path": str(
                model_path), "model": self.current_behavior_model}))

        except Exception as e:
            print(f"❌ Помилка завантаження моделі: {e}")

    async def handle_multimodal(self, task_type: str, query: str):
        """Обробляє мультимодальний запит."""
        if not self.client:
            print("❌ GitHub Models клієнт не ініціалізований")
            return

        try:
            print(f"🎨 Мультимодальний аналіз [{task_type}]: {query}")

            # Використовуємо smart_completion для мультимодального аналізу
            result = await self.client.smart_completion(
                messages=[{"role": "user", "content": query}],
                task_type=task_type,
                temperature=0.3,
                max_tokens=2000
            )

            if result:
                print("\n✅ Результат мультимодального аналізу:")
                # Безпечний доступ до результату
                if isinstance(result, dict) and "choices" in result:
                    choices = result["choices"]
                    if choices and len(choices) > 0:
                        message_content = choices[0].get(
                            "message", {}).get("content", "Нет содержимого")
                        print(message_content)
                    else:
                        print("Нет результатов в choices")
                else:
                    print(f"Результат: {result}")
            else:
                print("❌ Не вдалося отримати результат")

            self.history.append(
                ("multimodal", {"task_type": task_type, "query": query, "result": result}))

        except Exception as e:
            print(f"❌ Помилка мультимодального аналізу: {e}")

    async def create_diff(self, file_path: str):
        """Створює diff на основі всіх проведених аналізів."""
        try:
            file_path_obj = Path(file_path)
            if not file_path_obj.exists():
                print(f"❌ Файл не існує: {file_path_obj}")
                return

            print(f"🔄 Створюємо інтегрований diff для: {file_path_obj}")

            # Збираємо всі дані з аналізів
            integration_data = {
                "file_path": str(file_path),
                "ultra_analysis": self.current_analysis_state.__dict__ if self.current_analysis_state else None,
                "behavior_model": self.current_behavior_model.__dict__ if self.current_behavior_model else None,
                # Останні 5 команд
                "history": self.history[-5:] if self.history else []
            }

            # Генеруємо diff з використанням reasoning агента
            if self.agent:
                diff_query = f"""
                Створи конкретний diff для файлу {file_path} на основі інтегрованого аналізу:

                Дані аналізу: {json.dumps(integration_data, default=str, ensure_ascii=False, indent=2)}

                Поверни результат у форматі unified diff, який можна застосувати через git apply або patch.
                """

                result = await self.agent.multi_step_reasoning(diff_query)

                if result.get("status") == "success":
                    # Зберігаємо diff у файл
                    diff_filename = f"{file_path_obj.stem}_integrated.diff"
                    diff_path = file_path_obj.parent / diff_filename

                    with open(diff_path, 'w', encoding='utf-8') as f:
                        f.write(result.get("conclusion", ""))

                    print(f"✅ Diff створено: {diff_path}")
                    print(f"🔧 Для застосування: git apply {diff_path}")
                else:
                    print("❌ Не вдалося створити diff")
            else:
                print("❌ Reasoning агент недоступний")

        except Exception as e:
            print(f"❌ Помилка створення diff: {e}")

    async def apply_changes(self, diff_path: str):
        """Застосовує зміни з diff файлу."""
        try:
            diff_path_obj = Path(diff_path)
            if not diff_path_obj.exists():
                print(f"❌ Diff файл не існує: {diff_path_obj}")
                return

            print(f"🔄 Застосовуємо зміни з: {diff_path_obj}")

            # Використовуємо git apply для застосування змін
            result = subprocess.run(
                ["git", "apply", str(diff_path_obj)],
                capture_output=True,
                text=True,
                cwd=diff_path_obj.parent
            )

            if result.returncode == 0:
                print("✅ Зміни успішно застосовані")

                # Показуємо статус git
                status_result = subprocess.run(
                    ["git", "status", "--porcelain"],
                    capture_output=True,
                    text=True,
                    cwd=diff_path_obj.parent
                )

                if status_result.stdout:
                    print("\n📋 Змінені файли:")
                    for line in status_result.stdout.strip().split('\n'):
                        print(f"  {line}")
            else:
                print(f"❌ Помилка застосування diff: {result.stderr}")

        except Exception as e:
            print(f"❌ Помилка під час застосування змін: {e}")

    async def integrate_all_results(self):
        """Інтегрує всі результати аналізів."""
        try:
            print("🔄 Інтегруємо всі результати аналізів...")

            # Збираємо всі дані
            all_data = {
                "ultra_analysis": self.current_analysis_state.__dict__ if self.current_analysis_state else None,
                "behavior_model": self.current_behavior_model.__dict__ if self.current_behavior_model else None,
                "command_history": self.history,
                "integration_timestamp": str(asyncio.get_event_loop().time())
            }

            # Зберігаємо інтегровані результати
            integration_file = Path(
                "ultra_deep_storage") / f"integrated_results_{int(asyncio.get_event_loop().time())}.json"
            integration_file.parent.mkdir(exist_ok=True)

            with open(integration_file, 'w', encoding='utf-8') as f:
                json.dump(all_data, f, default=str,
                          ensure_ascii=False, indent=2)

            print(f"✅ Інтегровані результати збережено: {integration_file}")

            # Генеруємо звіт
            if self.agent:
                report_query = f"""
                Створи підсумковий звіт на основі інтегрованих результатів:
                {json.dumps(all_data, default=str, ensure_ascii=False, indent=2)}

                Включи:
                1. Основні знахідки
                2. Рекомендації для покращення
                3. Пріоритети змін
                4. Конкретні кроки дій
                """

                report_result = await self.agent.multi_step_reasoning(report_query)

                if report_result.get("status") == "success":
                    report_file = integration_file.parent / \
                        f"integration_report_{int(asyncio.get_event_loop().time())}.md"

                    with open(report_file, 'w', encoding='utf-8') as f:
                        f.write("# Інтегрований звіт аналізу\n\n")
                        f.write(
                            f"**Дата створення:** {asyncio.get_event_loop().time()}\n\n")
                        f.write(report_result.get("conclusion", ""))

                    print(f"✅ Звіт створено: {report_file}")

        except Exception as e:
            print(f"❌ Помилка інтеграції результатів: {e}")

    async def show_status(self):
        """Показує статус всіх агентів."""
        print("\n📊 Статус MCP агентів:")
        print(
            f"🧠 Reasoning Agent: {'✅ Активний' if self.agent else '❌ Неактивний'}")
        print(
            f"🔍 Ultra Deep Analyzer: {'✅ Активний' if self.ultra_analyzer else '❌ Неактивний'}")
        print(
            f"🎯 Behavior Modeling Agent: {'✅ Активний' if self.behavior_agent else '❌ Неактивний'}")
        print(
            f"🎨 GitHub Models Client: {'✅ Активний' if self.client else '❌ Неактивний'}")

        if self.current_analysis_state:
            if hasattr(self.current_analysis_state, 'task_id'):
                print(
                    f"\n🔍 Поточний аналіз: {getattr(self.current_analysis_state, 'task_id', 'N/A')}")
                print(
                    f"📁 Файлів: {getattr(self.current_analysis_state, 'total_files', 0)}")
                print(
                    f"🔄 Фаза: {getattr(self.current_analysis_state, 'current_phase', 'N/A')}")
            else:
                print(
                    f"\n🔍 Поточний аналіз: {type(self.current_analysis_state)}")

        if self.current_behavior_model:
            if hasattr(self.current_behavior_model, 'model_id'):
                print(
                    f"\n🎯 Поточна модель: {getattr(self.current_behavior_model, 'model_id', 'N/A')}")
                goals = getattr(self.current_behavior_model, 'goals', [])
                print(f"🎯 Цілі: {len(goals) if goals else 0}")
            else:
                print(
                    f"\n🎯 Поточна модель: {type(self.current_behavior_model)}")
            print(f"🔧 Дії: {len(self.current_behavior_model.actions)}")

    async def show_history(self):
        """Показує історію команд."""
        if not self.history:
            print("📋 Історія команд порожня")
            return

        print("\n📋 Історія команд:")
        # Останні 10 команд
        for i, (cmd_type, data) in enumerate(self.history[-10:], 1):
            print(f"{i:2d}. {cmd_type}: {str(data)[:100]}...")

    # Додаткові методи для повної функціональності
    async def analyze_behavior_model(self):
        """Аналізує поточну модель поведінки."""
        if not self.current_behavior_model:
            print("❌ Модель поведінки не завантажена")
            return

        if not self.behavior_agent:
            print("❌ Behavior Agent не ініціалізований")
            return

        try:
            print("🔍 Аналізую модель поведінки...")

            # Використовуємо метод аналізу з behavior agent
            analysis = await self.behavior_agent.analyze_model(self.current_behavior_model)

            print("✅ Аналіз моделі поведінки:")
            if isinstance(analysis, dict):
                for key, value in analysis.items():
                    print(f"  📊 {key}: {value}")
            else:
                print(f"  📊 Результат: {analysis}")

            self.history.append(("behavior_analysis", {"analysis": analysis}))

        except Exception as e:
            print(f"❌ Помилка аналізу моделі: {e}")

    async def apply_behavior_model(self, file_path: str):
        """Застосовує модель поведінки до файлу."""
        if not self.current_behavior_model:
            print("❌ Модель поведінки не завантажена")
            return

        if not self.behavior_agent:
            print("❌ Behavior Agent не ініціалізований")
            return

        try:
            file_path_obj = Path(file_path)
            if not file_path_obj.exists():
                print(f"❌ Файл не існує: {file_path_obj}")
                return

            print(f"🔄 Застосовую модель поведінки до: {file_path_obj}")

            # Читаємо файл
            with open(file_path_obj, encoding='utf-8') as f:
                file_content = f.read()

            # Застосовуємо модель поведінки
            result = await self.behavior_agent.apply_model_to_file(
                self.current_behavior_model,
                str(file_path_obj),
                file_content
            )

            if result:
                print("✅ Модель поведінки застосовано")
                if isinstance(result, dict):
                    if "modified_code" in result:
                        # Створюємо backup
                        backup_path = file_path_obj.with_suffix(
                            f"{file_path_obj.suffix}.backup")
                        file_path_obj.rename(backup_path)

                        # Записуємо змінений код
                        with open(file_path_obj, 'w', encoding='utf-8') as f:
                            f.write(result["modified_code"])

                        print(f"💾 Backup створено: {backup_path}")
                        print(f"✅ Файл оновлено: {file_path_obj}")

                    if "changes" in result:
                        print("📋 Зміни:")
                        for change in result["changes"]:
                            print(f"  • {change}")
            else:
                print("⚠️ Модель не застосована")

            self.history.append(
                ("behavior_apply", {"file": str(file_path), "result": result}))

        except Exception as e:
            print(f"❌ Помилка застосування моделі: {e}")

    async def generate_from_behavior(self, gen_type: str):
        """Генерує код на основі моделі поведінки."""
        if not self.current_behavior_model:
            print("❌ Модель поведінки не завантажена")
            return

        if not self.behavior_agent:
            print("❌ Behavior Agent не ініціалізований")
            return

        try:
            valid_types = ["component", "function",
                           "class", "module", "api", "service"]
            if gen_type not in valid_types:
                print(
                    f"❌ Невірний тип генерації. Доступні: {', '.join(valid_types)}")
                return

            print(f"🏗️ Генерую {gen_type} на основі моделі поведінки...")

            # Генеруємо код
            result = await self.behavior_agent.generate_code_from_model(
                self.current_behavior_model,
                target_area=gen_type,
                file_path=f"generated_{gen_type}.py"
            )

            if result:
                print(f"✅ {gen_type.capitalize()} згенеровано:")

                if isinstance(result, dict):
                    if "code" in result:
                        print("\n💻 Згенерований код:")
                        print(f"```python\n{result['code']}\n```")

                    if "filename" in result:
                        # Зберігаємо в файл
                        output_path = Path(result["filename"])
                        with open(output_path, 'w', encoding='utf-8') as f:
                            f.write(result["code"])
                        print(f"💾 Збережено в: {output_path}")

                    if "description" in result:
                        print(f"📋 Опис: {result['description']}")
                else:
                    print(f"📄 Результат: {result}")

            else:
                print("⚠️ Не вдалося згенерувати код")

            self.history.append(
                ("behavior_generate", {"type": gen_type, "result": result}))

        except Exception as e:
            print(f"❌ Помилка генерації коду: {e}")

    async def analyze_image(self, image_path: str):
        """Аналізує зображення за допомогою multimodal AI."""
        if not self.client:
            print("❌ GitHub Models клієнт не ініціалізований")
            return

        try:
            image_path_obj = Path(image_path)
            if not image_path_obj.exists():
                print(f"❌ Зображення не існує: {image_path_obj}")
                return

            # Перевіряємо формат
            allowed_formats = ['.jpg', '.jpeg',
                               '.png', '.gif', '.bmp', '.webp']
            if image_path_obj.suffix.lower() not in allowed_formats:
                print(
                    f"❌ Непідтримуваний формат. Доступні: {', '.join(allowed_formats)}")
                return

            print(f"🖼️ Аналізую зображення: {image_path_obj}")

            # Читаємо зображення
            import base64
            with open(image_path_obj, 'rb') as f:
                image_data = base64.b64encode(f.read()).decode('utf-8')

            # Аналізуємо через multimodal AI
            result = await self.client.smart_completion(
                messages=[{
                    "role": "user",
                    "content": [
                        {"type": "text", "text": "Проаналізуй це зображення детально. Опиши що бачиш, технічні деталі, та можливі способи використання."},
                        {"type": "image_url", "image_url": {
                            "url": f"data:image/{image_path_obj.suffix[1:]};base64,{image_data}"}}
                    ]
                }],
                task_type="image_analysis",
                max_tokens=1000
            )

            if result and isinstance(result, dict) and "choices" in result:
                analysis = result["choices"][0]["message"]["content"]
                print("✅ Аналіз зображення:")
                print(analysis)
            else:
                print("⚠️ Не вдалося проаналізувати зображення")

            self.history.append(
                ("image_analysis", {"image": str(image_path), "result": result}))

        except Exception as e:
            print(f"❌ Помилка аналізу зображення: {e}")

    async def run(self):
        """Запуск CLI інтерфейсу."""
        print("🧠 GitHub Models MCP Інтегрований CLI")
        print("Введіть 'help' для списку команд або 'exit' для виходу")

        if not await self.initialize():
            return

        while True:
            try:
                command = input("\n> ").strip()
                if not await self.handle_command(command):
                    break
            except KeyboardInterrupt:
                print("\n\n👋 До побачення!")
                break
            except Exception as e:
                print(f"❌ Помилка: {e}")


async def main():
    """Головна функція."""
    client = MCPCLIClient()
    await client.run()


if __name__ == "__main__":
    asyncio.run(main())
