"""
GitHub Models Client
Клієнт для роботи з        # Конфігурація моделей за завданнями
        self.model_config = {
            "light_analysis": "gpt-4o-mini",      # Легкий аналіз
            "deep_analysis": "gpt-4o",            # Глибокий аналіз
            "behavior_modeling": "gpt-4o",        # Моделювання поведінки
            "code_generation": "gpt-4o",          # Генерація коду
            "reasoning": "gpt-4o",                # Міркування
            "filtering": "gpt-4o-mini",           # Фільтрація файлів
            "summarization": "gpt-4o-mini",       # Підсумки
            "optimization": "gpt-4o",             # Оптимізація
            "architecture": "gpt-4o",             # Архітектурні рішення
            "security": "gpt-4o",                 # Безпека
        }s API з підтримкою reasoning та function calling.
"""

from typing import Any, Union, List, Dict

from dotenv import load_dotenv
from openai import AsyncOpenAI

load_dotenv()


class GitHubModelsClient:
    """Клієнт для взаємодії з GitHub Models API."""

    def __init__(self, token: str):
        """
        Ініціалізація клієнта.

        Args:
            token: GitHub Personal Access Token
        """
        self.token = token
        self.endpoint = "https://models.github.ai/inference"
        self.client = AsyncOpenAI(
            base_url=self.endpoint,
            api_key=token,
        )

        # Доступні моделі
        self.models = {
            "gpt-4o": "gpt-4o",
            "gpt-4o-mini": "gpt-4o-mini",
        }

        # Конфігурація моделей за завданнями
        self.model_config = {
            "light_analysis": "gpt-4o-mini",      # Легкий аналіз
            "deep_analysis": "gpt-4o",            # Глибокий аналіз
            "behavior_modeling": "claude-3-5-sonnet",  # Моделювання поведінки
            "code_generation": "gpt-4o",          # Генерація коду
            "reasoning": "gpt-4o",                # Міркування
            "filtering": "llama-3.1-8b",          # Фільтрація файлів
            "summarization": "phi-3.5-mini",     # Підсумки
            "optimization": "llama-3.1-70b",     # Оптимізація
            "architecture": "claude-3.5-sonnet",  # Архітектурні рішення
            "security": "gpt-4o",                # Безпека
        }

        self.default_model = "gpt-4o-mini"

    def get_model_for_task(self, task_type: str) -> str:
        """
        Повертає оптимальну модель для конкретного завдання.

        Args:
            task_type: Тип завдання

        Returns:
            Назва моделі
        """
        return self.model_config.get(task_type, self.default_model)

    def get_model_full_name(self, model_name: str) -> str:
        """
        Повертає повну назву моделі для API.

        Args:
            model_name: Коротка назва моделі

        Returns:
            Повна назва моделі
        """
        return self.models.get(model_name, self.models[self.default_model])

    async def smart_completion(
        self,
        messages: List[Dict[str, Any]],
        task_type: str,
        temperature: float = 0.7,
        max_tokens: int = 2000,
        **kwargs,
    ) -> dict[str, Any]:
        """
        Виконує completion з автоматичним вибором моделі за типом завдання.

        Args:
            messages: Повідомлення для моделі
            task_type: Тип завдання для вибору оптимальної моделі
            temperature: Температура генерації
            max_tokens: Максимальна кількість токенів
            **kwargs: Додаткові параметри

        Returns:
            Відповідь від моделі
        """
        optimal_model = self.get_model_for_task(task_type)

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
        model: str | None = None,
        temperature: float = 0.7,
        max_tokens: int = 2000,
        tools: list[dict] | None = None,
        tool_choice: str | dict | None = None,
        **kwargs,
    ) -> dict[str, Any]:
        """
        Створює chat completion з GitHub Models.

        Args:
            messages: Список повідомлень
            model: Назва моделі
            temperature: Температура генерації
            max_tokens: Максимальна кількість токенів
            tools: Інструменти для function calling
            tool_choice: Вибір інструментів
            **kwargs: Додаткові параметри

        Returns:
            Відповідь від моделі
        """
        model_name = self.models.get(
            model or self.default_model, self.models[self.default_model]
        )

        request_params = {
            "model": model_name,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
            **kwargs,
        }

        if tools:
            request_params["tools"] = tools
            request_params["tool_choice"] = tool_choice or "auto"

        # type: ignore
        # type: ignore
        response = await self.client.chat.completions.create(**request_params)
        return response

    async def streaming_completion(
        self,
        messages: List[Dict[str, Any]],
        model: str | None = None,
        temperature: float = 0.7,
        max_tokens: int = 2000,
        **kwargs,
    ):
        """
        Створює streaming chat completion.

        Args:
            messages: Список повідомлень
            model: Назва моделі
            temperature: Температура генерації
            max_tokens: Максимальна кількість токенів
            **kwargs: Додаткові параметри

        Yields:
            Частини відповіді
        """
        model_name = self.models.get(
            model or self.default_model, self.models[self.default_model]
        )

        stream = await self.client.chat.completions.create(  # type: ignore
            model=model_name,
            messages=messages,  # type: ignore
            temperature=temperature,
            max_tokens=max_tokens,
            stream=True,
            **kwargs,
        )

        async for chunk in stream:
            if chunk.choices[0].delta.content:
                yield chunk.choices[0].delta.content

    async def function_calling_completion(
        self,
        messages: List[Dict[str, Any]],
        tools: list[dict],
        model: str | None = None,
        **kwargs,
    ) -> dict[str, Any]:
        """
        Виконує completion з function calling.

        Args:
            messages: Список повідомлень
            tools: Доступні інструменти
            model: Назва моделі
            **kwargs: Додаткові параметри

        Returns:
            Відповідь з викликами функцій
        """
        return await self.chat_completion(
            messages=messages, tools=tools, tool_choice="auto", model=model, **kwargs
        )

    async def reasoning_completion(
        self,
        prompt: str,
        system_prompt: str | None = None,
        model: str = "gpt-4o",
        steps: int = 3,
        **kwargs,
    ) -> dict[str, Any]:
        """
        Виконує reasoning completion з багатоетапним міркуванням.

        Args:
            prompt: Основний промпт
            system_prompt: Системний промпт
            model: Назва моделі
            steps: Кількість кроків reasoning
            **kwargs: Додаткові параметри

        Returns:
            Результат reasoning
        """
        system_message = (
            system_prompt
            or """
        Ви - експертний AI асистент з розширеними reasoning здібностями.

        Для кожного завдання:
        1. Проаналізуйте проблему детально
        2. Розбийте на підзавдання
        3. Розв'яжіть кожне підзавдання послідовно
        4. Перевірте логічність рішення
        5. Надайте фінальну відповідь

        Мисліть поетапно та пояснюйте свої міркування.
        """
        )

        messages = [
            {"role": "system", "content": system_message},
            {
                "role": "user",
                "content": f"""
            Виконайте reasoning аналіз наступного завдання у {steps} кроків:

            Завдання: {prompt}

            Поясніть кожен крок вашого міркування і дайте детальну відповідь.
            """,
            },
        ]

        return await self.chat_completion(
            messages=messages,
            model=model,
            temperature=0.3,  # Нижча температура для reasoning
            **kwargs,
        )

    async def code_analysis_completion(
        self, code: str, language: str = "python", analysis_type: str = "all", **kwargs
    ) -> dict[str, Any]:
        """
        Виконує аналіз коду.

        Args:
            code: Код для аналізу
            language: Мова програмування
            analysis_type: Тип аналізу
            **kwargs: Додаткові параметри

        Returns:
            Результат аналізу
        """
        analysis_prompts = {
            "structure": "Проаналізуйте структуру та архітектуру коду",
            "performance": "Проаналізуйте продуктивність та оптимізацію коду",
            "security": "Проаналізуйте безпеку коду та потенційні вразливості",
            "readability": "Проаналізуйте читабельність та якість коду",
            "all": "Проведіть повний аналіз коду: структура, продуктивність, безпека, читабельність",
        }

        analysis_prompt = analysis_prompts.get(
            analysis_type, analysis_prompts["all"])

        messages = [
            {
                "role": "system",
                "content": f"""
                Ви - експертний code reviewer і архітектор програмного забезпечення.
                Аналізуйте код детально та надайте конструктивні поради.

                Мова програмування: {language}
                Тип аналізу: {analysis_prompt}
                """,
            },
            {
                "role": "user",
                "content": f"""
                Будь ласка, проаналізуйте наступний код:

                ```{language}
                {code}
                ```

                Надайте детальний аналіз включаючи:
                1. Сильні сторони
                2. Проблемні місця
                3. Рекомендації для покращення
                4. Конкретні приклади виправлень (якщо потрібно)
                """,
            },
        ]

        return await self.chat_completion(
            messages=messages,
            model="gpt-4o",  # Використовуємо найкращу модель для аналізу
            **kwargs,
        )

    def get_available_models(self) -> list[str]:
        """Повертає список доступних моделей."""
        return list(self.models.keys())

    async def test_connection(self) -> bool:
        """Тестує з'єднання з GitHub Models API."""
        try:
            await self.chat_completion(
                messages=[{"role": "user", "content": "Hello"}], max_tokens=10
            )
            return True
        except Exception:
            return False
