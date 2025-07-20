"""
WebSocket event handlers
Обробники подій WebSocket
"""

import asyncio
import time
from flask import Request, request
from flask_socketio import SocketIO, emit
from typing import Optional, cast, Any

from ..agents import AgentManager
from ..core.logger import get_websocket_logger
from ..agents.status import AgentStatus, AgentState

# Глобальні об'єкти
socketio_instance: Optional[SocketIO] = None
agent_manager: Optional[AgentManager] = None


def get_client_id() -> str:
    """Отримання ID клієнта."""
    flask_request = cast(Request, request)
    return getattr(flask_request, 'sid', 'unknown')


def execute_agent(agent_name: str, agent_func: str, data: dict) -> Optional[dict]:
    """Виконання агента з необхідними перевірками.
    
    Args:
        agent_name: Назва агента для логів
        agent_func: Ім'я методу агента для виклику
        data: Дані для передачі агенту
    """
    client_id = get_client_id()
    logger.info(f"Запуск {agent_name} від клієнта {client_id}")
    
    # Валідація даних
    if not data or 'query' not in data:
        emit('error', {
            'type': 'validation_error',
            'message': 'Не вказано запит для аналізу'
        })
        return None
        
    # Перевірка наявності agent_manager
    mgr = ensure_agent_manager()
    if mgr is None:
        return None
        
    # Отримання і виклик методу агента
    agent_method = getattr(mgr, agent_func, None)
    if agent_method is None:
        logger.error(f"Method {agent_func} not found in agent manager")
        emit('error', {
            'type': 'agent_error',
            'message': f'Agent method {agent_func} not available'
        })
        return None
        
    try:
        result = agent_method(
            query=data['query'],
            model=data.get('model', 'gpt-4')
        )
        return result
    except Exception as e:
        logger.error(f"Error executing {agent_name}: {str(e)}")
        emit('error', {
            'type': 'agent_error',
            'agent': agent_name,
            'message': str(e)
        })
        return None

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

def execute_agent_method(method_name: str, data: dict) -> tuple[Optional[dict], Optional[str]]:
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
        result = method(
            query=data['query'],
            model=data.get('model', 'gpt-4')
        )
        return result, None
    except Exception as e:
        return None, str(e)

def get_task_status(task_id: str) -> tuple[Optional[AgentStatus], Optional[str]]:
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
logger = get_websocket_logger()

# Глобальний менеджер агентів
agent_manager = None


