"""
WebSocket event handlers
Обробники подій WebSocket
"""

import time
from flask import Request, request
from flask_socketio import SocketIO, emit
from typing import Optional, cast, Any, Dict, Tuple

from ..agents import AgentManager
from ..core.logger import get_websocket_logger
from ..agents.status import AgentStatus, AgentState

logger = get_websocket_logger()

# Глобальні об'єкти
socketio_instance: Optional[SocketIO] = None
agent_manager: Optional[AgentManager] = None


def get_client_id() -> str:
    """Отримання ID клієнта."""
    flask_request = cast(Request, request)
    return getattr(flask_request, 'sid', 'unknown')


def detect_auto_mode(message: str, context: dict) -> str:
    """Автоматичне визначення режиму на основі повідомлення та контексту."""
    message_text = message.lower()
    
    # Ключові слова для визначення режиму
    patterns = {
        'debug': [
            'помилка', 'ошибка', 'error', 'баг', 'bug', 'не працює', 'не работает', 
            'проблема', 'виправ', 'исправь', 'відладка', 'отладка', 'debug', 
            'виключення', 'исключение', 'exception', 'падає', 'падает', 'crash'
        ],
        'analyze': [
            'аналіз', 'анализ', 'analyze', 'проаналізуй', 'проанализируй', 
            'розберися', 'разберись', 'що робить', 'что делает', 'як працює', 
            'как работает', 'поясни', 'объясни', 'explain', 'зрозуміти', 'понять', 
            'розбір', 'разбор', 'структура', 'алгоритм'
        ],
        'review': [
            'ревю', 'review', 'перевір', 'проверь', 'подивись', 'посмотри', 
            'оціни', 'оцени', 'покращ', 'улучши', 'optimize', 'рефакторинг', 
            'refactor', 'код-ревю', 'якість', 'качество', 'best practices'
        ],
        'code': [
            'напиши', 'создай', 'створи', 'згенеруй', 'сгенерируй', 'write', 
            'create', 'generate', 'код', 'code', 'функція', 'функция', 'function', 
            'клас', 'класс', 'class', 'метод', 'method', 'реалізуй', 'реализуй', 'implement'
        ]
    }
    
    # Перевіряємо наявність ключових слів
    for mode, keywords in patterns.items():
        for keyword in keywords:
            if keyword in message_text:
                return mode
    
    # Якщо є активний файл з кодом, за замовчуванням режим analyze
    active_file = context.get('activeFile')
    if active_file and active_file.get('content') and active_file.get('content').strip():
        return 'analyze'
    
    # За замовчуванням режим chat
    return 'chat'


def execute_agent_method(method_name: str, data: dict) -> Tuple[Optional[Dict], Optional[str]]:
    """Виконання методу агента з обробкою помилок.

    Args:
        method_name: Ім'я методу агента для виклику
        data: Дані для передачі агенту

    Returns:
        Tuple[Optional[dict], Optional[str]]: Результат та помилка якщо є
    """
    if agent_manager is None:
        return None, "Agent manager not initialized"

    method = getattr(agent_manager, method_name, None)
    if method is None:
        return None, f"Method {method_name} not found in agent manager"

    try:
        # Для різних агентів використовуються різні параметри
        if method_name == 'execute_ultra_deep_agent':
            result = method(
                project_path=data.get(
                    'project_path', '/workspaces/codespaces-models'),
                analysis_prompt=data.get('analysis_prompt', data.get('query', 'Виконай комплексний аналіз проекту')),
                model=data.get('model', 'gpt-4')
            )
        elif method_name == 'execute_behavior_agent':
            result = method(
                behavior_data=data.get(
                    'behavior_data', {'query': data.get('query', '')}),
                analysis_type=data.get('analysis_type', 'pattern_analysis'),
                model=data.get('model', 'gpt-4')
            )
        else:
            # Для reasoning та code generation агентів
            result = method(
                query=data['query'],
                model=data.get('model', 'gpt-4')
            )
        return result, None
    except Exception as e:
        return None, str(e)


def get_task_status(task_id: str) -> Tuple[Optional[AgentStatus], Optional[str]]:
    """Перевірка статусу завдання з обробкою помилок.

    Returns:
        Tuple[Optional[AgentStatus], Optional[str]]: Статус та помилка якщо є
    """
    if agent_manager is None:
        return None, "Agent manager not initialized"

    if not hasattr(agent_manager, 'executor') or agent_manager.executor is None:
        return None, "Agent executor not initialized"

    try:
        status = agent_manager.executor.get_task_status(task_id)
        if status is None:
            return None, f"Task status not found for task {task_id}"

        if not isinstance(status, AgentStatus):
            return None, f"Invalid status type for task {task_id}"

        return status, None
    except Exception as e:
        return None, str(e)


def check_task_status(task_id: str) -> Optional[AgentStatus]:
    """Перевірка статусу завдання."""
    status, error = get_task_status(task_id)
    if error:
        logger.error(error)
    return status


