"""
GitHub Models MCP Server - сучасний Python пакет для роботи з GitHub Models API
та Model Context Protocol (MCP).

Основні компоненти:
- GitHubModelsClient: клієнт для роботи з GitHub Models API
- MCPServer: сервер для MCP протоколу
- Settings: система конфігурації
- Logger: розширена система логування
"""

__version__ = "1.0.0"
__author__ = "GitHub Models MCP Team"
__license__ = "MIT"
__description__ = "Model Context Protocol server для інтеграції GitHub Models з VS Code"

# Публічний API
__all__ = [
    "__version__",
    "__author__",
    "__license__",
    "__description__",
    "MCPServer",
    "GitHubModelsClient",
    "ModelClientFactory",
    "ReasoningAgent",
    "SequentialReasoningAgent",
    "Settings",
    "Logger",
    "create_server",
    "create_client",
    "setup_logging",
    "get_settings",
]

# Основні експорти для зручності використання
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .agents.reasoning_agent import ReasoningAgent
    from .agents.sequential_reasoning_agent import SequentialReasoningAgent
    from .config.settings import Settings
    from .core.server import MCPServer
    from .models.client_factory import ModelClientFactory
    from .models.github_models import GitHubModelsClient
    from .utils.logger import Logger


def get_settings() -> "Settings":
    """Отримує налаштування з кешем."""
    from .config.settings import get_settings as _get_settings
    return _get_settings()


def setup_logging(name: str = "github_models_mcp", level: str = "INFO") -> "Logger":
    """Налаштовує логування для додатку."""
    from .utils.logger import setup_logging as _setup_logging
    # Функція setup_logging приймає тільки level
    return _setup_logging(level)


def create_server(config: "Settings | None" = None) -> "MCPServer":
    """Factory function для створення MCP сервера."""
    from .core.server import MCPServer

    # Наразі MCPServer не використовує конфігурацію безпосередньо
    return MCPServer()


def create_client(token: str | None = None) -> "GitHubModelsClient":
    """Factory function для створення GitHub Models клієнта."""
    from .config.settings import get_settings
    from .models.github_models import GitHubModelsClient

    if not token:
        settings = get_settings()
        token = settings.github_token

    if not token:
        raise ValueError(
            "GitHub token is required. Set GITHUB_TOKEN environment variable or pass token parameter.")

    return GitHubModelsClient(token)


# Lazy imports для покращення часу запуску
def __getattr__(name: str):
    """Lazy import для основних класів."""
    if name == "GitHubModelsClient":
        from .models.github_models import GitHubModelsClient
        return GitHubModelsClient
    elif name == "Settings":
        from .config.settings import Settings
        return Settings
    elif name == "Logger":
        from .utils.logger import Logger
        return Logger
    elif name == "MCPServer":
        from .core.server import MCPServer
        return MCPServer
    elif name == "ModelClientFactory":
        from .models.client_factory import ModelClientFactory
        return ModelClientFactory
    elif name == "ReasoningAgent":
        from .agents.reasoning_agent import ReasoningAgent
        return ReasoningAgent
    elif name == "SequentialReasoningAgent":
        from .agents.sequential_reasoning_agent import SequentialReasoningAgent
        return SequentialReasoningAgent
    else:
        raise AttributeError(f"module '{__name__}' has no attribute '{name}'")


# Backward compatibility
def get_config():
    """Deprecated: використовуйте get_settings() замість цього."""
    import warnings

    warnings.warn(
        "get_config() is deprecated, use get_settings() instead",
        DeprecationWarning,
        stacklevel=2,
    )
    from .config.settings import get_settings

    return get_settings()
