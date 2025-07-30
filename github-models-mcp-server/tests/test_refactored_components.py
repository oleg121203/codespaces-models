"""
Тести для рефакторених компонентів GitHub Models MCP Server
"""

import os
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

# Імпорти з нашого пакету
from github_models_mcp.config.settings import Settings, get_settings
from github_models_mcp.models.client_factory import ModelClientFactory
from github_models_mcp.models.github_models import GitHubModelsClient
from github_models_mcp.utils.logger import Logger, setup_logging


class TestSettings:
    """Тести для системи конфігурації."""

    def test_settings_creation(self):
        """Тест створення налаштувань."""
        settings = Settings()
        assert settings.server.name == "github-models-mcp-server"
        assert settings.server.port == 8000
        assert settings.models.default_model == "gpt-4o-mini"
        assert settings.log_level == "INFO"

    def test_settings_with_custom_values(self):
        """Тест створення налаштувань з користувацькими значеннями."""
        settings = Settings(
            github_token="test_token",
            log_level="DEBUG"
        )
        assert settings.github_token == "test_token"
        assert settings.log_level == "DEBUG"

    def test_get_settings_cache(self):
        """Тест кешування налаштувань."""
        settings1 = get_settings()
        settings2 = get_settings()
        assert settings1 is settings2


class TestLogger:
    """Тести для системи логування."""

    def test_logger_creation(self):
        """Тест створення логера."""
        logger = Logger("test_logger")
        assert logger.name == "test_logger"
        assert logger._logger is not None

    def test_setup_logging(self):
        """Тест налаштування логування."""
        logger = setup_logging("DEBUG")
        assert logger.level == "DEBUG"
        assert logger.name == "github-models-mcp"


class TestModelClientFactory:
    """Тести для фабрики клієнтів."""

    def test_factory_creation(self):
        """Тест створення фабрики."""
        factory = ModelClientFactory()
        assert factory.settings is not None
        assert factory._clients == {}

    @patch.dict(os.environ, {"GITHUB_TOKEN": "test_token"})
    def test_create_github_client(self):
        """Тест створення GitHub клієнта."""
        factory = ModelClientFactory()

        with patch('github_models_mcp.models.github_models.GitHubModelsClient') as mock_client:
            factory.create_github_client()
            mock_client.assert_called_once_with("test_token")

    def test_get_client_for_model(self):
        """Тест отримання клієнта для моделі."""
        factory = ModelClientFactory()

        with patch.object(factory, 'create_github_client') as mock_create:
            factory.get_client_for_model("gpt-4o")
            mock_create.assert_called_once()

    def test_get_available_models(self):
        """Тест отримання доступних моделей."""
        factory = ModelClientFactory()
        models = factory.get_available_models()
        assert isinstance(models, dict)
        assert "gpt-4o-mini" in models


