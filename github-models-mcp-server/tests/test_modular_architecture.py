"""
Тести для модульної архітектури агентів.
"""

import pytest

from github_models_mcp.agents.modular_agent import (
    AgentCapability,
    AgentTask,
    ModularAgent,
)
from github_models_mcp.agents.specialist_agents import AgentFactory
from github_models_mcp.components.base import ComponentType
from github_models_mcp.config.settings import Settings
from github_models_mcp.models.github_models import GitHubModelsClient
from github_models_mcp.utils.logger import Logger


class TestModularArchitecture:
    """Тести для модульної архітектури."""

    def test_modular_agent_creation(self):
        """Тест створення модульного агента."""
        client = GitHubModelsClient("test_token")
        settings = Settings()
        logger = Logger("test")

        agent = ModularAgent("TestAgent", client, settings, logger)

        assert agent.name == "TestAgent"
        assert agent.client == client
        assert agent.settings == settings
        assert agent.logger == logger
        assert len(agent.components) == 0
        assert len(agent.capabilities) == 0

    def test_agent_factory_content_analyst(self):
        """Тест створення агента-аналітика контенту."""
        client = GitHubModelsClient("test_token")
        settings = Settings()
        logger = Logger("test")

        agent = AgentFactory.create_content_analyst(client, settings, logger)

        assert agent.name == "ContentAnalyst"
        assert len(agent.components) > 0
        assert AgentCapability.MULTIMODAL in agent.get_capabilities()
        assert AgentCapability.ANALYSIS in agent.get_capabilities()

    def test_agent_factory_universal(self):
        """Тест створення універсального агента."""
        client = GitHubModelsClient("test_token")
        settings = Settings()
        logger = Logger("test")

        agent = AgentFactory.create_universal_agent(client, settings, logger)

        assert agent.name == "UniversalAgent"
        assert len(agent.components) == 5  # Всі компоненти
        capabilities = agent.get_capabilities()
        assert AgentCapability.MULTIMODAL in capabilities
        assert AgentCapability.REASONING in capabilities
        assert AgentCapability.ANALYSIS in capabilities
        assert AgentCapability.MEMORY in capabilities
        assert AgentCapability.TOOLS in capabilities

    def test_custom_agent_creation(self):
        """Тест створення кастомного агента."""
        client = GitHubModelsClient("test_token")
        settings = Settings()
        logger = Logger("test")

        agent = AgentFactory.create_custom_agent(
            name="CustomAgent",
            components=["analysis", "memory"],
            client=client,
            settings=settings,
            logger=logger
        )

        assert agent.name == "CustomAgent"
        capabilities = agent.get_capabilities()
        assert AgentCapability.ANALYSIS in capabilities
        assert AgentCapability.MEMORY in capabilities
        assert AgentCapability.MULTIMODAL not in capabilities

    def test_agent_task_creation(self):
        """Тест створення завдання для агента."""
        task = AgentTask(
            id="test_task",
            description="Test task description",
            input_data="test data",
            required_capabilities=[AgentCapability.ANALYSIS]
        )

        assert task.id == "test_task"
        assert task.description == "Test task description"
        assert task.input_data == "test data"
        assert AgentCapability.ANALYSIS in task.required_capabilities

    @pytest.mark.asyncio
    async def test_agent_initialization(self):
        """Тест ініціалізації агента."""
        client = GitHubModelsClient("test_token")
        settings = Settings()
        logger = Logger("test")

        agent = AgentFactory.create_content_analyst(client, settings, logger)

        # Перевіряємо що агент не ініціалізований
        assert not agent.is_initialized

        # Ініціалізуємо агент
        await agent.initialize()

        # Перевіряємо що агент ініціалізований
        assert agent.is_initialized

    @pytest.mark.asyncio
    async def test_component_addition_removal(self):
        """Тест додавання та видалення компонентів."""
        client = GitHubModelsClient("test_token")
        settings = Settings()
        logger = Logger("test")

        agent = ModularAgent("TestAgent", client, settings, logger)

        # Створюємо мок компонент
        from github_models_mcp.components.analysis import AnalysisComponent
        component = AnalysisComponent()

        # Додаємо компонент
        agent.add_component(component)

        assert ComponentType.ANALYSIS in agent.components
        assert AgentCapability.ANALYSIS in agent.get_capabilities()

        # Видаляємо компонент
        agent.remove_component(ComponentType.ANALYSIS)

        assert ComponentType.ANALYSIS not in agent.components
        assert AgentCapability.ANALYSIS not in agent.get_capabilities()

    def test_agent_stats(self):
        """Тест статистики агента."""
        client = GitHubModelsClient("test_token")
        settings = Settings()
        logger = Logger("test")

        agent = AgentFactory.create_universal_agent(client, settings, logger)
        stats = agent.get_stats()

        assert "name" in stats
        assert "total_tasks" in stats
        assert "successful_tasks" in stats
        assert "failed_tasks" in stats
        assert "success_rate" in stats
        assert "capabilities" in stats
        assert "components" in stats
        assert stats["name"] == "UniversalAgent"
        assert stats["total_tasks"] == 0
        assert stats["success_rate"] == 0.0

    @pytest.mark.asyncio
    async def test_agent_cleanup(self):
        """Тест очищення ресурсів агента."""
        client = GitHubModelsClient("test_token")
        settings = Settings()
        logger = Logger("test")

        agent = AgentFactory.create_content_analyst(client, settings, logger)
        await agent.initialize()

        assert agent.is_initialized
        assert len(agent.components) > 0

        # Очищення ресурсів
        await agent.cleanup()

        assert not agent.is_initialized
        assert len(agent.components) == 0
        assert len(agent.capabilities) == 0


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
