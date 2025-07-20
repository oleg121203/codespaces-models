"""
Core module for GitHub Models MCP Server GUI
Основний модуль для веб-інтерфейсу
"""

from .app import create_app
from .config import Config, get_config
from .logger import setup_logger, get_gui_logger, get_websocket_logger

__all__ = [
    'create_app',
    'Config',
    'get_config',
    'setup_logger',
    'get_gui_logger',
    'get_websocket_logger'
]

from .app import create_app
from .config import Config
from .logger import setup_logger

__all__ = ['create_app', 'Config', 'setup_logger']