class TestGitHubModelsClient:
    """Тести для GitHub Models клієнта."""

    def test_client_creation_with_token(self):
        """Тест створення клієнта з токеном."""
        client = GitHubModelsClient("test_token")
        assert client.token == "test_token"
        assert client._request_count == 0
        assert client._error_count == 0

    def test_client_creation_without_token(self):
        """Тест створення клієнта без токена."""
        with patch.dict(os.environ, {}, clear=True):
            with pytest.raises(ValueError, match="GitHub токен не знайдено"):
                GitHubModelsClient()

    def test_get_model_for_task(self):
        """Тест вибору моделі для завдання."""
        client = GitHubModelsClient("test_token")

        # Легкі завдання
        assert client.get_model_for_task("light_analysis") == "gpt-4o-mini"
        assert client.get_model_for_task("filtering") == "gpt-4o-mini"

        # Складні завдання
        assert client.get_model_for_task("deep_analysis") == "gpt-4o"
        assert client.get_model_for_task("code_generation") == "gpt-4o"

        # Reasoning завдання
        assert client.get_model_for_task("reasoning") == "o1-preview"
        assert client.get_model_for_task("logic_analysis") == "o1-mini"

        # Невідоме завдання
        assert client.get_model_for_task("unknown_task") == "gpt-4o-mini"

    def test_get_available_models(self):
        """Тест отримання доступних моделей."""
        client = GitHubModelsClient("test_token")
        models = client.get_available_models()
        assert isinstance(models, dict)
        assert "gpt-4o-mini" in models

    def test_get_stats(self):
        """Тест отримання статистики."""
        client = GitHubModelsClient("test_token")
        stats = client.get_stats()

        assert "request_count" in stats
        assert "error_count" in stats
        assert "error_rate" in stats
        assert "uptime_seconds" in stats
        assert "requests_per_second" in stats

        assert stats["request_count"] == 0
        assert stats["error_count"] == 0

    @pytest.mark.asyncio
    @patch('github_models_mcp.models.github_models._get_openai_client')
    async def test_chat_completion_success(self, mock_get_client):
        """Тест успішного chat completion."""
        # Мокаємо OpenAI клієнт
        mock_response = MagicMock()
        mock_response.choices = [MagicMock()]
        mock_response.choices[0].message.role = "assistant"
        mock_response.choices[0].message.content = "Test response"
        mock_response.choices[0].message.tool_calls = None
        mock_response.choices[0].finish_reason = "stop"
        mock_response.choices[0].index = 0
        mock_response.usage.prompt_tokens = 10
        mock_response.usage.completion_tokens = 5
        mock_response.usage.total_tokens = 15
        mock_response.model = "gpt-4o-mini"
        mock_response.id = "test_id"
        mock_response.created = 1234567890

        mock_client = AsyncMock()
        mock_client.chat.completions.create.return_value = mock_response
        mock_get_client.return_value = mock_client

        client = GitHubModelsClient("test_token")

        response = await client.chat_completion(
            messages=[{"role": "user", "content": "Hello"}]
        )

        assert response["choices"][0]["message"]["content"] == "Test response"
        assert response["usage"]["total_tokens"] == 15
        assert client._request_count == 1

    @pytest.mark.asyncio
    @patch('github_models_mcp.models.github_models._get_openai_client')
    async def test_smart_completion_o1_model(self, mock_get_client):
        """Тест smart completion з o1 моделлю."""
        mock_client = AsyncMock()
        mock_get_client.return_value = mock_client

        client = GitHubModelsClient("test_token")

        messages = [
            {"role": "system", "content": "You are a helpful assistant"},
            {"role": "user", "content": "Solve this problem"}
        ]

        await client.smart_completion(
            messages=messages,
            task_type="reasoning"
        )

        # Перевіряємо, що system message було конвертовано
        call_args = mock_client.chat.completions.create.call_args
        called_messages = call_args[1]["messages"]

        # Система повідомлення має бути об'єднано з user повідомленням
        assert len(called_messages) == 1
        assert called_messages[0]["role"] == "user"
        assert "You are a helpful assistant" in called_messages[0]["content"]
        assert "Solve this problem" in called_messages[0]["content"]

    def test_repr(self):
        """Тест строкового представлення."""
        client = GitHubModelsClient("test_token")
        repr_str = repr(client)
        assert "GitHubModelsClient" in repr_str
        assert "requests=0" in repr_str
        assert "errors=0" in repr_str


@pytest.mark.integration
class TestIntegration:
    """Інтеграційні тести (потребують реального токена)."""

    @pytest.mark.skipif(not os.getenv("GITHUB_TOKEN"), reason="Потрібен GITHUB_TOKEN")
    @pytest.mark.asyncio
    async def test_real_api_call(self):
        """Тест реального API виклику."""
        client = GitHubModelsClient()

        response = await client.chat_completion(
            messages=[{"role": "user", "content": "Say hello"}],
            max_tokens=10
        )

        assert "choices" in response
        assert len(response["choices"]) > 0
        assert response["choices"][0]["message"]["content"]


if __name__ == "__main__":
    # Запуск тестів
    pytest.main([__file__, "-v"])