def _start_progress_monitoring(task_id: str, agent_type: str):
    """Запуск моніторингу прогресу виконання завдання."""
    if socketio_instance is None:
        logger.error("Socketio not initialized")
        return

    while True:
        try:
            status = check_task_status(task_id)
            if status is None:
                break

            # Відправка оновлення статусу
            socketio_instance.emit('agent_progress', status.to_dict())

            # Перевірка чи завершено
            if status.state is not None and isinstance(status.state, AgentState):
                if status.state.is_finished():
                    break

            # Затримка перед наступною перевіркою
            time.sleep(1)

        except Exception as e:
            logger.error(f"Помилка моніторингу прогресу: {str(e)}")
            break


def websocket_agent_handler(agent_name: str, method_name: str):
    """Декоратор для обробки WebSocket запитів до агентів.

    Args:
        agent_name: Назва агента для логування та повідомлень
        method_name: Ім'я методу агента для виклику
    """
    def decorator(handler):
        def wrapper(data):
            try:
                result, error = execute_agent_method(method_name, data)
                if error:
                    emit('error', {
                        'type': 'agent_error',
                        'agent': agent_name,
                        'message': error
                    })
                    return

                if isinstance(result, dict) and 'task_id' in result:
                    # Відправка початкового статусу
                    emit('agent_started', {
                        'agent': agent_name,
                        'task_id': result.get('task_id'),
                        'message': result.get('message', '')
                    })

                    # Запуск моніторингу прогресу
                    _start_progress_monitoring(result['task_id'], agent_name)
                else:
                    emit('error', {
                        'type': 'agent_error',
                        'agent': agent_name,
                        'message': 'Invalid result format from agent'
                    })
            except Exception as e:
                logger.error(f"Error in {agent_name} handler: {str(e)}")
                emit('error', {
                    'type': 'agent_error',
                    'agent': agent_name,
                    'message': str(e)
                })
        return wrapper
    return decorator


