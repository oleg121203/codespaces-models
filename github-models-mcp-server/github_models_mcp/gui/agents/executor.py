"""
Agent executor for running agent tasks
Виконавець агентів для запуску завдань
"""

import asyncio
import threading
import inspect
from collections.abc import Callable
from datetime import datetime
from typing import Any, Coroutine

from ..core.logger import get_agent_logger
from .status import AgentState, StatusTracker


class AgentExecutor:
    """Виконавець агентів."""

    def __init__(self, status_tracker: StatusTracker):
        self.status_tracker = status_tracker
        self.logger = get_agent_logger('executor')
        self._running_tasks: dict[str, threading.Thread] = {}

    def execute_agent(
        self,
        agent_name: str,
        agent_function: Callable,
        args: tuple = (),
        kwargs: dict[str, Any] | None = None,
        progress_callback: Callable | None = None
    ) -> str:
        """
        Виконання агента у окремому потоці.

        Args:
            agent_name: Назва агента
            agent_function: Функція агента для виконання
            args: Позиційні аргументи
            kwargs: Іменовані аргументи
            progress_callback: Callback для оновлення прогресу

        Returns:
            ID завдання
        """
        # Встановлення значення за замовчуванням для kwargs
        if kwargs is None:
            kwargs = {}

        # Створення статусу агента
        status = self.status_tracker.create_status(agent_name)
        if status is not None:
            status.set_running("Ініціалізація агента...")

        # Створення унікального ID завдання
        task_id = f"{agent_name}_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

        # Wrapper функція для виконання в потоці
        def _execute_wrapper():
            try:
                self.logger.info(f"Запуск агента {agent_name} з ID {task_id}")

                if status is not None:
                    # Оновлення статусу
                    status.update_progress(10, "Виконання агента...")

                # Перевіряємо чи функція асинхронна
                if inspect.iscoroutinefunction(agent_function):
                    # Виконуємо асинхронну функцію в новому event loop
                    try:
                        # Створюємо новий event loop для цього потоку
                        loop = asyncio.new_event_loop()
                        asyncio.set_event_loop(loop)
                        result = loop.run_until_complete(
                            agent_function(*args, **kwargs))
                        loop.close()
                    except Exception as e:
                        self.logger.error(
                            f"Помилка виконання асинхронної функції: {str(e)}")
                        raise
                else:
                    # Виконання синхронної функції
                    result = agent_function(*args, **kwargs)

                if status is not None:
                    # Успішне завершення
                    status.set_completed("Агент успішно завершено")
                    self.logger.info(f"Агент {agent_name} успішно завершено")

                    # Збереження результату в метадані
                    try:
                        if hasattr(status, 'metadata') and status.metadata is not None:
                            status.metadata['result'] = result
                    except Exception as e:
                        self.logger.error(
                            f"Помилка збереження результату: {str(e)}")
                else:
                    # Виконання без статусу
                    self.logger.info(
                        f"Агент {agent_name} успішно завершено (без статусу)")

            except Exception as e:
                # Помилка виконання
                error_msg = f"Помилка виконання агента: {str(e)}"
                if status is not None:
                    status.set_error(error_msg)
                self.logger.error(
                    f"Помилка в агенті {agent_name}: {str(e)}", exc_info=True)

            finally:
                # Видалення з списку виконуваних завдань
                if task_id in self._running_tasks:
                    del self._running_tasks[task_id]

        # Створення та запуск потоку
        thread = threading.Thread(
            target=_execute_wrapper,
            name=f"Agent-{agent_name}",
            daemon=True
        )

        # Збереження потоку
        self._running_tasks[task_id] = thread

        # Запуск потоку
        thread.start()

        return task_id

    def stop_agent(self, task_id: str) -> bool:
        """
        Зупинка виконання агента.

        Args:
            task_id: ID завдання

        Returns:
            True якщо агент був зупинений
        """
        if task_id in self._running_tasks:
            thread = self._running_tasks[task_id]

            # Примітка: Python потоки не можна зупинити примусово
            # Можна тільки встановити флаг для graceful shutdown
            self.logger.warning(
                f"Запит на зупинку агента {task_id} - потік буде завершено після поточної операції")

            # Оновлення статусу
            agent_name = task_id.split('_')[0]
            status = self.status_tracker.get_status(agent_name)
            if status:
                status.state = AgentState.STOPPED
                status.message = "Агент зупинено користувачем"

            return True

        return False

    def get_running_tasks(self) -> dict[str, str]:
        """Отримання списку виконуваних завдань."""
        return {
            task_id: thread.name
            for task_id, thread in self._running_tasks.items()
            if thread.is_alive()
        }

    def cleanup_finished_tasks(self):
        """Очищення завершених завдань."""
        finished_tasks = [
            task_id for task_id, thread in self._running_tasks.items()
            if not thread.is_alive()
        ]

        for task_id in finished_tasks:
            del self._running_tasks[task_id]

    def get_task_status(self, task_id: str) -> dict[str, Any] | None:
        """Отримання статусу конкретного завдання."""
        agent_name = task_id.split('_')[0]
        status = self.status_tracker.get_status(agent_name)

        if status:
            task_info = status.to_dict()
            task_info['task_id'] = task_id
            task_info['is_running'] = task_id in self._running_tasks
            return task_info

        return None


