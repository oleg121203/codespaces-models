"""
GitHub Models MCP Server - сучасний Python пакет для роботи з GitHub Models API
та Model Context Protocol (MCP).
"""

__version__ = "1.0.0"
__author__ = "GitHub Models MCP Team"
__license__ = "MIT"
__description__ = "Model Context Protocol server для інтеграції GitHub Models з VS Code"

# Публічний API (мінімальний)
__all__ = [
    "__version__",
    "__author__", 
    "__license__",
    "__description__",
    "get_settings",
]


def get_settings():
    """Отримує налаштування з кешем."""
    from .config.settings import get_settings as _get_settings
    return _get_settings()