def register_websocket_handlers(socketio: SocketIO):
    """Реєстрація всіх WebSocket обробників."""
    global agent_manager, socketio_instance
    agent_manager = AgentManager()
    socketio_instance = socketio

    @socketio.on('connect')
    def handle_connect():
        """Обробка підключення клієнта."""
        client_id = get_client_id()
        logger.info(f"Клієнт підключено: {client_id}")
        emit('status', {
            'type': 'connection',
            'message': 'Підключення до сервера успішне',
            'client_id': client_id
        })

    @socketio.on('disconnect')
    def handle_disconnect():
        """Обробка відключення клієнта."""
        client_id = get_client_id()
        logger.info(f"Клієнт відключено: {client_id}")

    @socketio.on('start_reasoning_agent')
    @websocket_agent_handler('reasoning', 'execute_reasoning_agent')
    def handle_start_reasoning_agent(data):
        """Запуск reasoning агента через WebSocket."""
        pass

    @socketio.on('start_ultra_deep_analysis')
    @websocket_agent_handler('ultra_deep', 'execute_ultra_deep_agent')
    def handle_start_ultra_deep_analysis(data):
        """Запуск ultra deep аналізу через WebSocket."""
        pass

    @socketio.on('start_behavior_modeling')
    @websocket_agent_handler('behavior', 'execute_behavior_agent')
    def handle_start_behavior_modeling(data):
        """Запуск behavior modeling через WebSocket."""
        pass

    @socketio.on('start_code_generation')
    @websocket_agent_handler('code_generation', 'execute_code_generation_agent')
    def handle_start_code_generation(data):
        """Запуск code generation через WebSocket."""
        pass

    @socketio.on('start_integrated_analysis')
    @websocket_agent_handler('integrated', 'execute_integrated_analysis')
    def handle_start_integrated_analysis(data):
        """Запуск інтегрованого аналізу через WebSocket."""
        pass

    @socketio.on('start_multimodal_analysis')
    @websocket_agent_handler('multimodal', 'execute_multimodal_analysis')
    def handle_start_multimodal_analysis(data):
        """Запуск мультимодального аналізу через WebSocket."""
        pass

    @socketio.on('check_task_status')
    def handle_check_task_status(data):
        """Отримання статусу завдання."""
        try:
            if not data or 'task_id' not in data:
                emit('error', {
                    'type': 'validation_error',
                    'message': 'Не вказано ID завдання'
                })
                return

            status = check_task_status(data['task_id'])
            if status is not None:
                emit('task_status', status.to_dict())
            else:
                emit('error', {
                    'type': 'status_error',
                    'message': 'Status not found'
                })

        except Exception as e:
            logger.error(f"Error checking task status: {str(e)}")
            emit('error', {
                'type': 'status_error',
                'message': str(e)
            })

    @socketio.on('send_message')
    def handle_send_message(data):
        """Обробка повідомлення чату з підтримкою різних режимів та автоматичного визначення."""
        try:
            logger.info(f"Отримано повідомлення чату: {data}")

            if not data or 'message' not in data:
                emit('error', {
                    'type': 'validation_error',
                    'message': 'Повідомлення не може бути порожнім'
                })
                return

            message = data['message']
            model = data.get('model', 'gpt-4o-mini')
            mode = data.get('mode', 'chat')
            auto_mode = data.get('autoMode', False)
            context = data.get('context', {})

            logger.info(f"Режим чату: {mode}, модель: {model}, автомат: {auto_mode}")

            # Автоматичне визначення режиму якщо увімкнено
            if auto_mode:
                mode = detect_auto_mode(message, context)
                logger.info(f"Автоматично визначений режим: {mode}")

            # Обробка різних режимів через агентів
            if mode == 'chat':
                # Звичайний чат через reasoning агента
                result, error = execute_agent_method('execute_reasoning_agent', {
                    'query': message,
                    'model': model
                })
                
                if error:
                    # Fallback відповідь якщо агент недоступний
                    emit('response', {
                        'type': 'simple_chat',
                        'message': f"� Вибачте, сервіс тимчасово недоступний. Помилка: {error}"
                    })
                else:
                    emit('response', {'type': 'chat_response', 'data': result})

            elif mode == 'code':
                # Генерація коду
                result, error = execute_agent_method('execute_code_generation_agent', {
                    'query': message,
                    'model': model
                })
                if error:
                    emit('error', {'type': 'agent_error', 'message': error})
                else:
                    emit('response', {'type': 'code_response', 'data': result})

            elif mode == 'analyze':
                # Аналіз коду
                active_file = context.get('activeFile')
                if active_file and active_file.get('content'):
                    analysis_query = f"Проаналізуй цей код:\n\nФайл: {active_file.get('name', 'unknown')}\n\n{active_file.get('content', '')}\n\nЗапитання користувача: {message}"
                else:
                    analysis_query = f"Проаналізуй та поясни: {message}"
                    
                result, error = execute_agent_method('execute_ultra_deep_agent', {
                    'analysis_prompt': analysis_query,
                    'project_path': '/workspaces/codespaces-models',
                    'model': model
                })
                if error:
                    emit('error', {'type': 'agent_error', 'message': error})
                else:
                    emit('response', {'type': 'analysis_response', 'data': result})

            elif mode == 'debug':
                # Дебаг коду
                active_file = context.get('activeFile')
                if active_file and active_file.get('content'):
                    debug_query = f"Знайди та виправ помилки в коді:\n\nФайл: {active_file.get('name', 'unknown')}\n\n{active_file.get('content', '')}\n\nОпис проблеми: {message}"
                else:
                    debug_query = f"Допоможи з дебагом: {message}"
                    
                result, error = execute_agent_method('execute_reasoning_agent', {
                    'query': debug_query,
                    'model': model
                })
                if error:
                    emit('error', {'type': 'agent_error', 'message': error})
                else:
                    emit('response', {'type': 'debug_response', 'data': result})

            elif mode == 'review':
                # Code review
                active_file = context.get('activeFile')
                if active_file and active_file.get('content'):
                    review_query = f"Зроби детальний code review:\n\nФайл: {active_file.get('name', 'unknown')}\n\n{active_file.get('content', '')}\n\nДодаткові вимоги: {message}"
                else:
                    review_query = f"Зроби code review: {message}"
                    
                result, error = execute_agent_method('execute_behavior_agent', {
                    'query': review_query,
                    'behavior_data': {'query': review_query, 'context': context},
                    'analysis_type': 'code_review',
                    'model': model
                })
                if error:
                    emit('error', {'type': 'agent_error', 'message': error})
                else:
                    emit('response', {'type': 'review_response', 'data': result})
            else:
                emit('error', {
                    'type': 'validation_error',
                    'message': f'Невідомий режим: {mode}'
                })

        except Exception as e:
            logger.error(f"Помилка обробки повідомлення: {str(e)}")
            emit('error', {
                'type': 'message_error',
                'message': f'Помилка обробки повідомлення: {str(e)}'
            })

    @socketio.on('stop_task')
    def handle_stop_task(data):
        """Зупинка виконання завдання."""
        try:
            if not data or 'task_id' not in data:
                emit('error', {
                    'type': 'validation_error',
                    'message': 'Не вказано ID завдання'
                })
                return

            if agent_manager is None or not hasattr(agent_manager, 'executor'):
                emit('error', {
                    'type': 'initialization_error',
                    'message': 'Agent executor not initialized'
                })
                return

            success = agent_manager.executor.stop_agent(data['task_id'])
            emit('task_stopped', {
                'task_id': data['task_id'],
                'success': success
            })

        except Exception as e:
            logger.error(f"Error stopping task: {str(e)}")
            emit('error', {
                'type': 'stop_error',
                'message': str(e)
            })
