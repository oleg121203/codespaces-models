"""
Модернізована система конфігурації для GitHub Models MCP Server
"""

import json
import os
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path
from typing import Any


@dataclass
class ReasoningSettings:
    """Налаштування для reasoning системи."""

    default_steps: int = 3
    max_steps: int = 10
    temperature: float = 0.3

    def __post_init__(self):
        if self.max_steps < self.default_steps:
            raise ValueError("max_steps повинно бути >= default_steps")


@dataclass
class AnalysisSettings:
    """Налаштування для аналізу коду."""

    supported_languages: list[str] = field(default_factory=lambda: [
        "python", "javascript", "typescript", "java", "cpp", "go", "rust", "c#"
    ])
    analysis_types: list[str] = field(default_factory=lambda: [
        "structure", "performance", "security", "readability", "maintainability", "all"
    ])
    max_file_size: int = 1024 * 1024  # 1MB


@dataclass
class ServerSettings:
    """Налаштування сервера."""

    name: str = "github-models-mcp-server"
    version: str = "1.0.0"
    host: str = "localhost"
    port: int = 8000


@dataclass
class ModelSettings:
    """Налаштування AI моделей."""

    default_model: str = "gpt-4o-mini"
    models: dict[str, str] = field(default_factory=lambda: {
        # OpenAI Models (100% працюють)
        "gpt-4o": "gpt-4o",
        "gpt-4o-mini": "gpt-4o-mini",

        # Meta Llama Models (100% працюють)
        "llama-3.1-405b": "Meta-Llama-3.1-405B-Instruct",
        "llama-3.1-70b": "Meta-Llama-3.1-70B-Instruct",
        "llama-3.1-8b": "Meta-Llama-3.1-8B-Instruct",
        "llama-3-70b": "Meta-Llama-3-70B-Instruct",
        "llama-3-8b": "Meta-Llama-3-8B-Instruct",

        # Microsoft Phi Models (100% працюють)
        "phi-3.5-mini": "Phi-3.5-mini-instruct",
        "phi-3-medium-128k": "Phi-3-medium-128k-instruct",
        "phi-3-medium-4k": "Phi-3-medium-4k-instruct",
        "phi-3-mini-128k": "Phi-3-mini-128k-instruct",
        "phi-3-mini-4k": "Phi-3-mini-4k-instruct",     # Найшвидша!
        "phi-3-small-128k": "Phi-3-small-128k-instruct",
        "phi-3-small-8k": "Phi-3-small-8k-instruct",

        # Mistral Models (частково працюють)
        "mistral-nemo": "Mistral-Nemo",
        "mistral-small": "Mistral-small",

        # Відключені моделі (не працюють через API):
        # "mistral-large": "Mistral-large-2407",  # unknown_model
        # "cohere-command-r": "Cohere-command-r",  # unknown_model
        # "cohere-command-r-plus": "Cohere-command-r-plus",  # unknown_model
        # "jamba-instruct": "AI21-Jamba-Instruct",  # unknown_model
        # "text-embedding-3-large": "text-embedding-3-large",  # needs embedding endpoint
        # "text-embedding-3-small": "text-embedding-3-small",  # needs embedding endpoint
        # "cohere-embed-english": "Cohere-embed-v3-english",  # not found
        # "cohere-embed-multilingual": "Cohere-embed-v3-multilingual"  # not found
    })
    max_tokens: int = 4096
    temperature: float = 0.7

    def __post_init__(self):
        if self.default_model not in self.models:
            raise ValueError(
                f"default_model '{self.default_model}' не знайдено в списку моделей")


