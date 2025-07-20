"""
Code Generation Agent
Агент для інтелектуальної генерації коду на основі моделі поведінки.
"""

import json
from typing import Dict, List, Any, Optional
from dataclasses import dataclass, field
from datetime import datetime


@dataclass
class CodeGenerationTask:
    """Завдання для генерації коду."""
    task_id: str
    description: str
    target_language: str
    framework: Optional[str] = None
    patterns: List[str] = field(default_factory=list)
    constraints: List[str] = field(default_factory=list)
    priority: int = 5  # 1-10


@dataclass
class GeneratedCode:
    """Згенерований код."""
    task_id: str
    code: str
    explanation: str
    dependencies: List[str]
    tests: Optional[str] = None
    documentation: Optional[str] = None
    quality_score: int = 0  # 1-10


class CodeGenerationAgent:
    """Агент для генерації високоякісного коду."""

    def __init__(self, github_client):
        self.client = github_client

        # Конфігурація для різних типів генерації
        self.generation_config = {
            "simple_function": {
                "model_task": "code_generation",
                "temperature": 0.3,
                "max_tokens": 1500
            },
            "complex_class": {
                "model_task": "code_generation",
                "temperature": 0.4,
                "max_tokens": 3000
            },
            "api_endpoint": {
                "model_task": "code_generation",
                "temperature": 0.2,
                "max_tokens": 2000
            },
            "optimization": {
                "model_task": "optimization",
                "temperature": 0.3,
                "max_tokens": 2500
            },
            "refactoring": {
                "model_task": "architecture",
                "temperature": 0.4,
                "max_tokens": 3000
            }
        }

    async def generate_code_from_behavior_model(
        self,
        behavior_model,
        generation_tasks: List[CodeGenerationTask]
    ) -> List[GeneratedCode]:
        """
        Генерує код на основі моделі поведінки.

        Args:
            behavior_model: Модель поведінки системи
            generation_tasks: Завдання для генерації

        Returns:
            Список згенерованого коду
        """
        generated_code = []

        for task in generation_tasks:
            print(f"🔧 Генерую код для: {task.description}")

            # Визначаємо тип генерації
            generation_type = self._determine_generation_type(task)
            config = self.generation_config.get(
                generation_type, self.generation_config["simple_function"])

            # Створюємо контекст для генерації
            context = self._create_generation_context(behavior_model, task)

            # Генеруємо код
            code_result = await self._generate_code_with_context(task, context, config)

            if code_result:
                generated_code.append(code_result)

        return generated_code

    def _determine_generation_type(self, task: CodeGenerationTask) -> str:
        """Визначає тип генерації на основі завдання."""
        description_lower = task.description.lower()

        if any(word in description_lower for word in ["api", "endpoint", "route"]):
            return "api_endpoint"
        elif any(word in description_lower for word in ["class", "object", "model"]):
            return "complex_class"
        elif any(word in description_lower for word in ["optimize", "performance", "speed"]):
            return "optimization"
        elif any(word in description_lower for word in ["refactor", "restructure", "improve"]):
            return "refactoring"
        else:
            return "simple_function"

    def _create_generation_context(self, behavior_model, task: CodeGenerationTask) -> Dict[str, Any]:
        """Створює контекст для генерації коду."""
        return {
            "project_context": behavior_model.project_context,
            "relevant_goals": [
                goal for goal in behavior_model.goals
                if any(keyword in goal.description.lower()
                       for keyword in task.description.lower().split())
            ],
            "relevant_actions": [
                action for action in behavior_model.actions
                if any(keyword in action.description.lower()
                       for keyword in task.description.lower().split())
            ],
            "constraints": behavior_model.constraints + (task.constraints or []),
            "decision_rules": behavior_model.decision_rules
        }

    async def _generate_code_with_context(
        self,
        task: CodeGenerationTask,
        context: Dict[str, Any],
        config: Dict[str, Any]
    ) -> Optional[GeneratedCode]:
        """Генерує код з урахуванням контексту."""

        generation_prompt = f"""
        Згенеруйте високоякісний код для наступного завдання:
        
        ЗАВДАННЯ: {task.description}
        МОВА: {task.target_language}
        ФРЕЙМВОРК: {task.framework or "Standard library"}
        
        КОНТЕКСТ ПРОЕКТУ:
        {json.dumps(context, ensure_ascii=False, indent=2)}
        
        ВИМОГИ:
        1. Код повинен бути чистим та читабельним
        2. Додайте детальні коментарі
        3. Дотримуйтесь best practices для {task.target_language}
        4. Включіть обробку помилок
        5. Код повинен бути тестованим
        
        ФОРМАТ ВІДПОВІДІ:
        {{
            "code": "згенерований код",
            "explanation": "пояснення рішення",
            "dependencies": ["залежність1", "залежність2"],
            "tests": "тестовий код (опціонально)",
            "documentation": "документація (опціонально)"
        }}
        """

        try:
            response = await self.client.smart_completion(
                messages=[{"role": "user", "content": generation_prompt}],
                task_type=config["model_task"],
                temperature=config["temperature"],
                max_tokens=config["max_tokens"]
            )

            result_data = json.loads(response.choices[0].message.content)

            # Оцінюємо якість згенерованого коду
            quality_score = await self._evaluate_code_quality(
                result_data.get("code", ""), task
            )

            return GeneratedCode(
                task_id=task.task_id,
                code=result_data.get("code", ""),
                explanation=result_data.get("explanation", ""),
                dependencies=result_data.get("dependencies", []),
                tests=result_data.get("tests"),
                documentation=result_data.get("documentation"),
                quality_score=quality_score
            )

        except Exception as e:
            print(f"❌ Помилка генерації коду для {task.task_id}: {e}")
            return None

    async def _evaluate_code_quality(self, code: str, task: CodeGenerationTask) -> int:
        """Оцінює якість згенерованого коду."""
        if not code:
            return 0

        evaluation_prompt = f"""
        Оцініть якість наступного коду за шкалою 1-10:
        
        КОД:
        ```{task.target_language}
        {code}
        ```
        
        КРИТЕРІЇ ОЦІНКИ:
        1. Читабельність та структура (1-2 бали)
        2. Дотримання best practices (1-2 бали)  
        3. Обробка помилок (1-2 бали)
        4. Ефективність (1-2 бали)
        5. Коментарі та документація (1-2 бали)
        
        Поверніть тільки число від 1 до 10.
        """

        try:
            response = await self.client.smart_completion(
                messages=[{"role": "user", "content": evaluation_prompt}],
                task_type="light_analysis",
                temperature=0.1,
                max_tokens=100
            )

            score_text = response.choices[0].message.content.strip()
            return int(score_text) if score_text.isdigit() else 5

        except Exception:
            return 5  # Середня оцінка за замовчуванням

    async def optimize_existing_code(self, code: str, language: str, optimization_goals: List[str]) -> GeneratedCode:
        """Оптимізує існуючий код."""
        optimization_prompt = f"""
        Оптимізуйте наступний код з урахуванням цілей:
        
        ПОТОЧНИЙ КОД:
        ```{language}
        {code}
        ```
        
        ЦІЛІ ОПТИМІЗАЦІЇ:
        {json.dumps(optimization_goals, ensure_ascii=False)}
        
        ВИМОГИ:
        1. Збережіть функціональність
        2. Покращіть продуктивність
        3. Зробіть код більш читабельним
        4. Додайте коментарі про зміни
        
        ФОРМАТ ВІДПОВІДІ:
        {{
            "code": "оптимізований код",
            "explanation": "пояснення змін",
            "improvements": ["покращення1", "покращення2"]
        }}
        """

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": optimization_prompt}],
            task_type="optimization",
            temperature=0.3,
            max_tokens=3000
        )

        try:
            result_data = json.loads(response.choices[0].message.content)

            return GeneratedCode(
                task_id=f"optimization_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
                code=result_data.get("code", code),
                explanation=result_data.get("explanation", ""),
                dependencies=[],
                quality_score=await self._evaluate_code_quality(result_data.get("code", code),
                                                                CodeGenerationTask("opt", "optimization", language))
            )

        except Exception as e:
            print(f"❌ Помилка оптимізації коду: {e}")
            return GeneratedCode(
                task_id="optimization_failed",
                code=code,
                explanation="Оптимізація не вдалася",
                dependencies=[],
                quality_score=0
            )
