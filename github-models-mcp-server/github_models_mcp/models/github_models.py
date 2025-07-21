"""
GitHub Models Client

Модернізований клієнт для роботи з GitHub Models API з підтримкою reasoning,
smart model selection та покращеною архітектурою.
"""

import asyncio
import os
import time
from typing import Any, Dict, List, Optional, Union

from ..config.settings import get_settings
from ..utils.logger import get_logger

# Lazy import для OpenAI
_openai_client = None

logger = get_logger("github_models_client")


def _get_openai_client(token: str):
    """Lazy import та створення OpenAI клієнта."""
    global _openai_client
    if _openai_client is None:
        try:
            from openai import AsyncOpenAI
            _openai_client = AsyncOpenAI(
                base_url="https://models.github.ai/inference",
                api_key=token,
            )
        except ImportError:
            raise ImportError("Встановіть openai: pip install openai")
    return _openai_client


class GitHubModelsClient:
    """
    Модернізований клієнт для взаємодії з GitHub Models API.

    Особливості:
    - Smart model selection на основі типу завдання
    - Automatic retry з exponential backoff
    - Покращена обробка помилок
    - Метрики та логування
    - Підтримка reasoning моделей (o1-series)
    """

    def __init__(self, token: Optional[str] = None):
        """
        Ініціалізація клієнта.

        Args:
            token: GitHub Personal Access Token
        """
        self.settings = get_settings()
        self.token = token or self.settings.github_token

        if not self.token:
            raise ValueError(
                "GitHub токен не знайдено. Встановіть GITHUB_TOKEN або передайте токен."
            )

        # Ініціалізуємо клієнт лінь
        self._client = None

        # Статистика використання
        self._request_count = 0
        self._error_count = 0
        self._start_time = time.time()

        logger.info("GitHub Models клієнт ініціалізовано")

    @property
    def client(self):
        """Lazy property для OpenAI клієнта."""
        if self._client is None:
            if not self.token:
                raise ValueError("GitHub токен не може бути None")
            self._client = _get_openai_client(self.token)
        return self._client

    def get_model_for_task(self, task_type: str) -> str:
        """
        Повертає оптимальну модель для конкретного завдання.

        Args:
            task_type: Тип завдання

        Returns:
            Назва моделі
        """
        # Розширена карта завдань з настройками
        task_model_map = {
            # Легкі завдання
            "light_analysis": "gpt-4o-mini",
            "filtering": "gpt-4o-mini",
            "summarization": "gpt-4o-mini",
            "simple_qa": "gpt-4o-mini",

            # Складні завдання
            "deep_analysis": "gpt-4o",
            "code_generation": "gpt-4o",
            "optimization": "gpt-4o",
            "architecture": "gpt-4o",
            "security": "gpt-4o",
            "multimodal": "gpt-4o",

            # Reasoning завдання (o1 серія)
            "reasoning": "o1-preview",
            "logic_analysis": "o1-mini",
            "step_by_step": "o1-mini",
            "complex_reasoning": "o1-preview",
            "math": "o1-preview",
            "coding_problems": "o1-preview",

            # Behavior modeling
            "behavior_modeling": "gpt-4o",
            "pattern_analysis": "gpt-4o",
        }

        model = task_model_map.get(
            task_type, self.settings.models.default_model)
        logger.debug(f"Вибрано модель {model} для завдання {task_type}")
        return model

    def get_available_models(self) -> Dict[str, str]:
        """Повертає список доступних моделей."""
        return self.settings.models.models.copy()

    async def smart_completion(
        self,
        messages: List[Dict[str, Any]],
        task_type: str,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        **kwargs,
    ) -> Dict[str, Any]:
        """
        Виконує completion з автоматичним вибором моделі за типом завдання.

        Args:
            messages: Повідомлення для моделі
            task_type: Тип завдання для вибору оптимальної моделі
            temperature: Температура генерації (опціонально)
            max_tokens: Максимальна кількість токенів (опціонально)
            **kwargs: Додаткові параметри

        Returns:
            Відповідь від моделі
        """
        optimal_model = self.get_model_for_task(task_type)

        # Автоматично налаштовуємо параметри для reasoning моделей
        if optimal_model.startswith("o1-"):
            # o1 моделі не підтримують temperature та system messages
            kwargs.pop("temperature", None)
            temperature = None
            # Перетворюємо system message в user message для o1
            if messages and messages[0].get("role") == "system":
                system_content = messages[0]["content"]
                messages = messages[1:]
                if messages and messages[0].get("role") == "user":
                    messages[0]["content"] = f"{system_content}\n\n{messages[0]['content']}"
                else:
                    messages.insert(
                        0, {"role": "user", "content": system_content})

        return await self.chat_completion(
            messages=messages,
            model=optimal_model,
            temperature=temperature,
            max_tokens=max_tokens,
            **kwargs,
        )

    async def chat_completion(
        self,
        messages: List[Dict[str, Any]],
        model: Optional[str] = None,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        tools: Optional[List[Dict]] = None,
        tool_choice: Optional[Union[str, Dict]] = None,
        stream: bool = False,
        retry_count: int = 3,
        **kwargs,
    ) -> Dict[str, Any]:
        """
        Створює chat completion з GitHub Models.

        Args:
            messages: Список повідомлень
            model: Назва моделі
            temperature: Температура генерації
            max_tokens: Максимальна кількість токенів
            tools: Інструменти для function calling
            tool_choice: Вибір інструментів
            stream: Потокова відповідь
            retry_count: Кількість спроб при помилці
            **kwargs: Додаткові параметри

        Returns:
            Відповідь від моделі
        """
        # Використовуємо модель за замовчуванням якщо не вказано
        if not model:
            model = self.settings.models.default_model

        # Отримуємо повну назву моделі
        full_model_name = self.settings.models.models.get(model, model)

        # Параметри запиту
        request_params = {
            "model": full_model_name,
            "messages": messages,
            "stream": stream,
            **kwargs
        }

        # Додаємо параметри якщо вказані
        if temperature is not None:
            request_params["temperature"] = temperature
        if max_tokens is not None:
            request_params["max_tokens"] = max_tokens
        if tools is not None:
            request_params["tools"] = tools
        if tool_choice is not None:
            request_params["tool_choice"] = tool_choice

        # Видаляємо temperature для o1 моделей
        if full_model_name.startswith("o1-") and "temperature" in request_params:
            del request_params["temperature"]

        # Виконуємо запит з retry логікою
        last_exception: Optional[Exception] = None
        for attempt in range(retry_count + 1):
            try:
                self._request_count += 1

                logger.debug(
                    f"Запит до {full_model_name}, спроба {attempt + 1}")

                response = await self.client.chat.completions.create(**request_params)

                if stream:
                    return response
                else:
                    # Конвертуємо в dict для зручності
                    return {
                        "choices": [
                            {
                                "message": {
                                    "role": choice.message.role,
                                    "content": choice.message.content,
                                    "tool_calls": choice.message.tool_calls,
                                },
                                "finish_reason": choice.finish_reason,
                                "index": choice.index,
                            }
                            for choice in response.choices
                        ],
                        "usage": {
                            "prompt_tokens": response.usage.prompt_tokens,
                            "completion_tokens": response.usage.completion_tokens,
                            "total_tokens": response.usage.total_tokens,
                        } if response.usage else None,
                        "model": response.model,
                        "id": response.id,
                        "created": response.created,
                    }

            except Exception as e:
                last_exception = e
                self._error_count += 1

                if attempt < retry_count:
                    wait_time = 2 ** attempt  # Exponential backoff
                    logger.warning(
                        f"Помилка в спробі {attempt + 1}: {e}. Очікування {wait_time}с")
                    await asyncio.sleep(wait_time)
                else:
                    logger.error(f"Всі спроби вичерпано. Остання помилка: {e}")

        if last_exception:
            raise last_exception
        else:
            raise Exception("Невідома помилка під час запиту до API")

    async def stream_completion(
        self,
        messages: List[Dict[str, Any]],
        model: Optional[str] = None,
        **kwargs,
    ):
        """
        Потокове отримання відповіді від моделі.

        Args:
            messages: Список повідомлень
            model: Назва моделі
            **kwargs: Додаткові параметри

        Yields:
            Частини відповіді
        """
        # Використовуємо модель за замовчуванням якщо не вказано
        if not model:
            model = self.settings.models.default_model

        # Отримуємо повну назву моделі
        full_model_name = self.settings.models.models.get(model, model)

        # Параметри запиту
        request_params = {
            "model": full_model_name,
            "messages": messages,
            "stream": True,
            **kwargs
        }

        # Видаляємо temperature для o1 моделей
        if full_model_name.startswith("o1-") and "temperature" in request_params:
            del request_params["temperature"]

        try:
            self._request_count += 1
            logger.debug(f"Streaming запит до {full_model_name}")

            stream = await self.client.chat.completions.create(**request_params)

            async for chunk in stream:
                if chunk.choices and chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content

        except Exception as e:
            self._error_count += 1
            logger.error(f"Помилка в streaming запиті: {e}")
            raise

    def get_stats(self) -> Dict[str, Any]:
        """Повертає статистику використання клієнта."""
        uptime = time.time() - self._start_time

        return {
            "request_count": self._request_count,
            "error_count": self._error_count,
            "error_rate": self._error_count / max(self._request_count, 1),
            "uptime_seconds": uptime,
            "requests_per_second": self._request_count / max(uptime, 1),
        }

    def __repr__(self) -> str:
        """Представлення клієнта."""
        stats = self.get_stats()
        return (
            f"GitHubModelsClient("
            f"requests={stats['request_count']}, "
            f"errors={stats['error_count']}, "
            f"uptime={stats['uptime_seconds']:.1f}s"
            f")"
        )
