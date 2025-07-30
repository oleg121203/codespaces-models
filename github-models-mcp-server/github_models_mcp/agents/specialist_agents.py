"""
Агенти-спеціалісти з різними компонентними конфігураціями.

Кожен агент оптимізований для конкретних типів завдань.
"""

from typing import Any

from ..components.analysis import AnalysisComponent
from ..components.memory import MemoryComponent

# Імпорт компонентів
from ..components.multimodal import MultimodalComponent
from ..components.reasoning import ReasoningComponent
from ..components.tools import ToolComponent
from ..config.settings import Settings
from ..models.github_models import GitHubModelsClient
from ..utils.logger import Logger
from .modular_agent import AgentCapability, AgentResponse, AgentTask, ModularAgent


class ContentAnalystAgent(ModularAgent):
    """
    Агент-аналітик контенту.

    Спеціалізується на аналізі різних типів контенту:
    - Тексту та документів
    - Коду та архітектури
    - Мультимедійного контенту
    """

    def __init__(self, client: GitHubModelsClient, settings: Settings, logger: Logger | None = None):
        super().__init__("ContentAnalyst", client, settings, logger)

        # Додаємо компоненти для аналізу контенту
        self.add_component(MultimodalComponent())
        self.add_component(AnalysisComponent())
        self.add_component(MemoryComponent())

    async def analyze_document(self, content: str, analysis_types: list[str] | None = None) -> AgentResponse:
        """Аналіз документа."""
        if analysis_types is None:
            analysis_types = ["text", "structure", "semantic"]

        task = AgentTask(
            id=f"doc_analysis_{id(content)}",
            description=f"Аналіз документа: {content[:100]}...",
            input_data=content,
            required_capabilities=[AgentCapability.ANALYSIS],
            optional_capabilities=[AgentCapability.MEMORY],
            parameters={
                'analysis_types': analysis_types,
                'detailed_report': True
            }
        )

        return await self.execute_task(task)

    async def analyze_code(self, code: str, language: str = "python") -> AgentResponse:
        """Аналіз коду."""
        task = AgentTask(
            id=f"code_analysis_{id(code)}",
            description=f"Аналіз коду мовою {language}",
            input_data=code,
            required_capabilities=[AgentCapability.ANALYSIS],
            optional_capabilities=[AgentCapability.MEMORY],
            parameters={
                'analysis_type': 'code',
                'language': language,
                'include_metrics': True,
                'security_check': True
            }
        )

        return await self.execute_task(task)


class UniversalAgent(ModularAgent):
    """
    Універсальний агент.

    Включає всі доступні компоненти для максимальної гнучкості:
    - Мультимодальність
    - Мислення
    - Аналіз
    - Пам'ять
    - Інструменти
    """

    def __init__(self, client: GitHubModelsClient, settings: Settings, logger: Logger | None = None):
        super().__init__("UniversalAgent", client, settings, logger)

        # Додаємо всі компоненти
        self.add_component(MultimodalComponent())
        self.add_component(ReasoningComponent())
        self.add_component(AnalysisComponent())
        self.add_component(MemoryComponent())
        self.add_component(ToolComponent())

    async def handle_complex_request(self, request: str, context: dict[str, Any] | None = None) -> AgentResponse:
        """Обробка складного запиту з використанням всіх компонентів."""
        # Автоматичне визначення необхідних можливостей
        required_caps = [AgentCapability.REASONING, AgentCapability.ANALYSIS]
        optional_caps = [AgentCapability.MULTIMODAL,
                         AgentCapability.MEMORY, AgentCapability.TOOLS]

        # Додаткова логіка для визначення потрібних компонентів
        if any(keyword in request.lower() for keyword in ['image', 'photo', 'video', 'audio']):
            required_caps.append(AgentCapability.MULTIMODAL)

        if any(keyword in request.lower() for keyword in ['run', 'execute', 'command', 'file']):
            required_caps.append(AgentCapability.TOOLS)

        task = AgentTask(
            id=f"complex_{id(request)}",
            description=request,
            input_data=context or {},
            required_capabilities=required_caps,
            optional_capabilities=optional_caps,
            parameters={
                'comprehensive_analysis': True,
                'use_memory': True,
                'reasoning_type': 'systematic'
            }
        )

        return await self.execute_task(task)

    async def learn_from_interaction(self, interaction_data: dict[str, Any]) -> AgentResponse:
        """Навчання з взаємодії."""
        task = AgentTask(
            id=f"learning_{id(interaction_data)}",
            description="Навчання з взаємодії",
            input_data=interaction_data,
            required_capabilities=[
                AgentCapability.MEMORY, AgentCapability.ANALYSIS],
            optional_capabilities=[AgentCapability.REASONING],
            parameters={
                'memory_action': 'store',
                'analysis_type': 'pattern',
                'importance': 0.9,
                'extract_insights': True
            }
        )

        return await self.execute_task(task)


class AgentFactory:
    """Фабрика для створення агентів."""

    @staticmethod
    def create_content_analyst(client: GitHubModelsClient, settings: Settings, logger: Logger | None = None) -> ContentAnalystAgent:
        """Створення агента-аналітика контенту."""
        return ContentAnalystAgent(client, settings, logger)

    @staticmethod
    def create_universal_agent(client: GitHubModelsClient, settings: Settings, logger: Logger | None = None) -> UniversalAgent:
        """Створення універсального агента."""
        return UniversalAgent(client, settings, logger)

    @staticmethod
    def create_custom_agent(
        name: str,
        components: list[str],
        client: GitHubModelsClient,
        settings: Settings,
        logger: Logger | None = None
    ) -> ModularAgent:
        """Створення користувацького агента з вказаними компонентами."""
        agent = ModularAgent(name, client, settings, logger)

        # Мапінг назв компонентів
        component_mapping = {
            'multimodal': lambda: MultimodalComponent(),
            'reasoning': lambda: ReasoningComponent(),
            'analysis': lambda: AnalysisComponent(),
            'memory': lambda: MemoryComponent(),
            'tools': lambda: ToolComponent(),
        }

        # Додавання вказаних компонентів
        for component_name in components:
            if component_name in component_mapping:
                component = component_mapping[component_name]()
                agent.add_component(component)

        return agent
