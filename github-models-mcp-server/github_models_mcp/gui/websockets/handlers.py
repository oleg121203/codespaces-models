"""
WebSocket event handlers
"""

import asyncio
import threading
import time
from typing import cast

from flask import Request, request
from flask_socketio import SocketIO, emit

from ..agents import AgentManager
from ..agents.status import AgentState
from ..core.logger import get_websocket_logger

logger = get_websocket_logger()

# Global objects
socketio_instance: SocketIO | None = None
agent_manager: AgentManager | None = None


def get_client_id() -> str:
    """Get client ID."""
    flask_request = cast(Request, request)
    return getattr(flask_request, 'sid', 'unknown')


def detect_auto_mode(message: str, context: dict) -> str:
    """Automatically detect mode based on message and context."""
    message_text = message.lower()

    # Keywords to determine the mode
    patterns = {
        'debug': [
            'error', 'bug', 'fix', 'issue', 'problem', 'doesn\'t work',
            'not working', 'debug', 'exception', 'crash', 'troubleshoot'
        ],
        'analyze': [
            'analyze', 'what does', 'how does', 'explain', 'understand',
            'analysis', 'breakdown', 'structure', 'algorithm', 'review'
        ],
        'review': [
            'review', 'check', 'look at', 'evaluate', 'improve', 'optimize',
            'refactor', 'code review', 'quality', 'best practices'
        ],
        'code': [
            'write', 'create', 'generate', 'code', 'function', 'class',
            'method', 'implement', 'build', 'develop'
        ]
    }

    # Check for keyword presence
    for mode, keywords in patterns.items():
        if any(keyword in message_text for keyword in keywords):
            return mode

    # If there is an active file with code, default to 'analyze' mode
    active_file = context.get('activeFile')
    if active_file and active_file.get('content', '').strip():
        return 'analyze'

    # Default to 'chat' mode
    return 'chat'


async def execute_agent_method_async(method_name: str, data: dict) -> tuple[dict | None, str | None]:
    """Asynchronously execute an agent method with error handling.

    Args:
        method_name: Name of the agent method to call.
        data: Data to pass to the agent.

    Returns:
        Tuple[Optional[dict], Optional[str]]: Result and error if any.
    """
    if agent_manager is None:
        return None, "Agent manager not initialized"

    method = getattr(agent_manager, method_name, None)
    if method is None:
        return None, f"Method {method_name} not found in agent manager"

    try:
        # For different agents, different parameters are used
        if method_name == 'execute_ultra_deep_agent':
            result = await method(
                project_path=data.get(
                    'project_path', '/workspaces/codespaces-models'),
                analysis_prompt=data.get('analysis_prompt', data.get(
                    'query', 'Perform a comprehensive project analysis')),
                model=data.get('model', 'gpt-4')
            )
        elif method_name == 'execute_behavior_agent':
            result = await method(
                behavior_data=data.get(
                    'behavior_data', {'query': data.get('query', '')}),
                analysis_type=data.get('analysis_type', 'pattern_analysis'),
                model=data.get('model', 'gpt-4')
            )
        else:
            # For reasoning and code generation agents
            result = await method(
                query=data['query'],
                model=data.get('model', 'gpt-4')
            )
        return result, None
    except Exception as e:
        logger.error(
            f"Error executing agent method {method_name}: {e}", exc_info=True)
        return None, str(e)


def get_task_status(task_id: str) -> tuple[dict | None, str | None]:
    """Check task status with error handling.

    Returns:
        Tuple[Optional[Dict], Optional[str]]: Status as a dictionary and error if any.
    """
    if agent_manager is None:
        return None, "Agent manager not initialized"

    if not hasattr(agent_manager, 'executor') or agent_manager.executor is None:
        return None, "Agent executor not initialized"

    try:
        status_dict = agent_manager.executor.get_task_status(task_id)
        if status_dict is None:
            return None, f"Task status not found for task {task_id}"

        return status_dict, None
    except Exception as e:
        logger.error(
            f"Error getting task status for {task_id}: {e}", exc_info=True)
        return None, str(e)


def check_task_status(task_id: str) -> dict | None:
    """Check task status."""
    status, error = get_task_status(task_id)
    if error:
        logger.error(error)
    return status


