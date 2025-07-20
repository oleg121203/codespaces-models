"""
Logging configuration module
Модуль конфігурації логування
"""

import logging
import os
import sys
from datetime import datetime
from pathlib import Path
from typing import Optional


def setup_logger(
    name: str = 'github_models_mcp_gui',
    level: str = 'INFO',
    log_file: Optional[str] = None,
    console: bool = True
) -> logging.Logger:
    """
    Налаштування логера для веб-інтерфейсу.

    Args:
        name: Назва логера
        level: Рівень логування (DEBUG, INFO, WARNING, ERROR, CRITICAL)
        log_file: Шлях до файлу логів (опціонально)
        console: Виводити логи в консоль

    Returns:
        Налаштований логер
    """

    # Створення логера
    logger = logging.getLogger(name)
    logger.setLevel(getattr(logging, level.upper()))

    # Очищення існуючих хендлерів
    logger.handlers.clear()

    # Форматування логів
    formatter = logging.Formatter(
        fmt='%(asctime)s | %(name)s | %(levelname)s | %(message)s',
        datefmt='%Y-%m-%d %H:%M:%S'
    )

    # Детальний форматтер для файлів
    detailed_formatter = logging.Formatter(
        fmt='%(asctime)s | %(name)s | %(levelname)s | %(filename)s:%(lineno)d | %(funcName)s | %(message)s',
        datefmt='%Y-%m-%d %H:%M:%S'
    )

    # Консольний хендлер
    if console:
        console_handler = logging.StreamHandler(sys.stdout)
        console_handler.setLevel(logging.INFO)
        console_handler.setFormatter(formatter)
        logger.addHandler(console_handler)

    # Файловий хендлер
    if log_file:
        # Створення папки для логів
        log_path = Path(log_file)
        log_path.parent.mkdir(parents=True, exist_ok=True)

        file_handler = logging.FileHandler(log_file, encoding='utf-8')
        file_handler.setLevel(logging.DEBUG)
        file_handler.setFormatter(detailed_formatter)
        logger.addHandler(file_handler)

    return logger


def get_gui_logger() -> logging.Logger:
    """Отримання логера для GUI."""
    # Папка для логів
    log_dir = Path(__file__).parent.parent.parent.parent / 'logs'
    log_dir.mkdir(exist_ok=True)

    # Файл логів з датою
    log_file = log_dir / f'gui_{datetime.now().strftime("%Y%m%d")}.log'

    # Рівень логування з змінної середовища
    log_level = os.environ.get('LOG_LEVEL', 'INFO')

    return setup_logger(
        name='gui',
        level=log_level,
        log_file=str(log_file),
        console=True
    )


def get_agent_logger(agent_name: str) -> logging.Logger:
    """Отримання логера для конкретного агента."""
    # Папка для логів агентів
    log_dir = Path(__file__).parent.parent.parent.parent / 'logs' / 'agents'
    log_dir.mkdir(parents=True, exist_ok=True)

    # Файл логів агента
    log_file = log_dir / \
        f'{agent_name}_{datetime.now().strftime("%Y%m%d")}.log'

    return setup_logger(
        name=f'agent.{agent_name}',
        level='DEBUG',
        log_file=str(log_file),
        console=False
    )


def get_websocket_logger() -> logging.Logger:
    """Отримання логера для WebSocket з'єднань."""
    log_dir = Path(__file__).parent.parent.parent.parent / 'logs'
    log_dir.mkdir(exist_ok=True)

    log_file = log_dir / f'websocket_{datetime.now().strftime("%Y%m%d")}.log'

    return setup_logger(
        name='websocket',
        level='DEBUG',
        log_file=str(log_file),
        console=True
    )


class LoggerMixin:
    """Mixin клас для додавання логування до інших класів."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._logger = None

    @property
    def logger(self) -> logging.Logger:
        """Ленива ініціалізація логера."""
        if self._logger is None:
            class_name = self.__class__.__name__.lower()
            self._logger = setup_logger(f'{class_name}')
        return self._logger

    def log_info(self, message: str, **kwargs):
        """Логування інформаційного повідомлення."""
        self.logger.info(message, extra=kwargs)

    def log_error(self, message: str, error: Optional[Exception] = None, **kwargs):
        """Логування помилки."""
        if error:
            self.logger.error(f"{message}: {str(error)}",
                              exc_info=True, extra=kwargs)
        else:
            self.logger.error(message, extra=kwargs)

    def log_warning(self, message: str, **kwargs):
        """Логування попередження."""
        self.logger.warning(message, extra=kwargs)

    def log_debug(self, message: str, **kwargs):
        """Логування відладкової інформації."""
        self.logger.debug(message, extra=kwargs)


# Глобальні логери
gui_logger = get_gui_logger()
websocket_logger = get_websocket_logger()
