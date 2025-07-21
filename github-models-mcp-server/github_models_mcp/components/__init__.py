"""
Модульні компоненти для агентів GitHub Models MCP Server.

Архітектура компонентів:
- BaseComponent: Базовий клас для всіх компонентів
- MultimodalComponent: Компонент для роботи з різними типами контенту
- ReasoningComponent: Компонент для різних типів мислення
- AnalysisComponent: Компонент для аналізу коду/тексту
- MemoryComponent: Компонент для роботи з пам'яттю
- ToolComponent: Компонент для інтеграції з інструментами
"""

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .analysis import AnalysisComponent
    from .base import BaseComponent
    from .memory import MemoryComponent
    from .multimodal import MultimodalComponent
    from .reasoning import ReasoningComponent
    from .tools import ToolComponent

__all__ = [
    "BaseComponent",
    "MultimodalComponent",
    "ReasoningComponent",
    "AnalysisComponent",
    "MemoryComponent",
    "ToolComponent",
]


def __getattr__(name: str):
    """Lazy import для компонентів."""
    if name == "BaseComponent":
        from .base import BaseComponent
        return BaseComponent
    elif name == "MultimodalComponent":
        from .multimodal import MultimodalComponent
        return MultimodalComponent
    elif name == "ReasoningComponent":
        from .reasoning import ReasoningComponent
        return ReasoningComponent
    elif name == "AnalysisComponent":
        from .analysis import AnalysisComponent
        return AnalysisComponent
    elif name == "MemoryComponent":
        from .memory import MemoryComponent
        return MemoryComponent
    elif name == "ToolComponent":
        from .tools import ToolComponent
        return ToolComponent
    else:
        raise AttributeError(f"module '{__name__}' has no attribute '{name}'")
