#!/usr/bin/env python3
"""
Web GUI launcher for GitHub Models MCP Server
Лаунчер веб-интерфейса для GitHub Models MCP Server
"""

import os
import sys
from pathlib import Path

# Добавляем корневую папку в путь для импортов
current_dir = Path(__file__).parent
project_root = current_dir.parent.parent
sys.path.insert(0, str(project_root))

try:
    from flask import Flask, render_template, request, jsonify
    from flask_socketio import SocketIO
except ImportError:
    print("❌ Flask не установлен. Установите зависимости:")
    print("pip install flask flask-socketio")
    sys.exit(1)

# Создаём простое Flask приложение для демонстрации интерфейса
app = Flask(__name__,
            template_folder='templates',
            static_folder='static')
app.config['SECRET_KEY'] = 'github-models-mcp-gui-key'
socketio = SocketIO(app, cors_allowed_origins="*")


@app.route('/')
def index():
    """Главная страница с интерфейсом"""
    return render_template('index.html')


@app.route('/api/server/status')
def server_status():
    """API для проверки статуса сервера"""
    return jsonify({
        'status': 'stopped',
        'running': False,
        'pid': None,
        'details': {
            'message': 'MCP сервер не запущен',
            'uptime': 0
        }
    })


@app.route('/api/chat', methods=['POST'])
def chat_api():
    """API для чата"""
    data = request.get_json()
    message = data.get('message', '')

    # Простой ответ для демонстрации
    response = f"Получено сообщение: {message}\n\nЭто демо-ответ от веб-интерфейса."

    return jsonify({
        'response': response,
        'success': True
    })


@socketio.on('connect')
def handle_connect():
    print('🔌 Клиент подключен к WebSocket')


@socketio.on('disconnect')
def handle_disconnect():
    print('🔌 Клиент отключен от WebSocket')


if __name__ == '__main__':
    print("🌐 Запуск веб-интерфейса GitHub Models MCP Server...")
    print("📱 Откройте браузер и перейдите по адресу: http://localhost:8080")
    print("🔧 Интерфейс VS Code стиля готов к использованию!")

    try:
        socketio.run(app, host='0.0.0.0', port=8080, debug=True)
    except KeyboardInterrupt:
        print("\n👋 Веб-интерфейс остановлен пользователем")
    except Exception as e:
        print(f"❌ Ошибка запуска веб-интерфейса: {e}")
