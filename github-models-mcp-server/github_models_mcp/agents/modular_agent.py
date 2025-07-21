"""
Модульний агент що використовує систему компонентів.

Цей агент може динамічно підключати різні компоненти
для розширення своїх можливостей.
"""

import asyncio
from dataclasses import dataclass, field
from enum import Enum
from typing import Any

from ..components.base import (
    BaseComponent,
    ComponentPriority,
    ComponentType,
)
from ..config.settings import Settings
from ..models.github_models import GitHubModelsClient
from ..utils.logger import Logger


class AgentCapability(Enum):
    """Можливості агента."""
    MULTIMODAL = "multimodal"
    REASONING = "reasoning"
    ANALYSIS = "analysis"
    MEMORY = "memory"
    TOOLS = "tools"
    PLANNING = "planning"
    LEARNING = "learning"


@dataclass
class AgentTask:
    """Завдання для агента."""
    id: str
    description: str
    input_data: Any
    required_capabilities: list[AgentCapability]
    optional_capabilities: list[AgentCapability] = field(default_factory=list)
    parameters: dict[str, Any] = field(default_factory=dict)
    priority: ComponentPriority = ComponentPriority.NORMAL
    timeout: float = 300.0


@dataclass
class AgentResponse:
    """Відповідь агента."""
    task_id: str
    success: bool
    result: Any = None
    error: str | None = None
    components_used: list[str] = field(default_factory=list)
    execution_time: float = 0.0
    metadata: dict[str, Any] = field(default_factory=dict)


