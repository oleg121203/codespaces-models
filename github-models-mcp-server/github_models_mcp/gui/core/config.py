"""
Configuration module for GitHub Models MCP Server GUI
Модуль конфігурації для веб-інтерфейсу
"""

import os
from pathlib import Path


class Config:
    """Конфігурація застосунку."""

    # Flask настройки
    SECRET_KEY = os.environ.get('SECRET_KEY', 'github-models-mcp-secret-key')
    DEBUG = os.environ.get('DEBUG', 'True').lower() == 'true'

    # GitHub Models настройки
    GITHUB_TOKEN = os.environ.get('GITHUB_TOKEN')

    # Шляхи
    PROJECT_ROOT = Path(__file__).parent.parent.parent.parent
    TEMPLATES_DIR = Path(__file__).parent.parent / 'templates'
    STATIC_DIR = Path(__file__).parent.parent / 'static'

    # MCP Server настройки
    MCP_SERVER_SCRIPT = 'github_models_mcp/core/server.py'

    # API настройки (синхронізовано з workflow конфігурацією)
    GITHUB_MODELS_ENDPOINT = 'https://models.github.ai/inference'
    REQUEST_TIMEOUT = 30
    MAX_TOKENS = 2000

    # Модели (повний список доступних у GitHub Models)
    AVAILABLE_MODELS = {
        'gpt-4o': {
            'name': 'GPT-4o',
            'description': 'Самая мощная модель OpenAI для сложных задач',
            'provider': 'OpenAI',
            'recommended_for': ['architecture_analysis', 'security_review', 'complex_reasoning']
        },
        'gpt-4o-mini': {
            'name': 'GPT-4o Mini',
            'description': 'Быстрая и эффективная модель для быстрых задач',
            'provider': 'OpenAI',
            'recommended_for': ['code_optimization', 'light_analysis', 'quick_fixes']
        },
        'o1-preview': {
            'name': 'O1 Preview',
            'description': 'Экспериментальная модель с улучшенным рассуждением',
            'provider': 'OpenAI',
            'recommended_for': ['deep_reasoning', 'complex_problem_solving', 'multi_step_analysis']
        },
        'o1-mini': {
            'name': 'O1 Mini',
            'description': 'Компактная версия O1 для рассуждений',
            'provider': 'OpenAI',
            'recommended_for': ['logic_analysis', 'step_by_step_reasoning', 'mathematical_problems']
        }
    }

    # Агенты (оновлена конфігурація з оптимальним розподілом моделей)
    AGENT_CONFIGS = {
        'reasoning': {
            'name': 'Reasoning Agent',
            'description': 'Агент для глибокого мислення та міркувань',
            'capabilities': ['step_by_step_analysis', 'problem_decomposition', 'logical_reasoning'],
            'default_model': 'o1-preview'  # Оптимізовано для reasoning
        },
        'ultra_deep': {
            'name': 'Ultra Deep Analyzer',
            'description': 'Ультра-глибокий аналіз проектів та коду',
            'capabilities': ['project_analysis', 'architecture_review', 'comprehensive_audit'],
            'default_model': 'gpt-4o'  # Залишаємо найпотужнішу модель
        },
        'behavior_modeling': {
            'name': 'Behavior Modeling Agent',
            'description': 'Моделювання поведінки та патернів',
            'capabilities': ['behavior_analysis', 'pattern_recognition', 'prediction_modeling'],
            'default_model': 'gpt-4o'  # Використовуємо gpt-4o замість claude
        },
        'code_generation': {
            'name': 'Code Generation Agent',
            'description': 'Генерація та оптимізація коду',
            'capabilities': ['code_creation', 'refactoring', 'optimization', 'bug_fixing'],
            'default_model': 'gpt-4o-mini'  # Швидка модель для генерації коду
        }
    }

    @classmethod
    def validate(cls):
        """Валідація конфігурації."""
        if not cls.GITHUB_TOKEN:
            print("⚠️ GITHUB_TOKEN не встановлено. Деякі функції будуть недоступні.")

        # Створення необхідних папок
        cls.TEMPLATES_DIR.mkdir(parents=True, exist_ok=True)
        cls.STATIC_DIR.mkdir(parents=True, exist_ok=True)
        (cls.STATIC_DIR / 'css').mkdir(exist_ok=True)
        (cls.STATIC_DIR / 'js').mkdir(exist_ok=True)

        return True


class DevelopmentConfig(Config):
    """Конфігурація для розробки."""
    DEBUG = True


class ProductionConfig(Config):
    """Конфігурація для продакшену."""
    DEBUG = False


# Вибір конфігурації за змінною середовища
config_map = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}


def get_config():
    """Отримання поточної конфігурації."""
    env = os.environ.get('FLASK_ENV', 'default')
    return config_map.get(env, DevelopmentConfig)
