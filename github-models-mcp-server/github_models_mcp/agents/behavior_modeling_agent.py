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
        self.client = github_client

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
