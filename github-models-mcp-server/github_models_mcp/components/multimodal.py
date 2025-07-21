"""
Мультимодальний компонент для роботи з різними типами контенту.

Підтримує:
- Текст
- Зображення
- Код
- Аудіо (в майбутньому)
- Відео (в майбутньому)
"""

import base64
import mimetypes
from dataclasses import dataclass, field
from enum import Enum
from pathlib import Path
from typing import Any

from .base import BaseComponent, ComponentResult, ComponentType


class ContentType(Enum):
    """Типи контенту."""
    TEXT = "text"
    IMAGE = "image"
    CODE = "code"
    AUDIO = "audio"
    VIDEO = "video"
    DOCUMENT = "document"
    URL = "url"


@dataclass
class ContentItem:
    """Елемент контенту."""
    content_type: ContentType
    data: Any
    metadata: dict[str, Any]
    encoding: str | None = None


@dataclass
class MultimodalRequest:
    """Запит для мультимодального компонента."""
    content_items: list[ContentItem]
    task: str
    model_preference: str | None = None
    parameters: dict[str, Any] = field(default_factory=dict)


class MultimodalComponent(BaseComponent):
    """
    Мультимодальний компонент для роботи з різними типами контенту.

    Може бути підключений до будь-якого агента для додавання
    мультимодальних можливостей.
    """

    def __init__(self, **kwargs):
        super().__init__(
            name="multimodal",
            component_type=ComponentType.MULTIMODAL,
            **kwargs
        )

        # Підтримувані формати
        self.supported_image_formats = {
            '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'}
        self.supported_document_formats = {
            '.pdf', '.doc', '.docx', '.txt', '.md'}

        # Максимальні розміри
        self.max_image_size = 20 * 1024 * 1024  # 20MB
        self.max_document_size = 10 * 1024 * 1024  # 10MB

    async def _initialize_impl(self) -> None:
        """Ініціалізація мультимодального компонента."""
        if self.logger:
            self.logger.info("Ініціалізація мультимодального компонента")

    async def _execute_impl(self, request: MultimodalRequest) -> ComponentResult:
        """Виконання мультимодального запиту."""
        try:
            # Валідація контенту
            validated_items = []
            for item in request.content_items:
                validated_item = await self._validate_content_item(item)
                if validated_item:
                    validated_items.append(validated_item)

            if not validated_items:
                return ComponentResult(
                    success=False,
                    error="Немає валідного контенту для обробки"
                )

            # Підготовка повідомлення для моделі
            messages = await self._prepare_multimodal_message(
                validated_items, request.task
            )

            # Вибір моделі
            model = self._select_model(
                request.model_preference, validated_items)

            # Виконання запиту до моделі
            if self.client:
                response = await self.client.chat_completion(
                    messages=messages,
                    model=model,
                    **(request.parameters or {})
                )

                return ComponentResult(
                    success=True,
                    data={
                        "response": response,
                        "content_types": [item.content_type.value for item in validated_items],
                        "model_used": model
                    },
                    metadata={
                        "content_count": len(validated_items),
                        "task": request.task
                    },
                    tokens_used=getattr(response, 'usage', {}).get(
                        'total_tokens', 0)
                )
            else:
                return ComponentResult(
                    success=False,
                    error="GitHub Models клієнт не налаштовано"
                )

        except Exception as e:
            return ComponentResult(
                success=False,
                error=f"Помилка мультимодальної обробки: {str(e)}"
            )

    async def _validate_content_item(self, item: ContentItem) -> ContentItem | None:
        """Валідація елемента контенту."""
        try:
            if item.content_type == ContentType.IMAGE:
                return await self._validate_image(item)
            elif item.content_type == ContentType.TEXT:
                return await self._validate_text(item)
            elif item.content_type == ContentType.CODE:
                return await self._validate_code(item)
            elif item.content_type == ContentType.DOCUMENT:
                return await self._validate_document(item)
            elif item.content_type == ContentType.URL:
                return await self._validate_url(item)
            else:
                if self.logger:
                    self.logger.warning(
                        f"Непідтримуваний тип контенту: {item.content_type}")
                return None

        except Exception as e:
            if self.logger:
                self.logger.error(f"Помилка валідації контенту: {e}")
            return None

    async def _validate_image(self, item: ContentItem) -> ContentItem | None:
        """Валідація зображення."""
        if isinstance(item.data, str | Path):
            # Файл
            path = Path(item.data)
            if not path.exists():
                return None

            if path.suffix.lower() not in self.supported_image_formats:
                return None

            if path.stat().st_size > self.max_image_size:
                return None

            # Кодування в base64
            with open(path, "rb") as f:
                encoded_data = base64.b64encode(f.read()).decode()

            mime_type = mimetypes.guess_type(str(path))[0]

            return ContentItem(
                content_type=ContentType.IMAGE,
                data=encoded_data,
                metadata={
                    **item.metadata,
                    "original_path": str(path),
                    "mime_type": mime_type,
                    "file_size": path.stat().st_size
                },
                encoding="base64"
            )

        elif isinstance(item.data, bytes):
            # Бінарні дані
            if len(item.data) > self.max_image_size:
                return None

            encoded_data = base64.b64encode(item.data).decode()

            return ContentItem(
                content_type=ContentType.IMAGE,
                data=encoded_data,
                metadata=item.metadata,
                encoding="base64"
            )

        return item

    async def _validate_text(self, item: ContentItem) -> ContentItem | None:
        """Валідація тексту."""
        if isinstance(item.data, str):
            return item

        if isinstance(item.data, Path | str) and Path(item.data).exists():
            path = Path(item.data)
            try:
                with open(path, encoding='utf-8') as f:
                    content = f.read()

                return ContentItem(
                    content_type=ContentType.TEXT,
                    data=content,
                    metadata={
                        **item.metadata,
                        "original_path": str(path),
                        "file_size": path.stat().st_size
                    }
                )
            except Exception:
                return None

        return None

    async def _validate_code(self, item: ContentItem) -> ContentItem | None:
        """Валідація коду."""
        # Код обробляється як текст з додатковими метаданими
        text_item = await self._validate_text(item)
        if text_item:
            text_item.content_type = ContentType.CODE

            # Визначення мови програмування
            if "language" not in text_item.metadata:
                language = self._detect_programming_language(
                    text_item.data,
                    text_item.metadata.get("original_path")
                )
                text_item.metadata["language"] = language

        return text_item

    async def _validate_document(self, item: ContentItem) -> ContentItem | None:
        """Валідація документа."""
        if isinstance(item.data, str | Path):
            path = Path(item.data)
            if not path.exists():
                return None

            if path.suffix.lower() not in self.supported_document_formats:
                return None

            if path.stat().st_size > self.max_document_size:
                return None

            # Для простих текстових форматів
            if path.suffix.lower() in {'.txt', '.md'}:
                return await self._validate_text(item)

            # Для інших форматів поки що повертаємо метадані
            return ContentItem(
                content_type=ContentType.DOCUMENT,
                data=str(path),
                metadata={
                    **item.metadata,
                    "file_type": path.suffix.lower(),
                    "file_size": path.stat().st_size,
                    "needs_extraction": True
                }
            )

        return None

    async def _validate_url(self, item: ContentItem) -> ContentItem | None:
        """Валідація URL."""
        if isinstance(item.data, str) and item.data.startswith(('http://', 'https://')):
            return item
        return None

    def _detect_programming_language(self, code: str, file_path: str | None = None) -> str:
        """Визначення мови програмування."""
        if file_path:
            path = Path(file_path)
            ext_to_lang = {
                '.py': 'python',
                '.js': 'javascript',
                '.ts': 'typescript',
                '.java': 'java',
                '.cpp': 'cpp',
                '.c': 'c',
                '.go': 'go',
                '.rs': 'rust',
                '.cs': 'csharp',
                '.php': 'php',
                '.rb': 'ruby',
                '.sh': 'bash',
                '.sql': 'sql',
                '.html': 'html',
                '.css': 'css',
                '.json': 'json',
                '.xml': 'xml',
                '.yaml': 'yaml',
                '.yml': 'yaml'
            }

            return ext_to_lang.get(path.suffix.lower(), 'unknown')

        # Простий детектор за ключовими словами
        code_lower = code.lower()

        if 'def ' in code_lower or 'import ' in code_lower:
            return 'python'
        elif 'function ' in code_lower or 'const ' in code_lower:
            return 'javascript'
        elif 'public class' in code_lower or 'private class' in code_lower:
            return 'java'
        elif '#include' in code_lower:
            return 'cpp'

        return 'unknown'

    def _select_model(self, preference: str | None, content_items: list[ContentItem]) -> str:
        """Вибір моделі залежно від типу контенту."""
        # Якщо є зображення, використовуємо vision-здатну модель
        has_images = any(item.content_type ==
                         ContentType.IMAGE for item in content_items)

        if preference:
            return preference

        if has_images:
            return "gpt-4o"  # Модель з vision capabilities
        else:
            return "gpt-4o-mini"  # Швидша модель для тексту

    async def _prepare_multimodal_message(
        self,
        content_items: list[ContentItem],
        task: str
    ) -> list[dict[str, Any]]:
        """Підготовка повідомлення для моделі."""
        message_content = []

        # Додаємо завдання
        message_content.append({
            "type": "text",
            "text": task
        })

        # Додаємо контент
        for item in content_items:
            if item.content_type == ContentType.TEXT:
                message_content.append({
                    "type": "text",
                    "text": f"Текст: {item.data}"
                })

            elif item.content_type == ContentType.CODE:
                language = item.metadata.get("language", "unknown")
                message_content.append({
                    "type": "text",
                    "text": f"Код ({language}):\n```{language}\n{item.data}\n```"
                })

            elif item.content_type == ContentType.IMAGE:
                mime_type = item.metadata.get("mime_type", "image/jpeg")
                message_content.append({
                    "type": "image_url",
                    "image_url": {
                        "url": f"data:{mime_type};base64,{item.data}"
                    }
                })

            elif item.content_type == ContentType.URL:
                message_content.append({
                    "type": "text",
                    "text": f"URL: {item.data}"
                })

        return [{"role": "user", "content": message_content}]

    # Допоміжні методи для створення ContentItem

    @staticmethod
    def create_text_item(text: str, metadata: dict | None = None) -> ContentItem:
        """Створити текстовий елемент."""
        return ContentItem(
            content_type=ContentType.TEXT,
            data=text,
            metadata=metadata or {}
        )

    @staticmethod
    def create_image_item(image_path: str | Path, metadata: dict | None = None) -> ContentItem:
        """Створити елемент зображення."""
        return ContentItem(
            content_type=ContentType.IMAGE,
            data=image_path,
            metadata=metadata or {}
        )

    @staticmethod
    def create_code_item(
        code: str,
        language: str | None = None,
        metadata: dict | None = None
    ) -> ContentItem:
        """Створити елемент коду."""
        meta = metadata or {}
        if language:
            meta["language"] = language

        return ContentItem(
            content_type=ContentType.CODE,
            data=code,
            metadata=meta
        )

    @staticmethod
    def create_url_item(url: str, metadata: dict | None = None) -> ContentItem:
        """Створити URL елемент."""
        return ContentItem(
            content_type=ContentType.URL,
            data=url,
            metadata=metadata or {}
        )

    async def _cleanup_impl(self) -> None:
        """Очищення ресурсів мультимодального компонента."""
        if self.logger:
            self.logger.info("Очищення ресурсів мультимодального компонента")