class AsyncAgentExecutor:
    """Асинхронний виконавець агентів."""

    def __init__(self, status_tracker: StatusTracker):
        self.status_tracker = status_tracker
        self.logger = get_agent_logger('async_executor')
        self._running_tasks: dict[str, asyncio.Task] = {}

    async def execute_agent_async(
        self,
        agent_name: str,
        agent_coroutine: Callable,
        *args,
        **kwargs
    ) -> str:
        """
        Асинхронне виконання агента.

        Args:
            agent_name: Назва агента
            agent_coroutine: Асинхронна функція агента
            args: Позиційні аргументи
            kwargs: Іменовані аргументи

        Returns:
            ID завдання
        """
        # Створення статусу агента
        status = self.status_tracker.create_status(agent_name)
        if status is not None:
            status.set_running("Асинхронний запуск агента...")

        # Створення унікального ID завдання
        task_id = f"{agent_name}_async_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

        # Wrapper корутина
        async def _execute_wrapper():
            try:
                self.logger.info(
                    f"Асинхронний запуск агента {agent_name} з ID {task_id}")

                if status is not None:
                    status.update_progress(
                        10, "Виконання асинхронного агента...")

                # Виконання агента
                result = await agent_coroutine(*args, **kwargs)

                # Успішне завершення
                if status is not None:
                    status.set_completed("Асинхронний агент успішно завершено")
                self.logger.info(
                    f"Асинхронний агент {agent_name} успішно завершено")

                # Збереження результату
                if status is not None:
                    try:
                        if hasattr(status, 'metadata') and status.metadata is not None:
                            status.metadata['result'] = result
                    except Exception as e:
                        self.logger.error(
                            f"Помилка збереження результату: {str(e)}")

            except Exception as e:
                error_msg = f"Помилка асинхронного агента: {str(e)}"
                status.set_error(error_msg)
                self.logger.error(
                    f"Помилка в асинхронному агенті {agent_name}: {str(e)}", exc_info=True)

            finally:
                # Видалення з списку завдань
                if task_id in self._running_tasks:
                    del self._running_tasks[task_id]

        # Створення та запуск завдання
        task = asyncio.create_task(_execute_wrapper())
        self._running_tasks[task_id] = task

        return task_id

    async def stop_agent_async(self, task_id: str) -> bool:
        """Асинхронна зупинка агента."""
        if task_id in self._running_tasks:
            task = self._running_tasks[task_id]
            task.cancel()

            try:
                await task
            except asyncio.CancelledError:
                pass

            # Оновлення статусу
            agent_name = task_id.split('_')[0]
            status = self.status_tracker.get_status(agent_name)
            if status:
                status.state = AgentState.STOPPED
                status.message = "Асинхронний агент зупинено"

            return True

        return False
