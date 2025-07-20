"""
Routes module for GitHub Models MCP Server GUI
Модуль маршрутів для веб-інтерфейсу
"""

from .agents import agents_bp
from .api import api_bp

__all__ = ['agents_bp', 'api_bp']
