"""
Behavior Modeling Agent
Агент для створення моделей поведінки на основі аналізу проекту.
"""

import json
from typing import Dict, List, Any, Optional
from dataclasses import dataclass
from datetime import datetime


@dataclass
class BehaviorGoal:
    """Ціль поведінки системи."""
    goal_id: str
    description: str
    priority: int  # 1-10
    success_criteria: List[str]
    dependencies: List[str]
    estimated_effort: str  # low, medium, high


@dataclass
class BehaviorAction:
    """Дія в моделі поведінки."""
    action_id: str
    name: str
    description: str
    preconditions: List[str]
    effects: List[str]
    required_resources: List[str]
    risk_level: str  # low, medium, high


@dataclass
class BehaviorModel:
    """Модель поведінки системи."""
    model_id: str
    project_context: str
    goals: List[BehaviorGoal]
    actions: List[BehaviorAction]
    action_sequences: List[List[str]]  # послідовності дій
    decision_rules: Dict[str, str]
    constraints: List[str]
    created_at: str
    updated_at: str


class BehaviorModelingAgent:
    """Агент для створення моделей поведінки."""

    def __init__(self, github_client):
        """Ініціалізація агента."""
        self.client = github_client
        self.storage_path = "ultra_deep_storage"

    async def create_behavior_model(
        self,
        project_analysis: Dict[str, Any],
        user_goals: List[str]
    ) -> BehaviorModel:
        """
        Створює модель поведінки на основі аналізу проекту та цілей користувача.

        Args:
            project_analysis: Результати аналізу проекту
            user_goals: Цілі користувача

        Returns:
            Модель поведінки
        """
        model_id = f"behavior_model_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

        # Аналізуємо контекст проекту
        context_analysis = await self._analyze_project_context(project_analysis)

        # Створюємо цілі поведінки
        behavior_goals = await self._generate_behavior_goals(
            context_analysis, user_goals
        )

        # Створюємо дії
        behavior_actions = await self._generate_behavior_actions(
            context_analysis, behavior_goals
        )

        # Створюємо послідовності дій
        action_sequences = await self._generate_action_sequences(
            behavior_goals, behavior_actions
        )

        # Створюємо правила прийняття рішень
        decision_rules = await self._generate_decision_rules(
            context_analysis, behavior_goals, behavior_actions
        )

        # Визначаємо обмеження
        constraints = await self._identify_constraints(context_analysis)

        return BehaviorModel(
            model_id=model_id,
            project_context=json.dumps(context_analysis, ensure_ascii=False),
            goals=behavior_goals,
            actions=behavior_actions,
            action_sequences=action_sequences,
            decision_rules=decision_rules,
            constraints=constraints,
            created_at=datetime.now().isoformat(),
            updated_at=datetime.now().isoformat()
        )

    async def _analyze_project_context(self, project_analysis: Dict[str, Any]) -> Dict[str, Any]:
        """Аналізує контекст проекту."""
        context_prompt = f"""
        На основі аналізу проекту створіть контекстну модель:
        
        Аналіз проекту:
        {json.dumps(project_analysis, ensure_ascii=False, indent=2)}
        
        Поверніть JSON з:
        1. current_state - поточний стан системи
        2. pain_points - проблемні місця
        3. opportunities - можливості
        4. technical_constraints - технічні обмеження
        5. business_context - бізнес контекст
        6. stakeholders - зацікавлені сторони
        """

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": context_prompt}],
            task_type="behavior_modeling",
            temperature=0.3,
            max_tokens=2000
        )

        try:
            return json.loads(response.choices[0].message.content)
        except (json.JSONDecodeError, KeyError):
            return {"error": "Failed to parse context analysis"}

    async def _generate_behavior_goals(
        self,
        context: Dict[str, Any],
        user_goals: List[str]
    ) -> List[BehaviorGoal]:
        """Генерує цілі поведінки."""
        goals_prompt = f"""
        Створіть SMART цілі для системи на основі контексту та потреб користувача:
        
        Контекст: {json.dumps(context, ensure_ascii=False)}
        Цілі користувача: {user_goals}
        
        Поверніть JSON масив з об'єктами:
        {{
            "goal_id": "unique_id",
            "description": "опис цілі",
            "priority": 1-10,
            "success_criteria": ["критерій 1", "критерій 2"],
            "dependencies": ["залежність 1"],
            "estimated_effort": "low|medium|high"
        }}
        """

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": goals_prompt}],
            task_type="behavior_modeling",
            temperature=0.4,
            max_tokens=2000
        )

        try:
            goals_data = json.loads(response.choices[0].message.content)
            return [BehaviorGoal(**goal) for goal in goals_data]
        except (json.JSONDecodeError, KeyError, TypeError):
            return []

    async def _generate_behavior_actions(
        self,
        context: Dict[str, Any],
        goals: List[BehaviorGoal]
    ) -> List[BehaviorAction]:
        """Генерує дії для досягнення цілей."""
        actions_prompt = f"""
        Створіть конкретні дії для досягнення цілей:
        
        Контекст: {json.dumps(context, ensure_ascii=False)}
        Цілі: {[goal.description for goal in goals]}
        
        Для кожної дії поверніть JSON:
        {{
            "action_id": "unique_id",
            "name": "назва дії",
            "description": "детальний опис",
            "preconditions": ["передумова 1"],
            "effects": ["ефект 1"],
            "required_resources": ["ресурс 1"],
            "risk_level": "low|medium|high"
        }}
        """

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": actions_prompt}],
            task_type="behavior_modeling",
            temperature=0.5,
            max_tokens=2500
        )

        try:
            actions_data = json.loads(response.choices[0].message.content)
            return [BehaviorAction(**action) for action in actions_data]
        except (json.JSONDecodeError, KeyError, TypeError):
            return []

    async def _generate_action_sequences(
        self,
        goals: List[BehaviorGoal],
        actions: List[BehaviorAction]
    ) -> List[List[str]]:
        """Створює оптимальні послідовності дій."""
        sequences_prompt = f"""
        Створіть послідовності дій для досягнення цілей:
        
        Цілі: {[goal.description for goal in goals]}
        Доступні дії: {[action.name for action in actions]}
        
        Поверніть JSON масив послідовностей дій (списки action_id):
        [
            ["action_1", "action_2", "action_3"],
            ["action_4", "action_5"]
        ]
        """

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": sequences_prompt}],
            task_type="optimization",  # Використовуємо модель для оптимізації
            temperature=0.3,
            max_tokens=1500
        )

        try:
            return json.loads(response.choices[0].message.content)
        except (json.JSONDecodeError, KeyError):
            return []

    async def _generate_decision_rules(
        self,
        context: Dict[str, Any],
        goals: List[BehaviorGoal],
        actions: List[BehaviorAction]
    ) -> Dict[str, str]:
        """Створює правила прийняття рішень."""
        rules_prompt = f"""
        Створіть правила прийняття рішень для системи:
        
        Контекст: {json.dumps(context, ensure_ascii=False)}
        
        Поверніть JSON об'єкт з правилами:
        {{
            "rule_1": "якщо умова А, то дія Б",
            "rule_2": "при виникненні ситуації X, виконати Y"
        }}
        """

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": rules_prompt}],
            task_type="behavior_modeling",
            temperature=0.4,
            max_tokens=1500
        )

        try:
            return json.loads(response.choices[0].message.content)
        except (json.JSONDecodeError, KeyError):
            return {}

    async def _identify_constraints(self, context: Dict[str, Any]) -> List[str]:
        """Визначає обмеження системи."""
        constraints_prompt = f"""
        Визначте обмеження для системи на основі контексту:
        
        Контекст: {json.dumps(context, ensure_ascii=False)}
        
        Поверніть JSON масив обмежень:
        ["обмеження 1", "обмеження 2", "обмеження 3"]
        """

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": constraints_prompt}],
            task_type="behavior_modeling",
            temperature=0.3,
            max_tokens=1000
        )

        try:
            return json.loads(response.choices[0].message.content)
        except (json.JSONDecodeError, KeyError):
            return []

    async def optimize_behavior_model(self, model: BehaviorModel) -> BehaviorModel:
        """Оптимізує модель поведінки."""
        optimization_prompt = f"""
        Оптимізуйте модель поведінки:
        
        Поточна модель:
        - Цілі: {len(model.goals)}
        - Дії: {len(model.actions)}
        - Послідовності: {len(model.action_sequences)}
        
        Запропонуйте покращення для:
        1. Ефективності виконання
        2. Зменшення ризиків
        3. Оптимізації ресурсів
        4. Покращення досягнення цілей
        """

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": optimization_prompt}],
            task_type="optimization",
            temperature=0.5,
            max_tokens=2000
        )

        # Тут можна додати логіку для оновлення моделі
        model.updated_at = datetime.now().isoformat()
        return model

    def load_model(self, model_path: str) -> Optional[BehaviorModel]:
        """Завантажує модель поведінки з JSON файлу."""
        try:
            with open(model_path, 'r', encoding='utf-8') as f:
                data = json.load(f)

            # Парсимо цілі
            goals = []
            for goal_data in data.get('goals', []):
                goal = BehaviorGoal(
                    goal_id=goal_data.get('id', ''),
                    description=goal_data.get('description', ''),
                    priority=self._parse_priority(
                        goal_data.get('priority', 'medium')),
                    success_criteria=goal_data.get('metrics', []),
                    dependencies=[],  # Поки що не використовуємо
                    estimated_effort=goal_data.get(
                        'estimated_effort', 'medium')
                )
                goals.append(goal)

            # Парсимо дії
            actions = []
            for action_data in data.get('actions', []):
                action = BehaviorAction(
                    action_id=action_data.get('id', ''),
                    name=action_data.get('name', ''),
                    description=action_data.get('description', ''),
                    preconditions=[],  # Поки що не використовуємо
                    effects=[],  # Поки що не використовуємо
                    required_resources=action_data.get('resources_needed', []),
                    risk_level=action_data.get('estimated_effort', 'medium')
                )
                actions.append(action)

            # Парсимо послідовності дій
            action_sequences = []
            for seq_data in data.get('action_sequences', []):
                action_sequences.append(seq_data.get('actions', []))

            # Створюємо модель
            model = BehaviorModel(
                model_id=data.get('model_id', ''),
                project_context=json.dumps(data.get('project_context', {})),
                goals=goals,
                actions=actions,
                action_sequences=action_sequences,
                decision_rules=data.get('decision_rules', {}),
                constraints=data.get('constraints', []),
                created_at=data.get('created_at', datetime.now().isoformat()),
                updated_at=data.get('updated_at', datetime.now().isoformat())
            )

            return model

        except Exception as e:
            print(f"❌ Помилка завантаження моделі поведінки: {e}")
            return None

    def save_model(self, model: BehaviorModel, output_path: Optional[str] = None) -> str:
        """
        Зберігає модель поведінки у JSON файл.

        Args:
            model: Модель поведінки
            output_path: Шлях для збереження файлу (якщо не вказано, генерується автоматично)

        Returns:
            Шлях до збереженого файлу
        """
        # Створюємо директорію для зберігання, якщо її немає
        import os
        os.makedirs(self.storage_path, exist_ok=True)

        # Якщо шлях не вказано, генеруємо його
        if output_path is None:
            output_path = os.path.join(
                self.storage_path, f"{model.model_id}.json")

        # Конвертуємо модель у JSON-сумісний формат
        model_data = {
            "model_id": model.model_id,
            "project_context": json.loads(model.project_context),
            "goals": [
                {
                    "id": goal.goal_id,
                    "description": goal.description,
                    "priority": self._get_priority_name(goal.priority),
                    "metrics": goal.success_criteria,
                    "estimated_effort": goal.estimated_effort
                } for goal in model.goals
            ],
            "actions": [
                {
                    "id": action.action_id,
                    "name": action.name,
                    "description": action.description,
                    "resources_needed": action.required_resources,
                    "estimated_effort": action.risk_level
                } for action in model.actions
            ],
            "action_sequences": [
                {"actions": seq} for seq in model.action_sequences
            ],
            "decision_rules": model.decision_rules,
            "constraints": model.constraints,
            "created_at": model.created_at,
            "updated_at": model.updated_at
        }

        # Зберігаємо JSON
        with open(output_path, 'w', encoding='utf-8') as f:
            json.dump(model_data, f, ensure_ascii=False, indent=2)

        print(f"✅ Модель поведінки збережена: {output_path}")
        return output_path

    def _parse_priority(self, priority_str: str) -> int:
        """Перетворює текстовий пріоритет у числовий."""
        priorities = {
            'low': 3,
            'medium': 5,
            'high': 8,
            'critical': 10
        }
        return priorities.get(priority_str.lower(), 5)

    def _get_priority_name(self, priority_value: int) -> str:
        """Перетворює числовий пріоритет у текстовий."""
        if priority_value <= 3:
            return "low"
        elif priority_value <= 6:
            return "medium"
        elif priority_value <= 9:
            return "high"
        else:
            return "critical"

    async def analyze_model(self, model: BehaviorModel) -> Dict[str, Any]:
        """
        Аналізує модель поведінки та надає рекомендації.

        Args:
            model: Модель поведінки для аналізу

        Returns:
            Результати аналізу та рекомендації
        """
        analysis_prompt = f"""
        Проаналізуйте модель поведінки та надайте рекомендації:
        
        Модель:
        - ID: {model.model_id}
        - Цілі: {[f"{g.goal_id}: {g.description} (пріоритет: {self._get_priority_name(g.priority)})" for g in model.goals]}
        - Дії: {[f"{a.action_id}: {a.name}" for a in model.actions]}
        - Послідовності: {model.action_sequences}
        - Правила: {model.decision_rules}
        - Обмеження: {model.constraints}
        
        Проведіть SWOT-аналіз моделі та надайте рекомендації для покращення.
        Оцініть узгодженість цілей, повноту дій, ефективність послідовностей та покриття правил.
        
        Поверніть результат у форматі JSON:
        {{
            "strengths": ["перевага 1", "перевага 2", ...],
            "weaknesses": ["слабкість 1", "слабкість 2", ...],
            "opportunities": ["можливість 1", "можливість 2", ...],
            "threats": ["загроза 1", "загроза 2", ...],
            "recommendations": [
                {{
                    "area": "goals|actions|sequences|rules",
                    "description": "опис рекомендації",
                    "priority": "high|medium|low"
                }}, 
                ...
            ],
            "alignment_score": 0-100,
            "completeness_score": 0-100,
            "efficiency_score": 0-100
        }}
        """

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": analysis_prompt}],
            task_type="analysis",
            temperature=0.3,
            max_tokens=2500
        )

        try:
            return json.loads(response.choices[0].message.content)
        except (json.JSONDecodeError, KeyError, AttributeError) as e:
            print(f"❌ Помилка аналізу моделі: {e}")
            return {
                "error": "Не вдалося проаналізувати модель",
                "details": str(e)
            }

    async def generate_code_from_model(
        self,
        model: BehaviorModel,
        file_path: str,
        target_area: str,
        existing_code: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Генерує код на основі моделі поведінки.

        Args:
            model: Модель поведінки
            file_path: Шлях до файлу, для якого генерується код
            target_area: Цільова область коду ('component', 'function', 'class', 'module')
            existing_code: Існуючий код (якщо є)

        Returns:
            Згенерований код та метадані
        """
        # Вибираємо відповідні цілі та дії з моделі
        relevant_goals = []
        relevant_actions = []

        for goal in model.goals:
            if any(keyword in goal.description.lower() for keyword in
                   ["код", "реалізація", "програмування", "функціонал", target_area]):
                relevant_goals.append(goal)

        for action in model.actions:
            if any(keyword in action.description.lower() for keyword in
                   ["код", "реалізація", "програмування", "функціонал", target_area]):
                relevant_actions.append(action)

        # Формуємо запит для генерації коду
        generation_prompt = f"""
        Згенеруйте код на основі моделі поведінки:
        
        Файл: {file_path}
        Тип компонента: {target_area}
        
        Цілі:
        {[f"- {g.description} (пріоритет: {self._get_priority_name(g.priority)})" for g in relevant_goals]}
        
        Дії:
        {[f"- {a.name}: {a.description}" for a in relevant_actions]}
        
        Правила:
        {[f"- {k}: {v}" for k, v in model.decision_rules.items()]}
        
        Обмеження:
        {[f"- {c}" for c in model.constraints]}
        """

        # Додаємо існуючий код, якщо він є
        if existing_code:
            generation_prompt += f"""
        Існуючий код:
```python
{existing_code}
```
            """

        generation_prompt += """
        Згенеруйте Python код, який:
        1. Відповідає цілям та діям з моделі
        2. Дотримується обмежень
        3. Слідує правилам
        """

        if existing_code:
            generation_prompt += "4. Інтегрується з існуючим кодом"
        else:
            generation_prompt += "4. Має добру структуру та документацію"

        generation_prompt += """
        
        Поверніть відповідь у форматі JSON:
        {
            "code": "згенерований код",
            "description": "опис коду та його призначення",
            "usage_example": "приклад використання",
            "tests": [
                "тест 1",
                "тест 2"
            ]
        }
        """

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": generation_prompt}],
            task_type="code_generation",
            temperature=0.2,
            max_tokens=4000
        )

        try:
            result = json.loads(response.choices[0].message.content)
            return result
        except (json.JSONDecodeError, KeyError, AttributeError) as e:
            print(f"❌ Помилка генерації коду: {e}")
            # Повертаємо хоча б сам код, навіть якщо формат не JSON
            return {
                "code": response.choices[0].message.content,
                "description": "Згенерований код (формат JSON не розпізнано)",
                "usage_example": "",
                "tests": []
            }

    async def generate_cli_integration(self, model: BehaviorModel) -> Dict[str, Any]:
        """
        Генерує код для інтеграції моделі поведінки з CLI.

        Args:
            model: Модель поведінки

        Returns:
            Згенерований код та метадані
        """
        # Вибираємо цілі та дії, пов'язані з CLI
        cli_goals = [goal for goal in model.goals if any(keyword in goal.description.lower()
                                                         for keyword in ["cli", "командний рядок", "інтерфейс", "користувач"])]

        cli_actions = [action for action in model.actions if any(keyword in action.description.lower()
                                                                 for keyword in ["cli", "командний рядок", "інтерфейс", "користувач"])]

        # Формуємо запит для генерації коду CLI
        cli_prompt = f"""
        Згенеруйте код для інтеграції моделі поведінки з CLI:
        
        Модель поведінки: {model.model_id}
        
        Цілі CLI:
        {[f"- {g.description}" for g in cli_goals]}
        
        Дії CLI:
        {[f"- {a.name}: {a.description}" for a in cli_actions]}
        
        Згенеруйте Python код для CLI з використанням argparse або click, який:
        1. Дозволяє користувачу взаємодіяти з моделлю поведінки
        2. Підтримує команди для завантаження, аналізу та застосування моделі
        3. Має зручний та інформативний інтерфейс
        4. Включає належну обробку помилок та допомогу
        
        Код повинен бути готовим до інтеграції з існуючою CLI системою MCP сервера.
        
        Поверніть відповідь у форматі JSON:
        {{
            "code": "згенерований код CLI",
            "description": "опис CLI інтеграції",
            "usage_examples": [
                "приклад команди 1",
                "приклад команди 2"
            ],
            "required_imports": [
                "import 1",
                "import 2"
            ]
        }}
        """

        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": cli_prompt}],
            task_type="code_generation",
            temperature=0.3,
            max_tokens=3000
        )

        try:
            result = json.loads(response.choices[0].message.content)
            return result
        except (json.JSONDecodeError, KeyError, AttributeError) as e:
            print(f"❌ Помилка генерації CLI коду: {e}")
            return {
                "code": response.choices[0].message.content,
                "description": "Згенерований CLI код (формат JSON не розпізнано)",
                "usage_examples": [],
                "required_imports": []
            }

    async def apply_model_to_file(
        self,
        model: BehaviorModel,
        file_path: str,
        change_type: str = "enhancement"  # "enhancement", "refactoring", "bugfix"
    ) -> Dict[str, Any]:
        """
        Застосовує модель поведінки до файлу, створюючи конкретні зміни коду.

        Args:
            model: Модель поведінки
            file_path: Шлях до файлу, який потрібно змінити
            change_type: Тип змін ("enhancement", "refactoring", "bugfix")

        Returns:
            Інформація про застосовані зміни
        """
        try:
            # Читаємо вміст файлу
            with open(file_path, 'r', encoding='utf-8') as f:
                file_content = f.read()

            # Визначаємо відповідні цілі та дії
            if change_type == "enhancement":
                relevant_keywords = ["покращення",
                                     "додати", "розширити", "feature"]
            elif change_type == "refactoring":
                relevant_keywords = ["рефакторинг",
                                     "чистий код", "оптимізація", "структура"]
            elif change_type == "bugfix":
                relevant_keywords = ["помилка", "баг", "виправлення", "bug"]
            else:
                relevant_keywords = ["код", "імплементація"]

            relevant_goals = [goal for goal in model.goals if any(keyword in goal.description.lower()
                                                                  for keyword in relevant_keywords)]

            relevant_actions = [action for action in model.actions if any(keyword in action.description.lower()
                                                                          for keyword in relevant_keywords)]

            # Створюємо запит для модифікації коду
            modification_prompt = f"""
            Застосуйте модель поведінки до файлу:
            
            Файл: {file_path}
            Тип зміни: {change_type}
            
            Поточний код:
            ```python
            {file_content}
            ```
            
            Цілі для {change_type}:
            {[f"- {g.description}" for g in relevant_goals]}
            
            Дії для {change_type}:
            {[f"- {a.name}: {a.description}" for a in relevant_actions]}
            
            Правила:
            {[f"- {k}: {v}" for k, v in model.decision_rules.items()]}
            
            На основі моделі поведінки, виконайте {change_type} цього файлу.
            Поверніть результат у форматі JSON:
            {{
                "modified_code": "змінений код файлу",
                "changes": [
                    {{
                        "type": "add|modify|remove",
                        "description": "опис зміни",
                        "line_start": 123,
                        "line_end": 145
                    }},
                    ...
                ],
                "explanation": "пояснення зроблених змін",
                "quality_improvement": "як ці зміни покращують якість коду"
            }}
            """

            response = await self.client.smart_completion(
                messages=[{"role": "user", "content": modification_prompt}],
                task_type="code_modification",
                temperature=0.2,
                max_tokens=4000
            )

            try:
                result = json.loads(response.choices[0].message.content)

                # Зберігаємо резервну копію файлу
                import os
                import shutil
                backup_path = f"{file_path}.bak"
                shutil.copy2(file_path, backup_path)

                # Записуємо змінений код
                with open(file_path, 'w', encoding='utf-8') as f:
                    f.write(result["modified_code"])

                print(
                    f"✅ Файл {file_path} успішно оновлено згідно з моделлю поведінки")
                print(f"✅ Створено резервну копію: {backup_path}")

                result["success"] = True
                result["backup_path"] = backup_path
                return result

            except (json.JSONDecodeError, KeyError) as e:
                print(f"❌ Помилка обробки відповіді: {e}")
                return {
                    "success": False,
                    "error": "Формат відповіді не розпізнано",
                    "raw_response": response.choices[0].message.content
                }

        except Exception as e:
            print(f"❌ Помилка застосування моделі до файлу: {e}")
            return {
                "success": False,
                "error": str(e)
            }