def register_websocket_handlers(socketio: SocketIO):
    """Реєстрація всіх WebSocket обробників."""
    global agent_manager, socketio_instance
    agent_manager = AgentManager()
    socketio_instance = socketio

    def ensure_agent_manager() -> Optional[AgentManager]:
        """Перевірка наявності та повернення agent_manager."""
        if agent_manager is None:
            logger.error("Agent manager is not initialized")
            emit('error', {
                'type': 'initialization_error',
                'message': 'Agent manager is not initialized'
            })
            return None
        return agent_manager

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

        except Exception as e:
            logger.error(f"Помилка запуску reasoning агента: {str(e)}")
            emit('error', {
                'type': 'agent_error',
                'agent': 'reasoning',
                'message': str(e)
            })

    @socketio.on('start_ultra_deep_analysis')
    def handle_start_ultra_deep_analysis(data):
        """Запуск ultra deep аналізу через WebSocket."""
        try:
            logger.info(f"Запуск ultra deep аналізу від клієнта {request.sid}")

            if not data or 'project_path' not in data:
                emit('error', {
                    'type': 'validation_error',
                    'message': 'Не вказано шлях до проекту'
                })
                return

            result = agent_manager.execute_ultra_deep_agent(
                project_path=data['project_path'],
                analysis_type=data.get('analysis_type', 'comprehensive'),
                model=data.get('model', 'gpt-4o')
            )

            emit('agent_started', {
                'agent': 'ultra_deep',
                'task_id': result['task_id'],
                'message': result['message']
            })

            _start_progress_monitoring(result['task_id'], 'ultra_deep')

        except Exception as e:
            logger.error(f"Помилка запуску ultra deep аналізу: {str(e)}")
            emit('error', {
                'type': 'agent_error',
                'agent': 'ultra_deep',
                'message': str(e)
            })

    @socketio.on('start_behavior_modeling')
    def handle_start_behavior_modeling(data):
        """Запуск behavior modeling через WebSocket."""
        try:
            logger.info(f"Запуск behavior modeling від клієнта {request.sid}")

            if not data or 'behavior_data' not in data:
                emit('error', {
                    'type': 'validation_error',
                    'message': 'Не вказано дані поведінки'
                })
                return

            result = agent_manager.execute_behavior_agent(
                behavior_data=data['behavior_data'],
                analysis_type=data.get('analysis_type', 'pattern_analysis'),
                model=data.get('model', 'gpt-4o')
            )

            emit('agent_started', {
                'agent': 'behavior_modeling',
                'task_id': result['task_id'],
                'message': result['message']
            })

            _start_progress_monitoring(result['task_id'], 'behavior_modeling')

        except Exception as e:
            logger.error(f"Помилка запуску behavior modeling: {str(e)}")
            emit('error', {
                'type': 'agent_error',
                'agent': 'behavior_modeling',
                'message': str(e)
            })

    @socketio.on('start_code_generation')
    def handle_start_code_generation(data):
        """Запуск code generation через WebSocket."""
        try:
            logger.info(f"Запуск code generation від клієнта {request.sid}")

            if not data or 'requirements' not in data:
                emit('error', {
                    'type': 'validation_error',
                    'message': 'Не вказано вимоги до коду'
                })
                return

            result = agent_manager.execute_code_generation_agent(
                requirements=data['requirements'],
                language=data.get('language', 'python'),
                style=data.get('style', 'clean'),
                model=data.get('model', 'gpt-4o-mini')
            )

            emit('agent_started', {
                'agent': 'code_generation',
                'task_id': result['task_id'],
                'message': result['message']
            })

            _start_progress_monitoring(result['task_id'], 'code_generation')

        except Exception as e:
            logger.error(f"Помилка запуску code generation: {str(e)}")
            emit('error', {
                'type': 'agent_error',
                'agent': 'code_generation',
                'message': str(e)
            })

    @socketio.on('start_integrated_analysis')
    def handle_start_integrated_analysis(data):
        """Запуск інтегрованого аналізу через WebSocket."""
        try:
            logger.info(
                f"Запуск інтегрованого аналізу від клієнта {request.sid}")

            if not data or 'project_path' not in data:
                emit('error', {
                    'type': 'validation_error',
                    'message': 'Не вказано шлях до проекту'
                })
                return

            result = agent_manager.execute_integrated_analysis(
                project_path=data['project_path'],
                analysis_options=data.get('analysis_options', {}),
                model=data.get('model', 'gpt-4o')
            )

            emit('agent_started', {
                'agent': 'integrated',
                'task_id': result['task_id'],
                'message': result['message']
            })

            _start_progress_monitoring(result['task_id'], 'integrated')

        except Exception as e:
            logger.error(f"Помилка запуску інтегрованого аналізу: {str(e)}")
            emit('error', {
                'type': 'agent_error',
                'agent': 'integrated',
                'message': str(e)
            })

    @socketio.on('start_multimodal_analysis')
    def handle_start_multimodal_analysis(data):
        """Запуск мультимодального аналізу через WebSocket."""
        try:
            logger.info(
                f"Запуск мультимодального аналізу від клієнта {request.sid}")

            if not data or 'content' not in data:
                emit('error', {
                    'type': 'validation_error',
                    'message': 'Не вказано контент для аналізу'
                })
                return

            result = agent_manager.execute_multimodal_analysis(
                content=data['content'],
                content_type=data.get('content_type', 'mixed'),
                model=data.get('model', 'gpt-4o')
            )

            emit('agent_started', {
                'agent': 'multimodal',
                'task_id': result['task_id'],
                'message': result['message']
            })

            _start_progress_monitoring(result['task_id'], 'multimodal')

        except Exception as e:
            logger.error(f"Помилка запуску мультимодального аналізу: {str(e)}")
            emit('error', {
                'type': 'agent_error',
                'agent': 'multimodal',
                'message': str(e)
            })

    @socketio.on('get_agent_status')
    def handle_get_agent_status(data):
        """Отримання статусу агента."""
        try:
            task_id = data.get('task_id')
            if not task_id:
                emit('error', {
                    'type': 'validation_error',
                    'message': 'Не вказано ID завдання'
                })
                return

            status = agent_manager.executor.get_task_status(task_id)

            if status:
                emit('agent_status', status)
            else:
                emit('error', {
                    'type': 'not_found',
                    'message': f'Завдання {task_id} не знайдено'
                })

        except Exception as e:
            logger.error(f"Помилка отримання статусу агента: {str(e)}")
            emit('error', {
                'type': 'status_error',
                'message': str(e)
            })

    @socketio.on('stop_agent')
    def handle_stop_agent(data):
        """Зупинка агента."""
        try:
            task_id = data.get('task_id')
            if not task_id:
                emit('error', {
                    'type': 'validation_error',
                    'message': 'Не вказано ID завдання'
                })
                return

            success = agent_manager.executor.stop_agent(task_id)

            if success:
                emit('agent_stopped', {
                    'task_id': task_id,
                    'message': 'Агент успішно зупинено'
                })
            else:
                emit('error', {
                    'type': 'stop_error',
                    'message': f'Неможливо зупинити завдання {task_id}'
                })

        except Exception as e:
            logger.error(f"Помилка зупинки агента: {str(e)}")
            emit('error', {
                'type': 'stop_error',
                'message': str(e)
            })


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
    if agent_manager is None or socketio_instance is None:
        logger.error("Agent manager or socketio not initialized")
        return

    while True:
        try:
            if agent_manager is None or agent_manager.executor is None:
                logger.error("Agent manager or executor not initialized")
                break

            # Отримання статусу
            status = agent_manager.executor.get_task_status(task_id)
            if status is None:
                logger.error(f"Task status not found for task {task_id}")
                break

            if not isinstance(status, AgentStatus):
                logger.error(f"Invalid status type for task {task_id}")
                break

            # Відправка оновлення статусу
            socketio_instance.emit('agent_progress', status.to_dict())

            # Перевірка чи завершено
            if status.state is not None and status.state.is_finished():
                break

            # Затримка перед наступною перевіркою
            time.sleep(1)

        except Exception as e:
            logger.error(f"Помилка моніторингу прогресу: {str(e)}")
            break
