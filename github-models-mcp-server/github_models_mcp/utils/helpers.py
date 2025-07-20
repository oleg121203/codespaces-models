"""
Utility functions for GitHub Models MCP Server
"""

import logging
import os
import sys
from pathlib import Path
from typing import Optional, Dict, Any, List
import json


def setup_logging(level: str = "INFO") -> logging.Logger:
    """
    Налаштування логування.

    Args:
        level: Рівень логування

    Returns:
        Налаштований logger
    """
    logging.basicConfig(
        level=getattr(logging, level.upper()),
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
        handlers=[
            logging.StreamHandler(sys.stdout),
            logging.FileHandler('github_models_mcp.log')
        ]
    )
    return logging.getLogger("github-models-mcp")


def get_project_root() -> Path:
    """Отримує корінь проекту."""
    return Path(__file__).parent.parent.parent


def ensure_directory(path: str) -> None:
    """Створює директорію якщо не існує."""
    os.makedirs(path, exist_ok=True)


def load_json_file(path: str, default: Optional[Dict] = None) -> Dict[str, Any]:
    """
    Завантажує JSON файл.

    Args:
        path: Шлях до файлу
        default: Значення за замовчуванням

    Returns:
        Завантажені дані
    """
    try:
        with open(path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return default or {}


def save_json_file(path: str, data: Dict[str, Any]) -> None:
    """
    Зберігає дані у JSON файл.

    Args:
        path: Шлях до файлу
        data: Дані для збереження
    """
    ensure_directory(os.path.dirname(path))
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def get_supported_file_extensions() -> List[str]:
    """Отримує список підтримуваних розширень файлів."""
    return [
        '.py', '.js', '.ts', '.java', '.cpp', '.c', '.h', '.hpp',
        '.go', '.rs', '.php', '.rb', '.swift', '.kt', '.cs',
        '.md', '.txt', '.json', '.yaml', '.yml', '.toml', '.ini'
    ]


def is_code_file(file_path: str) -> bool:
    """
    Перевіряє чи є файл кодом.

    Args:
        file_path: Шлях до файлу

    Returns:
        True якщо файл містить код
    """
    ext = Path(file_path).suffix.lower()
    supported_extensions = get_supported_file_extensions()

    # Додаємо підтримку файлів без розширення як текстових
    if not ext:
        return False

    return ext in supported_extensions


def get_language_from_extension(file_path: str) -> str:
    """
    Визначає мову програмування за розширенням файлу.

    Args:
        file_path: Шлях до файлу

    Returns:
        Назва мови програмування
    """
    ext = Path(file_path).suffix.lower()

    extension_map = {
        '.py': 'python',
        '.js': 'javascript',
        '.ts': 'typescript',
        '.java': 'java',
        '.cpp': 'cpp',
        '.c': 'c',
        '.h': 'c',
        '.hpp': 'cpp',
        '.go': 'go',
        '.rs': 'rust',
        '.php': 'php',
        '.rb': 'ruby',
        '.swift': 'swift',
        '.kt': 'kotlin',
        '.cs': 'csharp',
        '.md': 'markdown',
        '.json': 'json',
        '.yaml': 'yaml',
        '.yml': 'yaml',
        '.toml': 'toml',
        '.ini': 'ini'
    }

    return extension_map.get(ext, 'text')


def format_file_size(size_bytes: int) -> str:
    """
    Форматує розмір файлу в зручний вигляд.

    Args:
        size_bytes: Розмір у байтах

    Returns:
        Відформатований розмір
    """
    if size_bytes < 1024:
        return f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    elif size_bytes < 1024 * 1024 * 1024:
        return f"{size_bytes / (1024 * 1024):.1f} MB"
    else:
        return f"{size_bytes / (1024 * 1024 * 1024):.1f} GB"


def truncate_text(text: str, max_length: int = 100) -> str:
    """
    Скорочує текст до вказаної довжини.

    Args:
        text: Текст для скорочення
        max_length: Максимальна довжина

    Returns:
        Скорочений текст
    """
    if len(text) <= max_length:
        return text
    return text[:max_length - 3] + "..."


def validate_github_token(token: str) -> bool:
    """
    Валідує GitHub токен.

    Args:
        token: Токен для валідації

    Returns:
        True якщо токен валідний
    """
    if not token:
        return False

    # Базова валідація формату
    if not token.startswith(('ghp_', 'github_pat_')):
        return False

    # Мінімальна довжина
    if len(token) < 20:
        return False

    return True
