"""
Main Flask application factory
Фабрика створення Flask застосунку
"""

from pathlib import Path

from flask import Flask, jsonify, render_template
from flask_socketio import SocketIO

from .config import get_config
from .logger import get_gui_logger


def create_app(config_name: str = 'default') -> tuple[Flask, SocketIO]:
    """
    Створення та налаштування Flask застосунку.

    Args:
        config_name: Назва конфігурації

    Returns:
        Кортеж з Flask app та SocketIO
    """

    # Ініціалізація логера
    logger = get_gui_logger()
    logger.info("Ініціалізація веб-застосунку...")

    # Створення Flask застосунку
    app = Flask(
        __name__,
        template_folder=str(Path(__file__).parent.parent / 'templates'),
        static_folder=str(Path(__file__).parent.parent / 'static')
    )

    # Завантаження конфігурації
    config = get_config()
    app.config.from_object(config)
    config.validate()

    # Ініціалізація SocketIO
    socketio = SocketIO(
        app,
        cors_allowed_origins="*",
        async_mode='threading'
    )

    # Реєстрація blueprints
    _register_blueprints(app)

    # Ініціалізація VS Code controller
    _register_vscode_controller(app, socketio)

    # Реєстрація WebSocket обробників
    _register_websocket_handlers(socketio)

    # Реєстрація обробників помилок
    _register_error_handlers(app)

    # Головна сторінка
    @app.route('/')
    def index():
        """Головна сторінка."""
        return render_template('index.html')

    # VS Code стиль інтерфейсу
    @app.route('/vscode')
    def vscode_interface():
        """VS Code стиль інтерфейсу з webview-ui-toolkit."""
        return render_template('index-vscode.html')

    # Favicon
    @app.route('/favicon.ico')
    def favicon():
        """Favicon для сайту."""
        return '', 204

    # Сторінка агентів
    @app.route('/agents')
    def agents():
        """Сторінка управління агентами."""
        return render_template('agents.html')

    # Діагностична сторінка
    @app.route('/diagnostic')
    def diagnostic():
        """Діагностична сторінка для перевірки функціональності."""
        return render_template('diagnostic.html')

    # Статус API
    @app.route('/api/status')
    def api_status():
        """API статусу системи."""
        return jsonify({
            'status': 'active',
            'github_token_available': bool(app.config.get('GITHUB_TOKEN')),
            'available_agents': list(app.config['AGENT_CONFIGS'].keys()),
            'available_models': list(app.config['AVAILABLE_MODELS'].keys())
        })

    logger.info("Веб-застосунок успішно ініціалізовано")
    return app, socketio


def _register_blueprints(app: Flask):
    """Реєстрація blueprints."""
    from ..routes import agents_bp, api_bp
    from ..api.chat import chat_api
    from ...api.vscode_controller import vscode_api

    app.register_blueprint(agents_bp, url_prefix='/agents')
    app.register_blueprint(api_bp, url_prefix='/api')
    app.register_blueprint(chat_api)
    app.register_blueprint(vscode_api)


def _register_vscode_controller(app: Flask, socketio: SocketIO):
    """Ініціалізація VS Code controller."""
    from ...api.vscode_controller import init_vscode_controller
    
    # Ініціалізуємо VS Code controller
    vscode_controller = init_vscode_controller(app, socketio)
    
    # Зберігаємо в app context для доступу
    app.vscode_controller = vscode_controller


def _register_websocket_handlers(socketio: SocketIO):
    """Реєстрація WebSocket обробників."""
    from ..websockets import register_websocket_handlers

    register_websocket_handlers(socketio)


def _register_error_handlers(app: Flask):
    """Реєстрація обробників помилок."""

    @app.errorhandler(404)
    def not_found_error(error):
        return render_template('errors/404.html'), 404

    @app.errorhandler(500)
    def internal_error(error):
        return render_template('errors/500.html'), 500

    @app.errorhandler(Exception)
    def handle_exception(e):
        """Обробка всіх необроблених винятків."""
        logger = get_gui_logger()
        logger.error(f"Необроблений виняток: {str(e)}", exc_info=True)

        return jsonify({
            'error': 'Внутрішня помилка сервера',
            'message': str(e) if app.config['DEBUG'] else 'Щось пішло не так'
        }), 500
