"""
Configuration module for GitHub Models MCP Server
"""

import json
import os
from pathlib import Path
from typing import Dict, Any, Optional


class Config:
    """Конфігурація для MCP сервера."""

    def __init__(self, config_path: Optional[str] = None):
        """
        Ініціалізація конфігурації.

        Args:
            config_path: Шлях до файлу конфігурації
        """
        self.config_path = config_path or self._get_default_config_path()
        self._config: Dict[str, Any] = {}
        self.load()

    def _get_default_config_path(self) -> str:
        """Отримує шлях до файлу конфігурації за замовчуванням."""
        config_dir = Path(__file__).parent
        return str(config_dir / "mcp_config.json")

    def load(self) -> None:
        """Завантажує конфігурацію з файлу."""
        try:
            with open(self.config_path, 'r', encoding='utf-8') as f:
                self._config = json.load(f)
        except FileNotFoundError:
            self._config = self._get_default_config()
            self.save()
        except json.JSONDecodeError as e:
            raise ValueError(f"Помилка парсингу конфігурації: {e}")

    def save(self) -> None:
        """Зберігає конфігурацію у файл."""
        os.makedirs(os.path.dirname(self.config_path), exist_ok=True)
        with open(self.config_path, 'w', encoding='utf-8') as f:
            json.dump(self._config, f, indent=2, ensure_ascii=False)

    def get(self, key: str, default: Any = None) -> Any:
        """
        Отримує значення конфігурації.

        Args:
            key: Ключ конфігурації
            default: Значення за замовчуванням

        Returns:
            Значення конфігурації
        """
        return self._config.get(key, default)

    def set(self, key: str, value: Any) -> None:
        """
        Встановлює значення конфігурації.

        Args:
            key: Ключ конфігурації
            value: Значення
        """
        self._config[key] = value

    def update(self, updates: Dict[str, Any]) -> None:
        """
        Оновлює кілька значень конфігурації.

        Args:
            updates: Словник оновлень
        """
        self._config.update(updates)

    @property
    def github_token(self) -> Optional[str]:
        """GitHub токен."""
        return self.get("github_token") or os.getenv("GITHUB_TOKEN")

    @property
    def default_model(self) -> str:
        """Модель за замовчуванням."""
        return self.get("default_model", "gpt-4o-mini")

    @property
    def server_host(self) -> str:
        """Хост сервера."""
        return self.get("server_host", "localhost")

    @property
    def server_port(self) -> int:
        """Порт сервера."""
        return self.get("server_port", 8000)

    @property
    def log_level(self) -> str:
        """Рівень логування."""
        return self.get("log_level", "INFO")

    def _get_default_config(self) -> Dict[str, Any]:
        """Отримує конфігурацію за замовчуванням."""
        return {
            "server_name": "github-models-mcp-server",
            "server_version": "1.0.0",
            "default_model": "gpt-4o-mini",
            "server_host": "localhost",
            "server_port": 8000,
            "log_level": "INFO",
            "models": {
                "gpt-4o": "openai/gpt-4o",
                "gpt-4o-mini": "openai/gpt-4o-mini"
            },
            "reasoning": {
                "default_steps": 3,
                "max_steps": 10,
                "temperature": 0.3
            },
            "analysis": {
                "supported_languages": ["python", "javascript", "typescript", "java", "cpp", "go"],
                "analysis_types": ["structure", "performance", "security", "readability", "all"]
            }
        }


# Глобальний екземпляр конфігурації
config = Config()
