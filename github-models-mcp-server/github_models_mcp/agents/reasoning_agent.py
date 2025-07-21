"""
Reasoning Agent
Інтелектуальний агент з reasoning capabilities для аналізу коду та проектів.
"""

import json
import pathlib
from typing import Any

from ..models.github_models import GitHubModelsClient
from .ultra_deep_analyzer import UltraDeepAnalyzer


class ReasoningAgent:
    """Reasoning агент для роботи з кодом та проектами."""

    def __init__(self, github_client: GitHubModelsClient):
        """
        Ініціалізація reasoning агента.

        Args:
            github_client: Клієнт GitHub Models
        """
        self.client = github_client
        self.conversation_history: list[dict[str, str]] = []

    async def analyze_code(
        self, code: str, language: str = "python", analysis_type: str = "all"
    ) -> str:
        """
        Аналізує код з reasoning capabilities.

        Args:
            code: Код для аналізу
            language: Мова програмування
            analysis_type: Тип аналізу

        Returns:
            Результат аналізу
        """
        response = await self.client.smart_completion(
            messages=[
                {"role": "user", "content": f"Проаналізуйте код:\n{code}"}],
            task_type=analysis_type
        )

        return response["choices"][0]["message"]["content"]

    async def reasoning_conversation(
        self, question: str, context: str = "", steps: int = 3
    ) -> str:
        """
        Веде reasoning conversation.

        Args:
            question: Питання користувача
            context: Додатковий контекст
            steps: Кількість кроків reasoning

        Returns:
            Результат reasoning
        """
        # Додаємо контекст до питання
        full_prompt = question
        if context:
            full_prompt = f"Контекст: {context}\n\nПитання: {question}"

        # Додаємо до історії розмови
        self.conversation_history.append(
            {"role": "user", "content": full_prompt})

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": full_prompt}],
            task_type="reasoning"
        )

        answer = response["choices"][0]["message"]["content"]

        # Додаємо відповідь до історії
        self.conversation_history.append(
            {"role": "assistant", "content": answer})

        return answer

    async def generate_code(
        self, requirements: str, language: str = "python", include_tests: bool = True
    ) -> str:
        """
        Генерує код з багатоетапним плануванням.

        Args:
            requirements: Вимоги до коду
            language: Мова програмування
            include_tests: Чи включати тести

        Returns:
            Згенерований код
        """
        planning_prompt = f"""
        Створіть детальний план реалізації наступних вимог:

        Вимоги: {requirements}
        Мова: {language}
        Включити тести: {include_tests}

        Розбийте завдання на етапи:
        1. Аналіз вимог
        2. Архітектурне планування
        3. Реалізація основного функціоналу
        4. Додання обробки помилок
        5. {'Написання тестів' if include_tests else 'Валідація коду'}
        6. Документація

        Потім реалізуйте код згідно з планом.
        """

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": planning_prompt}],
            task_type="complex_reasoning"
        )

        return response["choices"][0]["message"]["content"]

    async def ultra_deep_analyze(self, project_path: str, prompt: str) -> dict:
        """Perform ultra-deep analysis of a project using staged processing"""
        try:
            ultra_analyzer = UltraDeepAnalyzer(self)  # Передаємо весь агент
            results = await ultra_analyzer.analyze_project(project_path, prompt)

            # Format results for MCP response
            formatted_results = {
                "analysis_type": "ultra_deep",
                "project_path": project_path,
                "prompt": prompt,
                "memory_info": results.get("memory_info", {}),
                "final_analysis": results.get("final_analysis", ""),
                "stage_summaries": results.get("stage_summaries", []),
                "behavior_states": results.get("behavior_states", [])
            }

            return {
                "status": "success",
                "data": formatted_results
            }

        except Exception as e:
            return {
                "status": "error",
                "message": f"Ultra deep analysis failed: {str(e)}"
            }

    async def analyze_project(self, project_path: str, depth: int = 2) -> dict:
        """
        Аналізує структуру проекту.

        Args:
            project_path: Шлях до проекту
            depth: Глибина аналізу

        Returns:
            Результат аналізу проекту
        """
        # Скануємо структуру проекту
        project_structure = await self._scan_project_structure(project_path, depth)

        analysis_prompt = f"""
        Проаналізуйте структуру проекту та надайте детальний звіт:

        Структура проекту:
        {json.dumps(project_structure, indent=2, ensure_ascii=False)}

        Глибина аналізу: {depth}

        Проведіть аналіз:
        1. Архітектурні паттерни
        2. Організація коду
        3. Залежності та модулі
        4. Потенційні проблеми
        5. Рекомендації для покращення
        6. Відповідність best practices
        """

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": analysis_prompt}],
            task_type="code_analysis"
        )

        return response["choices"][0]["message"]["content"]

    async def _scan_project_structure(
        self, project_path: str, depth: int
    ) -> dict[str, Any]:
        """
        Сканує структуру проекту.

        Args:
            project_path: Шлях до проекту
            depth: Глибина сканування

        Returns:
            Структура проекту
        """
        path = pathlib.Path(project_path)

        if not path.exists():
            return {"error": f"Шлях {project_path} не існує"}

        depth_limits = {1: 1, 2: 2, 3: 3}  # Мапінг числового depth
        # Використовуємо depth як є, якщо не знайдено в мапі
        max_depth = depth_limits.get(depth, depth)

        def scan_directory(
            dir_path: pathlib.Path, current_depth: int = 0
        ) -> dict[str, Any]:
            """Рекурсивно сканує директорію."""
            if current_depth > max_depth:
                return {"truncated": True}

            structure = {
                "type": "directory",
                "name": dir_path.name,
                "path": str(dir_path),
                "children": {},
            }

            try:
                for item in dir_path.iterdir():
                    # Пропускаємо приховані файли та системні папки
                    if item.name.startswith(".") and item.name not in [
                        ".env",
                        ".gitignore",
                    ]:
                        continue

                    if item.name in ["__pycache__", "node_modules", ".git", "github_models_mcp_server.egg-info", "tests", "docs", "examples"]:
                        continue

                    if item.is_dir():  # Виправлено method name
                        structure["children"][item.name] = scan_directory(
                            item, current_depth + 1
                        )
                    else:
                        # Для файлів записуємо основну інформацію
                        file_info = {
                            "type": "file",
                            "name": item.name,
                            "size": item.stat().st_size,
                            "extension": item.suffix,
                        }

                        # Для важливих файлів додаємо зміст (частково) - тільки для shallow
                        if item.suffix in [
                            ".py",
                            ".json",
                        ] and depth == "shallow" and item.stat().st_size < 5000:  # Тільки маленькі файли
                            try:
                                with open(item, encoding="utf-8") as f:
                                    content = f.read()
                                    if len(content) > 100:  # Зменшуємо до 100 символів
                                        content = content[:100] + "..."
                                    file_info["content_preview"] = content
                            except Exception:
                                pass

                        structure["children"][item.name] = file_info

            except PermissionError:
                structure["error"] = "Немає дозволу на читання"

            return structure

        return scan_directory(path)

    async def multi_step_reasoning(
        self, problem: str, steps: list[str] | None = None
    ) -> dict[str, Any]:
        """
        Виконує багатоетапне reasoning.

        Args:
            problem: Проблема для вирішення
            steps: Кастомні кроки (опціонально)

        Returns:
            Результат кожного кроку reasoning
        """
        default_steps = [
            "Аналіз проблеми",
            "Розбиття на підзавдання",
            "Планування рішення",
            "Реалізація",
            "Валідація результату",
        ]

        reasoning_steps = steps or default_steps
        results = {}

        for i, step in enumerate(reasoning_steps, 1):
            step_prompt = f"""
            Крок {i}/{len(reasoning_steps)}: {step}

            Проблема: {problem}

            Попередні кроки: {json.dumps(results, ensure_ascii=False, indent=2) if results else "Немає"}

            Виконайте цей крок детально та обґрунтовано.
            """

            response = await self.client.chat_completion(
                messages=[
                    {
                        "role": "system",
                        "content": "Ви - експертний аналітик, який виконує багатоетапне reasoning. Будьте детальними та логічними.",
                    },
                    {"role": "user", "content": step_prompt},
                ],
                model="gpt-4o",
            )

            # type: ignore
            results[f"step_{i}_{step}"] = response["choices"][0]["message"]["content"]

        return results

    def clear_conversation_history(self):
        """Очищає історію розмови."""
        self.conversation_history = []

    def get_conversation_history(self) -> list[dict[str, str]]:
        """Повертає історію розмови."""
        return self.conversation_history.copy()
