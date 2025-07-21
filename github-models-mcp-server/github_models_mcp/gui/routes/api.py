"""
API routes for agent interactions
API маршрути для взаємодії з агентами
"""


from flask import Blueprint, jsonify, request

from ..agents import AgentManager
from ..core.logger import get_gui_logger

logger = get_gui_logger()
api_bp = Blueprint('api', __name__)


@api_bp.route('/reasoning/analyze', methods=['POST'])
def reasoning_analyze():
    """API для аналізу за допомогою reasoning агента."""
    try:
        data = request.get_json()
        if not data or 'query' not in data:
            return jsonify({
                'success': False,
                'error': 'Не вказано запит для аналізу'
            }), 400

        agent_manager = AgentManager()
        result = agent_manager.execute_reasoning_agent(
            query=data['query'],
            model=data.get('model', 'gpt-4o')
        )

        return jsonify({
            'success': True,
            'result': result
        })

    except Exception as e:
        logger.error(f"Помилка reasoning аналізу: {str(e)}", exc_info=True)
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@api_bp.route('/ultra-deep/analyze', methods=['POST'])
def ultra_deep_analyze():
    """API для ультра-глибокого аналізу."""
    try:
        data = request.get_json()
        if not data or 'project_path' not in data:
            return jsonify({
                'success': False,
                'error': 'Не вказано шлях до проекту'
            }), 400

        agent_manager = AgentManager()
        result = agent_manager.execute_ultra_deep_agent(
            project_path=data['project_path'],
            analysis_prompt=data.get('analysis_type', 'comprehensive'),
            model=data.get('model', 'gpt-4o')
        )

        return jsonify({
            'success': True,
            'result': result
        })

    except Exception as e:
        logger.error(f"Помилка ultra deep аналізу: {str(e)}", exc_info=True)
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@api_bp.route('/behavior/model', methods=['POST'])
def behavior_model():
    """API для моделювання поведінки."""
    try:
        data = request.get_json()
        if not data or 'behavior_data' not in data:
            return jsonify({
                'success': False,
                'error': 'Не вказано дані поведінки'
            }), 400

        agent_manager = AgentManager()
        result = agent_manager.execute_behavior_agent(
            behavior_data=data['behavior_data'],
            analysis_type=data.get('analysis_type', 'pattern_analysis'),
            model=data.get('model', 'gpt-4o')
        )

        return jsonify({
            'success': True,
            'result': result
        })

    except Exception as e:
        logger.error(f"Помилка behavior modeling: {str(e)}", exc_info=True)
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@api_bp.route('/code/generate', methods=['POST'])
def code_generate():
    """API для генерації коду."""
    try:
        data = request.get_json()
        if not data or 'requirements' not in data:
            return jsonify({
                'success': False,
                'error': 'Не вказано вимоги до коду'
            }), 400

        agent_manager = AgentManager()
        result = agent_manager.execute_code_generation_agent(
            query=data['requirements'],
            language=data.get('language', 'python'),
            style=data.get('style', 'clean'),
            model=data.get('model', 'gpt-4o-mini')
        )

        return jsonify({
            'success': True,
            'result': result
        })

    except Exception as e:
        logger.error(f"Помилка генерації коду: {str(e)}", exc_info=True)
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@api_bp.route('/integrated/analyze', methods=['POST'])
def integrated_analyze():
    """API для інтегрованого аналізу."""
    try:
        data = request.get_json()
        if not data or 'project_path' not in data:
            return jsonify({
                'success': False,
                'error': 'Не вказано шлях до проекту'
            }), 400

        agent_manager = AgentManager()
        result = agent_manager.execute_integrated_analysis(
            project_path=data['project_path'],
            analysis_options=data.get('analysis_options', {}),
            model=data.get('model', 'gpt-4o')
        )

        return jsonify({
            'success': True,
            'result': result
        })

    except Exception as e:
        logger.error(f"Помилка інтегрованого аналізу: {str(e)}", exc_info=True)
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@api_bp.route('/multimodal/analyze', methods=['POST'])
def multimodal_analyze():
    """API для мультимодального аналізу."""
    try:
        data = request.get_json()
        if not data or 'content' not in data:
            return jsonify({
                'success': False,
                'error': 'Не вказано контент для аналізу'
            }), 400

        agent_manager = AgentManager()
        result = agent_manager.execute_multimodal_analysis(
            content=data['content'],
            content_type=data.get('content_type', 'mixed'),
            model=data.get('model', 'gpt-4o')
        )

        return jsonify({
            'success': True,
            'result': result
        })

    except Exception as e:
        logger.error(
            f"Помилка мультимодального аналізу: {str(e)}", exc_info=True)
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@api_bp.route('/system/health')
def system_health():
    """Перевірка здоров'я системи."""
    try:
        agent_manager = AgentManager()
        health_status = agent_manager.get_system_health()

        return jsonify({
            'success': True,
            'health': health_status,
            'timestamp': agent_manager.get_current_time()
        })

    except Exception as e:
        logger.error(f"Помилка перевірки здоров'я системи: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@api_bp.route('/server/status')
def server_status():
    """Статус сервера з реальними даними."""
    try:
        from ..core.server_manager import server_manager
        status = server_manager.get_status()
        return jsonify(status)
    except Exception as e:
        logger.error(f"Помилка отримання статусу: {e}")
        return jsonify({
            'status': 'error',
            'message': f'Помилка отримання статусу: {str(e)}',
            'pid': None,
            'cpu': '0%',
            'memory': '0 MB',
            'uptime': '00:00:00'
        })


@api_bp.route('/server/start', methods=['POST'])
def server_start():
    """Запуск MCP сервера."""
    try:
        from ..core.server_manager import server_manager
        result = server_manager.start_server()
        return jsonify(result)
    except Exception as e:
        logger.error(f"Помилка запуску сервера: {e}")
        return jsonify({
            'success': False,
            'message': f'Помилка запуску: {str(e)}',
            'pid': None
        })


@api_bp.route('/server/stop', methods=['POST'])
def server_stop():
    """Зупинка MCP сервера."""
    try:
        from ..core.server_manager import server_manager
        result = server_manager.stop_server()
        return jsonify(result)
    except Exception as e:
        logger.error(f"Помилка зупинки сервера: {e}")
        return jsonify({
            'success': False,
            'message': f'Помилка зупинки: {str(e)}'
        })


@api_bp.route('/server/restart', methods=['POST'])
def server_restart():
    """Перезапуск MCP сервера."""
    try:
        from ..core.server_manager import server_manager
        result = server_manager.restart_server()
        return jsonify(result)
    except Exception as e:
        logger.error(f"Помилка перезапуску сервера: {e}")
        return jsonify({
            'success': False,
            'message': f'Помилка перезапуску: {str(e)}'
        })


@api_bp.route('/files')
def list_files():
    """Список файлів проекту."""
    try:
        from datetime import datetime
        from pathlib import Path

        path = request.args.get('path', str(Path.cwd()))
        path = Path(path) if path else Path.cwd()

        if not path.exists() or not path.is_dir():
            return jsonify({'error': 'Шлях не існує'}), 404

        files = []
        for item in path.iterdir():
            try:
                files.append({
                    'name': item.name,
                    'path': str(item),
                    'type': 'directory' if item.is_dir() else 'file',
                    'size': item.stat().st_size if item.is_file() else 0,
                    'modified': datetime.fromtimestamp(item.stat().st_mtime).isoformat()
                })
            except (OSError, PermissionError):
                # Пропускаємо файли без доступу
                continue

        # Сортування: спочатку папки, потім файли
        files.sort(key=lambda x: (x['type'] != 'directory', x['name'].lower()))

        return jsonify({
            'path': str(path),
            'files': files
        })

    except Exception as e:
        logger.error(f"Помилка читання файлів: {str(e)}")
        return jsonify({'error': f'Помилка читання файлів: {str(e)}'}, 500)


@api_bp.route('/file/content')
def get_file_content():
    """Отримання вмісту файлу."""
    try:
        from pathlib import Path

        file_path = request.args.get('path')
        if not file_path:
            return jsonify({'error': 'Не вказано шлях до файлу'}), 400

        path = Path(file_path)

        if not path.exists():
            return jsonify({'error': 'Файл не існує'}), 404

        if not path.is_file():
            return jsonify({'error': 'Шлях не є файлом'}), 400

        # Перевіряємо чи файл не занадто великий (макс 10MB)
        if path.stat().st_size > 10 * 1024 * 1024:
            return jsonify({'error': 'Файл занадто великий для відображення'}), 400

        try:
            # Спробуємо читати як текст
            content = path.read_text(encoding='utf-8')
            return jsonify({
                'content': content,
                'path': str(path),
                'name': path.name,
                'size': path.stat().st_size
            })
        except UnicodeDecodeError:
            # Якщо не текстовий файл
            return jsonify({'error': 'Файл не є текстовим'}), 400

    except Exception as e:
        logger.error(f"Помилка читання файлу: {str(e)}")
        return jsonify({'error': f'Помилка читання файлу: {str(e)}'}, 500)


@api_bp.route('/chat', methods=['POST'])
def chat_api():
    """API для чату з GitHub Models."""
    try:
        data = request.get_json()
        if not data or 'message' not in data:
            return jsonify({
                'success': False,
                'error': 'Не вказано повідомлення'
            }), 400

        message = data.get('message', '')
        model = data.get('model', 'gpt-4o-mini')
        mode = data.get('mode', 'direct')  # direct або mcp

        if mode == 'mcp':
            # MCP режим
            agent_manager = AgentManager()
            result = agent_manager.execute_reasoning_agent(
                query=message,
                model=model
            )
            response = result.get('response', 'Помилка обробки запиту')
        else:
            # Прямий API режим - простий демо відгук
            response = f"Отримано повідомлення: {message}\n\nЦе демо-відповідь від GitHub Models API.\nМодель: {model}\nРежим: прямий API"

        return jsonify({
            'success': True,
            'response': response,
            'model': model,
            'mode': mode
        })

    except Exception as e:
        logger.error(f"Помилка chat API: {str(e)}", exc_info=True)
        return jsonify({
            'success': False,
            'error': f'Помилка обробки повідомлення: {str(e)}'
        }), 500