class ModularAgent:
    """
    Модульний агент з підключаємими компонентами.

    Основні принципи:
    - Композиція замість наслідування
    - Динамічне підключення компонентів
    - Автоматичний роутинг завдань до компонентів
    - Координація між компонентами
    """

    def __init__(
        self,
        name: str,
        client: GitHubModelsClient,
        settings: Settings,
        logger: Logger | None = None
    ):
        self.name = name
        self.client = client
        self.settings = settings
        self.logger = logger

        # Підключені компоненти
        self.components: dict[ComponentType, BaseComponent] = {}
        self.component_instances: dict[str, BaseComponent] = {}

        # Можливості агента
        self.capabilities: dict[AgentCapability, ComponentType] = {}

        # Історія виконання
        self.execution_history: list[AgentResponse] = []

        # Стан агента
        self.is_initialized = False
        self.active_tasks: dict[str, AgentTask] = {}

        # Метрики
        self.total_tasks = 0
        self.successful_tasks = 0
        self.failed_tasks = 0

    async def initialize(self) -> None:
        """Ініціалізація агента та всіх компонентів."""
        if self.is_initialized:
            return

        # Ініціалізація всіх підключених компонентів
        for component in self.components.values():
            await component.initialize()

        self.is_initialized = True

        if self.logger:
            self.logger.info(
                f"Модульний агент '{self.name}' ініціалізовано з {len(self.components)} компонентами")

    def add_component(self, component: BaseComponent) -> None:
        """Додавання компонента до агента."""
        # Реєстрація компонента
        self.components[component.component_type] = component
        self.component_instances[component.name] = component

        # Налаштування компонента
        component.client = self.client
        component.settings = self.settings
        component.logger = self.logger

        # Оновлення можливостей
        self._update_capabilities()

        if self.logger:
            self.logger.info(
                f"Додано компонент '{component.name}' типу {component.component_type.value}")

    def remove_component(self, component_type: ComponentType) -> None:
        """Видалення компонента з агента."""
        if component_type in self.components:
            component = self.components[component_type]

            # Очищення ресурсів
            asyncio.create_task(component.cleanup())

            # Видалення з реєстрів
            del self.components[component_type]
            if component.name in self.component_instances:
                del self.component_instances[component.name]

            # Оновлення можливостей
            self._update_capabilities()

            if self.logger:
                self.logger.info(f"Видалено компонент '{component.name}'")

    def _update_capabilities(self) -> None:
        """Оновлення можливостей агента."""
        self.capabilities.clear()

        # Мапінг компонентів на можливості
        capability_mapping = {
            ComponentType.MULTIMODAL: AgentCapability.MULTIMODAL,
            ComponentType.REASONING: AgentCapability.REASONING,
            ComponentType.ANALYSIS: AgentCapability.ANALYSIS,
            ComponentType.MEMORY: AgentCapability.MEMORY,
            ComponentType.TOOL: AgentCapability.TOOLS,
        }

        for component_type, _component in self.components.items():
            if component_type in capability_mapping:
                capability = capability_mapping[component_type]
                self.capabilities[capability] = component_type

    async def execute_task(self, task: AgentTask) -> AgentResponse:
        """Виконання завдання."""
        if not self.is_initialized:
            await self.initialize()

        start_time = asyncio.get_event_loop().time()
        self.active_tasks[task.id] = task

        try:
            # Перевірка наявності необхідних компонентів
            missing_capabilities = self._check_required_capabilities(task)
            if missing_capabilities:
                return AgentResponse(
                    task_id=task.id,
                    success=False,
                    error=f"Відсутні необхідні можливості: {missing_capabilities}"
                )

            # Планування виконання
            execution_plan = await self._plan_execution(task)

            # Виконання плану
            result = await self._execute_plan(task, execution_plan)

            execution_time = asyncio.get_event_loop().time() - start_time

            # Створення відповіді
            response = AgentResponse(
                task_id=task.id,
                success=result.get('success', False),
                result=result.get('data'),
                error=result.get('error'),
                components_used=result.get('components_used', []),
                execution_time=execution_time,
                metadata={
                    'execution_plan': execution_plan,
                    'task_description': task.description
                }
            )

            # Оновлення метрик
            self.total_tasks += 1
            if response.success:
                self.successful_tasks += 1
            else:
                self.failed_tasks += 1

            # Збереження в історію
            self.execution_history.append(response)

            # Збереження в пам'ять (якщо є компонент пам'яті)
            await self._save_to_memory(task, response)

            return response

        except Exception as e:
            execution_time = asyncio.get_event_loop().time() - start_time
            self.failed_tasks += 1

            return AgentResponse(
                task_id=task.id,
                success=False,
                error=f"Помилка виконання завдання: {str(e)}",
                execution_time=execution_time
            )

        finally:
            if task.id in self.active_tasks:
                del self.active_tasks[task.id]

    def _check_required_capabilities(self, task: AgentTask) -> list[AgentCapability]:
        """Перевірка наявності необхідних можливостей."""
        missing = []

        for capability in task.required_capabilities:
            if capability not in self.capabilities:
                missing.append(capability)

        return missing

    async def _plan_execution(self, task: AgentTask) -> list[dict[str, Any]]:
        """Планування виконання завдання."""
        plan = []

        # Простий планувальник - виконує компоненти в порядку пріоритету
        capabilities_to_use = task.required_capabilities + task.optional_capabilities

        # Сортування за пріоритетом
        priority_order = {
            AgentCapability.MEMORY: 1,      # Спочатку завантажуємо контекст з пам'яті
            AgentCapability.MULTIMODAL: 2,  # Обробляємо мультимодальний контент
            AgentCapability.ANALYSIS: 3,    # Аналізуємо дані
            AgentCapability.REASONING: 4,   # Міркуємо над проблемою
            AgentCapability.TOOLS: 5,       # Використовуємо інструменти
        }

        sorted_capabilities = sorted(
            capabilities_to_use,
            key=lambda x: priority_order.get(x, 99)
        )

        for capability in sorted_capabilities:
            if capability in self.capabilities:
                component_type = self.capabilities[capability]
                component = self.components[component_type]

                plan.append({
                    'component': component.name,
                    'component_type': component_type.value,
                    'capability': capability.value,
                    'priority': priority_order.get(capability, 99)
                })

        return plan

    async def _execute_plan(self, task: AgentTask, plan: list[dict[str, Any]]) -> dict[str, Any]:
        """Виконання плану."""
        results = {}
        components_used = []
        accumulated_data = task.input_data

        for step in plan:
            component_name = step['component']
            component = self.component_instances[component_name]

            try:
                # Підготовка параметрів для компонента
                component_params = await self._prepare_component_params(
                    component, task, accumulated_data
                )

                # Виконання компонента
                result = await component.execute(**component_params)

                if result.success:
                    results[component_name] = result
                    components_used.append(component_name)

                    # Передача результату наступному компоненту
                    accumulated_data = self._merge_data(
                        accumulated_data, result.data)

                    if self.logger:
                        self.logger.info(
                            f"Компонент '{component_name}' виконано успішно")
                else:
                    if self.logger:
                        self.logger.warning(
                            f"Компонент '{component_name}' завершився з помилкою: {result.error}")

                    # Якщо це критичний компонент, зупиняємо виконання
                    if step['capability'] in [cap.value for cap in task.required_capabilities]:
                        return {
                            'success': False,
                            'error': f"Критичний компонент '{component_name}' не виконався: {result.error}",
                            'components_used': components_used,
                            'partial_results': results
                        }

            except Exception as e:
                if self.logger:
                    self.logger.error(
                        f"Помилка виконання компонента '{component_name}': {e}")

                return {
                    'success': False,
                    'error': f"Помилка в компоненті '{component_name}': {str(e)}",
                    'components_used': components_used,
                    'partial_results': results
                }

        return {
            'success': True,
            'data': accumulated_data,
            'components_used': components_used,
            'detailed_results': results
        }

    async def _prepare_component_params(
        self,
        component: BaseComponent,
        task: AgentTask,
        data: Any
    ) -> Any:
        """Підготовка параметрів для компонента."""
        base_params = {
            'task_description': task.description,
            'input_data': data,
            'task_parameters': task.parameters
        }

        # Специфічні параметри для різних типів компонентів
        if component.component_type == ComponentType.MULTIMODAL:
            from ..components.multimodal import ContentItem, MultimodalRequest, ContentType

            # Конвертуємо дані в MultimodalRequest
            if isinstance(data, str):
                content_items = [ContentItem(
                    content_type=ContentType.TEXT,
                    data=data,
                    metadata={}
                )]
            else:
                # Припускаємо що дані вже підготовлені
                content_items = data.get('content_items', [])

            base_params = MultimodalRequest(
                content_items=content_items,
                task=task.description,
                parameters=task.parameters
            )

        elif component.component_type == ComponentType.REASONING:
            from ..components.reasoning import ReasoningRequest, ReasoningType

            reasoning_type = ReasoningType(
                task.parameters.get('reasoning_type', 'logical'))

            base_params = ReasoningRequest(
                problem=task.description,
                reasoning_type=reasoning_type,
                context=str(data) if data else None,
                parameters=task.parameters
            )

        elif component.component_type == ComponentType.ANALYSIS:
            from ..components.analysis import AnalysisRequest, AnalysisType

            analysis_type = AnalysisType(
                task.parameters.get('analysis_type', 'code'))

            base_params = AnalysisRequest(
                content=str(data) if data else task.description,
                analysis_type=analysis_type,
                parameters=task.parameters
            )

        elif component.component_type == ComponentType.MEMORY:
            # Для пам'яті передаємо дію та параметри
            action = task.parameters.get('memory_action', 'search')
            memory_params = task.parameters.copy()
            memory_params['query'] = task.description

            base_params = {
                'action': action,
                **memory_params
            }

        elif component.component_type == ComponentType.TOOL:
            from ..components.tools import ToolRequest, ToolType

            tool_type = ToolType(task.parameters.get('tool_type', 'command'))
            action = task.parameters.get('tool_action', 'execute')

            base_params = ToolRequest(
                tool_type=tool_type,
                action=action,
                parameters=task.parameters
            )

        return base_params

    def _merge_data(self, data1: Any, data2: Any) -> Any:
        """Об'єднання даних з різних компонентів."""
        if isinstance(data1, dict) and isinstance(data2, dict):
            merged = data1.copy()
            merged.update(data2)
            return merged
        elif isinstance(data1, list) and isinstance(data2, list):
            return data1 + data2
        elif data2 is not None:
            return data2
        else:
            return data1

    async def _save_to_memory(self, task: AgentTask, response: AgentResponse) -> None:
        """Збереження результату в пам'ять."""
        if ComponentType.MEMORY in self.components:
            memory_component = self.components[ComponentType.MEMORY]

            try:
                await memory_component.execute(
                    action="store",
                    content=f"Task: {task.description}\nResult: {response.result}",
                    metadata={
                        'task_id': task.id,
                        'success': response.success,
                        'components_used': response.components_used,
                        'execution_time': response.execution_time
                    },
                    importance=0.8 if response.success else 0.3,
                    tags=['task_execution', 'agent_memory']
                )
            except Exception as e:
                if self.logger:
                    self.logger.warning(f"Не вдалося зберегти в пам'ять: {e}")

    def get_capabilities(self) -> list[AgentCapability]:
        """Отримання списку можливостей агента."""
        return list(self.capabilities.keys())

    def has_capability(self, capability: AgentCapability) -> bool:
        """Перевірка наявності можливості."""
        return capability in self.capabilities

    def get_component(self, component_type: ComponentType) -> BaseComponent | None:
        """Отримання компонента за типом."""
        return self.components.get(component_type)

    def get_stats(self) -> dict[str, Any]:
        """Статистика агента."""
        component_stats = {}
        for name, component in self.component_instances.items():
            component_stats[name] = component.get_metrics()

        return {
            'name': self.name,
            'total_tasks': self.total_tasks,
            'successful_tasks': self.successful_tasks,
            'failed_tasks': self.failed_tasks,
            'success_rate': self.successful_tasks / max(self.total_tasks, 1),
            'active_tasks': len(self.active_tasks),
            'capabilities': [cap.value for cap in self.capabilities.keys()],
            'components': list(self.component_instances.keys()),
            'component_stats': component_stats,
            'is_initialized': self.is_initialized
        }

    async def cleanup(self) -> None:
        """Очищення ресурсів агента."""
        # Очищення всіх компонентів
        for component in self.components.values():
            await component.cleanup()

        # Очищення стану
        self.components.clear()
        self.component_instances.clear()
        self.capabilities.clear()
        self.active_tasks.clear()
        self.execution_history.clear()

        self.is_initialized = False

        if self.logger:
            self.logger.info(f"Агент '{self.name}' очищено")
