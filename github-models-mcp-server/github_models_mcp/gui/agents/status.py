"""
Agent status tracking
Відстеження статусу агентів
"""

from enum import Enum
from dataclasses import dataclass
from datetime import datetime
from typing import Dict, Any, Optional


class AgentState(Enum):
    """Стани агента."""
    IDLE = "idle"
    INITIALIZING = "initializing"
    RUNNING = "running"
    COMPLETED = "completed"
    ERROR = "error"
    STOPPED = "stopped"
    
    def is_finished(self) -> bool:
        """Перевірка чи стан є завершеним."""
        return self in (AgentState.COMPLETED, AgentState.ERROR, AgentState.STOPPED)


@dataclass
class AgentStatus:
    """Статус агента."""
    name: str
    state: AgentState
    progress: float = 0.0
    message: str = ""
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error: Optional[str] = None
    metadata: Optional[Dict[str, Any]] = None

    def __post_init__(self):
        if self.metadata is None:
            self.metadata = {}

    def to_dict(self) -> Dict[str, Any]:
        """Конвертація в словник."""
        return {
            'name': self.name,
            'state': self.state.value,
            'progress': self.progress,
            'message': self.message,
            'started_at': self.started_at.isoformat() if self.started_at else None,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'error': self.error,
            'metadata': self.metadata
        }

    def update_progress(self, progress: float, message: str = ""):
        """Оновлення прогресу."""
        self.progress = max(0.0, min(100.0, progress))
        if message:
            self.message = message

    def set_running(self, message: str = ""):
        """Встановлення стану виконання."""
        self.state = AgentState.RUNNING
        self.started_at = datetime.now()
        if message:
            self.message = message

    def set_completed(self, message: str = ""):
        """Встановлення стану завершення."""
        self.state = AgentState.COMPLETED
        self.completed_at = datetime.now()
        self.progress = 100.0
        if message:
            self.message = message

    def set_error(self, error: str):
        """Встановлення стану помилки."""
        self.state = AgentState.ERROR
        self.error = error
        self.completed_at = datetime.now()

    def is_active(self) -> bool:
        """Перевірка чи агент активний."""
        return self.state in [AgentState.INITIALIZING, AgentState.RUNNING]

    def is_finished(self) -> bool:
        """Перевірка чи агент завершений."""
        return self.state in [AgentState.COMPLETED, AgentState.ERROR, AgentState.STOPPED]


class StatusTracker:
    """Відстеження статусів агентів."""

    def __init__(self):
        self._statuses: Dict[str, AgentStatus] = {}

    def create_status(self, agent_name: str) -> AgentStatus:
        """Створення нового статусу агента."""
        status = AgentStatus(
            name=agent_name,
            state=AgentState.IDLE
        )
        self._statuses[agent_name] = status
        return status

    def get_status(self, agent_name: str) -> Optional[AgentStatus]:
        """Отримання статусу агента."""
        return self._statuses.get(agent_name)

    def update_status(self, agent_name: str, **kwargs):
        """Оновлення статусу агента."""
        if agent_name in self._statuses:
            status = self._statuses[agent_name]
            for key, value in kwargs.items():
                if hasattr(status, key):
                    setattr(status, key, value)

    def get_all_statuses(self) -> Dict[str, AgentStatus]:
        """Отримання всіх статусів."""
        return self._statuses.copy()

    def get_active_agents(self) -> Dict[str, AgentStatus]:
        """Отримання активних агентів."""
        return {
            name: status for name, status in self._statuses.items()
            if status.is_active()
        }

    def cleanup_finished(self):
        """Очищення завершених агентів."""
        finished_agents = [
            name for name, status in self._statuses.items()
            if status.is_finished()
        ]

        for agent_name in finished_agents:
            # Зберігаємо статус ще на деякий час для перегляду результатів
            status = self._statuses[agent_name]
            if status.completed_at:
                time_since_completion = datetime.now() - status.completed_at
                if time_since_completion.total_seconds() > 3600:  # 1 година
                    del self._statuses[agent_name]
