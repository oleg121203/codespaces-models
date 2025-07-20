"""
GitHub Models MCP Server

Модульний сервер Model Context Protocol для інтеграції GitHub Models з VS Code.
"""

__version__ = "1.0.0"
__author__ = "GitHub Models MCP Team"

# Основні компоненти для експорту
try:
    from .agents.reasoning_agent import ReasoningAgent
    from .config.settings import config
    from .core.server import MCPServer
    from .models.github_models import GitHubModelsClient
    from .utils.helpers import setup_logging

    __all__ = [
        "MCPServer",
        "GitHubModelsClient",
        "ReasoningAgent",
        "config",
        "setup_logging",
    ]
except ImportError:
    # Graceful fallback для випадків коли залежності не встановлені
    __all__ = []