@dataclass
class Settings:
    """Головні налаштування GitHub Models MCP Server."""

    # GitHub налаштування
    github_token: str | None = None

    # Підсистеми
    server: ServerSettings = field(default_factory=ServerSettings)
    models: ModelSettings = field(default_factory=ModelSettings)
    reasoning: ReasoningSettings = field(default_factory=ReasoningSettings)
    analysis: AnalysisSettings = field(default_factory=AnalysisSettings)

    # Логування
    log_level: str = "INFO"
    log_format: str = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"

    # Файлові шляхи
    config_dir: Path = field(default_factory=lambda: Path(__file__).parent)
    log_dir: Path = field(default_factory=lambda: Path("logs"))
    data_dir: Path = field(default_factory=lambda: Path("data"))

    # Безпека
    allowed_hosts: list[str] = field(default_factory=lambda: [
                                     "localhost", "127.0.0.1"])
    cors_origins: list[str] = field(default_factory=lambda: ["*"])

    def __post_init__(self):
        # Отримуємо GitHub токен з середовища якщо не передано
        if not self.github_token:
            self.github_token = os.getenv("GITHUB_TOKEN")

        # Створюємо директорії якщо не існують
        self.log_dir.mkdir(parents=True, exist_ok=True)
        self.data_dir.mkdir(parents=True, exist_ok=True)

        # Валідація log_level
        valid_levels = ["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"]
        if self.log_level not in valid_levels:
            raise ValueError(f"log_level повинен бути одним з: {valid_levels}")

    def save_config(self, path: Path | None = None) -> None:
        """Зберігає поточну конфігурацію у файл."""
        config_path = path or (self.config_dir / "mcp_config.json")

        # Конвертуємо dataclass в dict
        def to_dict(obj):
            if hasattr(obj, '__dataclass_fields__'):
                return {
                    field_name: to_dict(getattr(obj, field_name))
                    for field_name in obj.__dataclass_fields__
                }
            elif isinstance(obj, Path):
                return str(obj)
            elif isinstance(obj, list):
                return [to_dict(item) for item in obj]
            elif isinstance(obj, dict):
                return {k: to_dict(v) for k, v in obj.items()}
            return obj

        config_data = to_dict(self)

        with open(config_path, 'w', encoding='utf-8') as f:
            json.dump(config_data, f, indent=2, ensure_ascii=False)

    @classmethod
    def load_config(cls, path: Path | None = None) -> "Settings":
        """Завантажує конфігурацію з файлу."""
        config_path = path or (Path(__file__).parent / "mcp_config.json")

        if config_path.exists():
            with open(config_path, encoding='utf-8') as f:
                config_data = json.load(f)

                # Конвертуємо рядки назад в Path об'єкти
                for key in ['config_dir', 'log_dir', 'data_dir']:
                    if key in config_data and isinstance(config_data[key], str):
                        config_data[key] = Path(config_data[key])

                # Створюємо підоб'єкти
                if 'server' in config_data and isinstance(config_data['server'], dict):
                    config_data['server'] = ServerSettings(
                        **config_data['server'])

                if 'models' in config_data and isinstance(config_data['models'], dict):
                    config_data['models'] = ModelSettings(
                        **config_data['models'])

                if 'reasoning' in config_data and isinstance(config_data['reasoning'], dict):
                    config_data['reasoning'] = ReasoningSettings(
                        **config_data['reasoning'])

                if 'analysis' in config_data and isinstance(config_data['analysis'], dict):
                    config_data['analysis'] = AnalysisSettings(
                        **config_data['analysis'])

                return cls(**config_data)

        return cls()

    def dict(self) -> dict[str, Any]:
        """Конвертує налаштування в словник."""
        def to_dict(obj) -> Any:
            if hasattr(obj, '__dataclass_fields__'):
                return {
                    field_name: to_dict(getattr(obj, field_name))
                    for field_name in obj.__dataclass_fields__
                }
            elif isinstance(obj, Path):
                return str(obj)
            elif isinstance(obj, list):
                return [to_dict(item) for item in obj]
            elif isinstance(obj, dict):
                return {k: to_dict(v) for k, v in obj.items()}
            return obj

        result = to_dict(self)
        # Гарантируем, что возвращается именно dict[str, Any]
        if isinstance(result, dict):
            return result
        else:
            return {"data": result}


@lru_cache
def get_settings() -> Settings:
    """Отримує налаштування з кешем."""
    return Settings()


# Backward compatibility
class Config:
    """Deprecated: використовуйте Settings замість цього."""

    def __init__(self, config_path: str | None = None):
        import warnings
        warnings.warn(
            "Config клас deprecated, використовуйте Settings",
            DeprecationWarning,
            stacklevel=2
        )
        self._settings = get_settings()

    def get(self, key: str, default: Any = None) -> Any:
        """Отримує значення з налаштувань."""
        # Підтримка nested keys
        parts = key.split('.')
        value = self._settings

        for part in parts:
            if hasattr(value, part):
                value = getattr(value, part)
            else:
                return default

        return value

    @property
    def github_token(self) -> str | None:
        return self._settings.github_token

    @property
    def default_model(self) -> str:
        return self._settings.models.default_model

    @property
    def server_host(self) -> str:
        return self._settings.server.host

    @property
    def server_port(self) -> int:
        return self._settings.server.port

    @property
    def log_level(self) -> str:
        return self._settings.log_level


# Create global config instance using new Settings system
try:
    _global_settings = get_settings()
    
    class BackCompatConfig:
        """Backward compatibility wrapper."""
        
        def __init__(self):
            import warnings
            warnings.warn("Config клас deprecated, використовуйте get_settings()", DeprecationWarning, stacklevel=2)
            self._settings = _global_settings
            
        @property
        def model(self):
            return self._settings.models  # Note: 'models' not 'model'
            
        @property  
        def server(self):
            return self._settings.server
            
        @property
        def github_token(self):
            return self._settings.github_token
    
    config = BackCompatConfig()
    
except Exception as e:
    # Fallback for import issues
    print(f"Warning: Could not create config instance: {e}")
    config = None