def _start_progress_monitoring(task_id: str, agent_type: str):
    """Start monitoring the progress of a task."""
    if socketio_instance is None:
        logger.error("Socketio not initialized")
        return

    def monitor():
        while True:
            try:
                status_dict = check_task_status(task_id)
                if status_dict is None:
                    logger.warning(
                        f"Status for task {task_id} is None. Stopping monitoring.")
                    break

                # Send status update
                if socketio_instance is not None:
                    socketio_instance.emit('agent_progress', status_dict)

                # Check if completed
                state_value = status_dict.get('state')
                if state_value in [AgentState.COMPLETED.value, AgentState.ERROR.value, AgentState.STOPPED.value]:
                    final_message = ""
                    if status_dict.get('message'):
                        final_message = str(status_dict['message'])
                    elif state_value == AgentState.COMPLETED.value:
                        final_message = "✅ Task completed successfully!"
                    elif state_value == AgentState.ERROR.value:
                        error_msg = status_dict.get('error', 'Unknown error')
                        final_message = f"❌ Execution error: {error_msg}"
                    else:
                        final_message = "ℹ️ Task finished."

                    # Send as a chat response
                    if socketio_instance is not None:
                        socketio_instance.emit('response', {
                            'type': 'chat_response',
                            'message': final_message
                        })

                        # Also send completion event
                        socketio_instance.emit('agent_completed', {
                            'agent': agent_type,
                            'task_id': task_id,
                            'status': status_dict
                        })
                    break

                # Delay before next check
                time.sleep(1)

            except Exception as e:
                logger.error(
                    f"Error during progress monitoring: {str(e)}", exc_info=True)
                break

    # Run in a separate thread
    thread = threading.Thread(target=monitor, daemon=True)
    thread.start()


def websocket_agent_handler(agent_name: str, method_name: str):
    """Decorator for handling WebSocket requests to agents.

    Args:
        agent_name: Name of the agent for logging and messages.
        method_name: Name of the agent method to call.
    """
    def decorator(handler):
        async def wrapper(data):
            try:
                result, error = await execute_agent_method_async(method_name, data)
                if error:
                    emit('error', {
                        'type': 'agent_error',
                        'agent': agent_name,
                        'message': error
                    })
                    return

                if isinstance(result, dict) and 'task_id' in result:
                    # Send initial status
                    emit('agent_started', {
                        'agent': agent_name,
                        'task_id': result.get('task_id'),
                        'message': result.get('message', '')
                    })

                    # Start progress monitoring
                    _start_progress_monitoring(result['task_id'], agent_name)
                else:
                    # Handle direct responses if no task_id
                    emit('response', {
                        'type': f'{agent_name}_response',
                        'data': result
                    })
            except Exception as e:
                logger.error(
                    f"Error in {agent_name} handler: {str(e)}", exc_info=True)
                emit('error', {
                    'type': 'agent_error',
                    'agent': agent_name,
                    'message': str(e)
                })
        return wrapper
    return decorator


