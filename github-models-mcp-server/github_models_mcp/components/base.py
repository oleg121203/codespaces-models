"""
Базовий клас для всіх компонентів агентів.

Забезпечує стандартний інтерфейс і функціональність для всіх компонентів.
"""

import asyncio
from abc import ABC, abstractmethod
from collections.abc import Callable
from dataclasses import dataclass, field
from enum import Enum
from typing import TYPE_CHECKING, Any, Optional

if TYPE_CHECKING:
    from ..config.settings import Settings
    from ..models.github_models import GitHubModelsClient
    from ..utils.logger import Logger


class ComponentType(Enum):
    """Типи компонентів."""
    MULTIMODAL = "multimodal"
    REASONING = "reasoning"
    ANALYSIS = "analysis"
    MEMORY = "memory"
    TOOL = "tool"
    CUSTOM = "custom"


class ComponentPriority(Enum):
    """Пріоритети виконання компонентів."""
    CRITICAL = 1
    HIGH = 2
    NORMAL = 3
    LOW = 4
    BACKGROUND = 5


@dataclass
class ComponentConfig:
    """Конфігурація компонента."""
    enabled: bool = True
    priority: ComponentPriority = ComponentPriority.NORMAL
    timeout: float = 30.0
    retry_count: int = 3
    dependencies: list[str] = field(default_factory=list)
    parameters: dict[str, Any] = field(default_factory=dict)


@dataclass
class ComponentResult:
    """Результат виконання компонента."""
    success: bool
    data: Any = None
    error: str | None = None
    metadata: dict[str, Any] = field(default_factory=dict)
    execution_time: float = 0.0
    tokens_used: int = 0


