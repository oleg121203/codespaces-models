"""
Система логування для GitHub Models MCP Server
"""

import logging
import logging.handlers
import sys

from ..config.settings import get_settings


class Logger:
    """Wrapper для стандартного Python логування з додатковою функціональністю."""

    def __init__(self, name: str, level: str | None = None):
        self.name = name
        self.settings = get_settings()
        self.level = level or self.settings.log_level
        self._logger = self._setup_logger()

    def _setup_logger(self) -> logging.Logger:
        """Налаштовує логер."""
        logger = logging.getLogger(self.name)
        logger.setLevel(getattr(logging, self.level))

        # Уникаємо дублювання handlers
        if logger.handlers:
            return logger

        # Formatter
        formatter = logging.Formatter(self.settings.log_format)

        # Console handler
        console_handler = logging.StreamHandler(sys.stdout)
        console_handler.setFormatter(formatter)
        console_handler.setLevel(logging.INFO)
        logger.addHandler(console_handler)

        # File handler
        log_file = self.settings.log_dir / f"{self.name}.log"
        file_handler = logging.handlers.RotatingFileHandler(
            log_file,
            maxBytes=10*1024*1024,  # 10MB
            backupCount=5,
            encoding='utf-8'
        )
        file_handler.setFormatter(formatter)
        file_handler.setLevel(getattr(logging, self.level))
        logger.addHandler(file_handler)

        return logger

    def debug(self, message: str, *args, **kwargs) -> None:
        """Логує DEBUG повідомлення."""
        self._logger.debug(message, *args, **kwargs)

    def info(self, message: str, *args, **kwargs) -> None:
        """Логує INFO повідомлення."""
        self._logger.info(message, *args, **kwargs)

    def warning(self, message: str, *args, **kwargs) -> None:
        """Логує WARNING повідомлення."""
        self._logger.warning(message, *args, **kwargs)

    def error(self, message: str, *args, **kwargs) -> None:
        """Логує ERROR повідомлення."""
        self._logger.error(message, *args, **kwargs)

    def critical(self, message: str, *args, **kwargs) -> None:
        """Логує CRITICAL повідомлення."""
        self._logger.critical(message, *args, **kwargs)

    def exception(self, message: str, *args, **kwargs) -> None:
        """Логує виняток."""
        self._logger.exception(message, *args, **kwargs)


def setup_logging(level: str = "INFO") -> Logger:
    """
    Налаштовує логування для всього додатку.

    Args:
        level: Рівень логування

    Returns:
        Основний логер
    """
    # Створюємо основний логер
    main_logger = Logger("github-models-mcp", level)

    # Налаштовуємо логування для зовнішніх бібліотек
    external_loggers = [
        "openai",
        "azure",
        "httpx",
        "httpcore",
        "urllib3"
    ]

    for logger_name in external_loggers:
        external_logger = logging.getLogger(logger_name)
        external_logger.setLevel(logging.WARNING)

    main_logger.info(f"Логування налаштовано, рівень: {level}")
    return main_logger


def get_logger(name: str, level: str | None = None) -> Logger:
    """
    Отримує логер з заданим ім'ям.

    Args:
        name: Ім'я логера
        level: Рівень логування (опціонально)

    Returns:
        Логер
    """
    return Logger(name, level)