def register_websocket_handlers(socketio: SocketIO):
    """Register all WebSocket handlers."""
    global agent_manager, socketio_instance
    agent_manager = AgentManager()
    socketio_instance = socketio

    @socketio.on('connect')
    def handle_connect():
        """Handle client connection."""
        client_id = get_client_id()
        logger.info(f"Client connected: {client_id}")
        emit('status', {
            'type': 'connection',
            'message': 'Successfully connected to the server',
            'client_id': client_id
        })

    @socketio.on('disconnect')
    def handle_disconnect():
        """Handle client disconnection."""
        client_id = get_client_id()
        logger.info(f"Client disconnected: {client_id}")

    @socketio.on('start_reasoning_agent')
    @websocket_agent_handler('reasoning', 'execute_reasoning_agent')
    async def handle_start_reasoning_agent(data):
        """Start reasoning agent via WebSocket."""
        await asyncio.sleep(0)  # Yield control to allow wrapper to run

    @socketio.on('start_ultra_deep_analysis')
    @websocket_agent_handler('ultra_deep', 'execute_ultra_deep_agent')
    async def handle_start_ultra_deep_analysis(data):
        """Start ultra deep analysis via WebSocket."""
        await asyncio.sleep(0)

    @socketio.on('start_behavior_modeling')
    @websocket_agent_handler('behavior', 'execute_behavior_agent')
    async def handle_start_behavior_modeling(data):
        """Start behavior modeling via WebSocket."""
        await asyncio.sleep(0)

    @socketio.on('start_code_generation')
    @websocket_agent_handler('code_generation', 'execute_code_generation_agent')
    async def handle_start_code_generation(data):
        """Start code generation via WebSocket."""
        await asyncio.sleep(0)

    @socketio.on('start_integrated_analysis')
    @websocket_agent_handler('integrated', 'execute_integrated_analysis')
    async def handle_start_integrated_analysis(data):
        """Start integrated analysis via WebSocket."""
        await asyncio.sleep(0)

    @socketio.on('start_multimodal_analysis')
    @websocket_agent_handler('multimodal', 'execute_multimodal_analysis')
    async def handle_start_multimodal_analysis(data):
        """Start multimodal analysis via WebSocket."""
        await asyncio.sleep(0)

    @socketio.on('check_task_status')
    def handle_check_task_status(data):
        """Get task status."""
        try:
            if not data or 'task_id' not in data:
                emit('error', {
                    'type': 'validation_error',
                    'message': 'Task ID not provided'
                })
                return

            status = check_task_status(data['task_id'])
            if status is not None:
                emit('task_status', status)
            else:
                emit('error', {
                    'type': 'status_error',
                    'message': f"Status not found for task {data['task_id']}"
                })

        except Exception as e:
            logger.error(
                f"Error checking task status: {str(e)}", exc_info=True)
            emit('error', {
                'type': 'status_error',
                'message': str(e)
            })

    @socketio.on('send_message')
    async def handle_send_message(data):
        """Handle chat messages with different modes and auto-detection."""
        try:
            logger.info(f"Received chat message: {data}")

            if not data or 'message' not in data:
                emit('error', {
                    'type': 'validation_error',
                    'message': 'Message cannot be empty'
                })
                return

            message = data['message']
            model = data.get('model', 'gpt-4o-mini')
            mode = data.get('mode', 'chat')
            auto_mode = data.get('autoMode', False)
            context = data.get('context', {})

            logger.info(
                f"Chat mode: {mode}, model: {model}, auto: {auto_mode}")

            # Automatically detect mode if enabled
            if auto_mode:
                mode = detect_auto_mode(message, context)
                logger.info(f"Automatically detected mode: {mode}")
                emit('mode_update', {'mode': mode})

            # Map modes to agent methods
            agent_map = {
                'chat': ('execute_reasoning_agent', {'query': message, 'model': model}),
                'code': ('execute_code_generation_agent', {'query': message, 'model': model}),
                'analyze': ('execute_ultra_deep_agent', {
                    'analysis_prompt': f"Analyze this code:\n\nFile: {context.get('activeFile', {}).get('name', 'unknown')}\n\n{context.get('activeFile', {}).get('content', '')}\n\nUser question: {message}" if context.get('activeFile') else f"Analyze and explain: {message}",
                    'project_path': '/workspaces/codespaces-models',
                    'model': model
                }),
                'debug': ('execute_reasoning_agent', {
                    'query': f"Find and fix errors in this code:\n\nFile: {context.get('activeFile', {}).get('name', 'unknown')}\n\n{context.get('activeFile', {}).get('content', '')}\n\nProblem description: {message}" if context.get('activeFile') else f"Help me debug: {message}",
                    'model': model
                }),
                'review': ('execute_behavior_agent', {
                    'query': f"Perform a detailed code review:\n\nFile: {context.get('activeFile', {}).get('name', 'unknown')}\n\n{context.get('activeFile', {}).get('content', '')}\n\nAdditional requirements: {message}" if context.get('activeFile') else f"Perform a code review: {message}",
                    'behavior_data': {'query': message, 'context': context},
                    'analysis_type': 'code_review',
                    'model': model
                })
            }

            if mode not in agent_map:
                emit('error', {'type': 'validation_error',
                     'message': f'Unknown mode: {mode}'})
                return

            method_name, agent_data = agent_map[mode]

            # Awaiting the async method
            result, error = await execute_agent_method_async(method_name, agent_data)

            if error:
                emit('error', {'type': 'agent_error',
                     'agent': mode, 'message': error})
                return

            if isinstance(result, dict) and 'task_id' in result:
                emit('agent_started', {
                    'agent': mode,
                    'task_id': result['task_id'],
                    'message': result.get('message', f'{mode.capitalize()} agent started.')
                })
                _start_progress_monitoring(result['task_id'], mode)
            else:
                # Direct response for simple cases
                emit('response', {'type': f'{mode}_response', 'data': result})

        except Exception as e:
            logger.error(f"Error processing message: {str(e)}", exc_info=True)
            emit('error', {
                'type': 'message_error',
                'message': f'Error processing message: {str(e)}'
            })

    @socketio.on('stop_task')
    def handle_stop_task(data):
        """Stop a running task."""
        try:
            if not data or 'task_id' not in data:
                emit('error', {
                    'type': 'validation_error',
                    'message': 'Task ID not provided'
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
            logger.info(
                f"Stop request processed for task {data['task_id']} with success: {success}")

        except Exception as e:
            logger.error(f"Error stopping task: {str(e)}", exc_info=True)
            emit('error', {
                'type': 'stop_error',
                'message': str(e)
            })