class BaseComponent(ABC):
    """
    Базовий клас для всіх компонентів агентів.

    Забезпечує:
    - Стандартний інтерфейс
    - Управління конфігурацією
    - Логування
    - Метрики виконання
    - Обробка помилок
    """

    def __init__(
        self,
        name: str,
        component_type: ComponentType,
        config: ComponentConfig | None = None,
        client: Optional["GitHubModelsClient"] = None,
        settings: Optional["Settings"] = None,
        logger: Optional["Logger"] = None
    ):
        self.name = name
        self.component_type = component_type
        self.config = config or ComponentConfig()
        self.client = client
        self.settings = settings
        self.logger = logger

        # Метрики
        self.execution_count = 0
        self.success_count = 0
        self.error_count = 0
        self.total_execution_time = 0.0
        self.total_tokens_used = 0

        # Стан
        self.is_initialized = False
        self.is_enabled = self.config.enabled

        # Підключені компоненти
        self.connected_components: dict[str, BaseComponent] = {}

        # Hooks для розширення функціональності
        self.pre_execute_hooks: list[Callable] = []
        self.post_execute_hooks: list[Callable] = []

    async def initialize(self) -> None:
        """Ініціалізація компонента."""
        if self.is_initialized:
            return

        await self._initialize_impl()
        self.is_initialized = True

        if self.logger:
            self.logger.info(
                f"Компонент {self.name} ({self.component_type.value}) ініціалізовано")

    @abstractmethod
    async def _initialize_impl(self) -> None:
        """Реалізація ініціалізації в підкласах."""
        pass

    async def execute(self, *args, **kwargs) -> ComponentResult:
        """
        Виконати компонент.

        Включає pre/post hooks, обробку помилок, метрики.
        """
        if not self.is_enabled:
            return ComponentResult(
                success=False,
                error=f"Компонент {self.name} відключено"
            )

        if not self.is_initialized:
            await self.initialize()

        # Pre-execute hooks
        for hook in self.pre_execute_hooks:
            try:
                await hook(self, *args, **kwargs)
            except Exception as e:
                if self.logger:
                    self.logger.warning(f"Pre-execute hook помилка: {e}")

        start_time = asyncio.get_event_loop().time()
        result = None

        try:
            # Виконання з timeout
            result = await asyncio.wait_for(
                self._execute_impl(*args, **kwargs),
                timeout=self.config.timeout
            )

            self.success_count += 1

        except TimeoutError:
            result = ComponentResult(
                success=False,
                error=f"Timeout після {self.config.timeout}с"
            )
            self.error_count += 1

        except Exception as e:
            result = ComponentResult(
                success=False,
                error=str(e)
            )
            self.error_count += 1

            if self.logger:
                self.logger.error(f"Помилка в компоненті {self.name}: {e}")

        # Метрики
        execution_time = asyncio.get_event_loop().time() - start_time
        result.execution_time = execution_time
        self.execution_count += 1
        self.total_execution_time += execution_time
        self.total_tokens_used += result.tokens_used

        # Post-execute hooks
        for hook in self.post_execute_hooks:
            try:
                await hook(self, result, *args, **kwargs)
            except Exception as e:
                if self.logger:
                    self.logger.warning(f"Post-execute hook помилка: {e}")

        return result

    @abstractmethod
    async def _execute_impl(self, *args, **kwargs) -> ComponentResult:
        """Реалізація виконання в підкласах."""
        pass

    def connect_component(self, component: "BaseComponent") -> None:
        """Підключити інший компонент."""
        self.connected_components[component.name] = component

        if self.logger:
            self.logger.info(
                f"Компонент {component.name} підключено до {self.name}")

    def disconnect_component(self, component_name: str) -> None:
        """Відключити компонент."""
        if component_name in self.connected_components:
            del self.connected_components[component_name]

            if self.logger:
                self.logger.info(
                    f"Компонент {component_name} відключено від {self.name}")

    def get_component(self, component_name: str) -> Optional["BaseComponent"]:
        """Отримати підключений компонент."""
        return self.connected_components.get(component_name)

    async def execute_connected_component(
        self,
        component_name: str,
        *args,
        **kwargs
    ) -> ComponentResult | None:
        """Виконати підключений компонент."""
        component = self.get_component(component_name)
        if component:
            return await component.execute(*args, **kwargs)
        return None

    def add_pre_execute_hook(self, hook: Callable) -> None:
        """Додати pre-execute hook."""
        self.pre_execute_hooks.append(hook)

    def add_post_execute_hook(self, hook: Callable) -> None:
        """Додати post-execute hook."""
        self.post_execute_hooks.append(hook)

    def get_metrics(self) -> dict[str, Any]:
        """Отримати метрики компонента."""
        return {
            "name": self.name,
            "type": self.component_type.value,
            "execution_count": self.execution_count,
            "success_count": self.success_count,
            "error_count": self.error_count,
            "success_rate": self.success_count / max(self.execution_count, 1),
            "average_execution_time": self.total_execution_time / max(self.execution_count, 1),
            "total_tokens_used": self.total_tokens_used,
            "is_enabled": self.is_enabled,
            "is_initialized": self.is_initialized,
            "connected_components": list(self.connected_components.keys())
        }

    def enable(self) -> None:
        """Увімкнути компонент."""
        self.is_enabled = True

        if self.logger:
            self.logger.info(f"Компонент {self.name} увімкнено")

    def disable(self) -> None:
        """Вимкнути компонент."""
        self.is_enabled = False

        if self.logger:
            self.logger.info(f"Компонент {self.name} вимкнено")

    def update_config(self, new_config: ComponentConfig) -> None:
        """Оновити конфігурацію компонента."""
        self.config = new_config
        self.is_enabled = new_config.enabled

        if self.logger:
            self.logger.info(f"Конфігурація компонента {self.name} оновлена")

    async def cleanup(self) -> None:
        """Очистити ресурси компонента."""
        await self._cleanup_impl()

        # Відключити всі компоненти
        self.connected_components.clear()
        self.pre_execute_hooks.clear()
        self.post_execute_hooks.clear()

        if self.logger:
            self.logger.info(f"Компонент {self.name} очищено")

    @abstractmethod
    async def _cleanup_impl(self) -> None:
        """Реалізація очистки в підкласах."""
        pass

    def __repr__(self) -> str:
        return f"{self.__class__.__name__}(name='{self.name}', type='{self.component_type.value}', enabled={self.is_enabled})"
