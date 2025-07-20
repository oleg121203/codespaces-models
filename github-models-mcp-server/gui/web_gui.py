#!/usr/bin/env python3
"""
Web-based GUI for GitHub Models MCP Server
Веб-інтерфейс для GitHub Models MCP Server
"""

from flask import Flask, render_template, request, jsonify, send_from_directory
from flask_socketio import SocketIO, emit
import os
import json
import subprocess
import threading
import time
from pathlib import Path
import psutil
from datetime import datetime
import logging
import requests

# Настройка приложения
app = Flask(__name__, template_folder='templates', static_folder='static')
app.config['SECRET_KEY'] = 'github-models-mcp-secret-key'
socketio = SocketIO(app, cors_allowed_origins="*")

# Глобальные переменные
server_process = None
server_status = "stopped"
project_path = Path.cwd()

# Настройка логирования
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@app.route('/')
def index():
    """Главная страница."""
    return render_template('index.html')


@app.route('/api/server/status')
def get_server_status():
    """Получение статуса сервера."""
    global server_process, server_status

    if server_process and server_process.poll() is None:
        # Процесс активен
        try:
            process = psutil.Process(server_process.pid)
            cpu_percent = process.cpu_percent()
            memory_info = process.memory_info()
            memory_mb = memory_info.rss / 1024 / 1024

            return jsonify({
                'status': 'running',
                'pid': server_process.pid,
                'cpu': f"{cpu_percent:.1f}%",
                'memory': f"{memory_mb:.1f} MB",
                'uptime': '00:00:00'  # TODO: calculate real uptime
            })
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            server_status = "stopped"
            server_process = None

    return jsonify({
        'status': 'stopped',
        'pid': None,
        'cpu': '0%',
        'memory': '0 MB',
        'uptime': '00:00:00'
    })


@app.route('/api/server/start', methods=['POST'])
def start_server():
    """Запуск MCP сервера."""
    global server_process, server_status

    try:
        if server_process and server_process.poll() is None:
            return jsonify({'error': 'Сервер уже запущен'})

        # Команда для запуска сервера
        cmd = ['python', 'src/server.py']
        server_process = subprocess.Popen(
            cmd,
            cwd=str(Path.cwd()),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            env=dict(os.environ, PYTHONPATH=str(Path.cwd() / "src"))
        )

        server_status = "running"
        logger.info(f"MCP сервер запущен (PID: {server_process.pid})")

        return jsonify({
            'success': True,
            'message': f'Сервер запущен (PID: {server_process.pid})'
        })

    except Exception as e:
        logger.error(f"Ошибка запуска сервера: {e}")
        return jsonify({'error': f'Не удалось запустить сервер: {e}'})


@app.route('/api/server/stop', methods=['POST'])
def stop_server():
    """Остановка MCP сервера."""
    global server_process, server_status

    try:
        if server_process and server_process.poll() is None:
            server_process.terminate()
            server_process.wait(timeout=5)

        server_process = None
        server_status = "stopped"
        logger.info("MCP сервер остановлен")

        return jsonify({
            'success': True,
            'message': 'Сервер остановлен'
        })

    except Exception as e:
        logger.error(f"Ошибка остановки сервера: {e}")
        return jsonify({'error': f'Не удалось остановить сервер: {e}'})


@app.route('/api/files')
def list_files():
    """Получение списка файлов."""
    try:
        path = request.args.get('path', str(project_path))
        path = Path(path)

        if not path.exists() or not path.is_dir():
            return jsonify({'error': 'Путь не существует'})

        files = []
        for item in path.iterdir():
            files.append({
                'name': item.name,
                'path': str(item),
                'type': 'directory' if item.is_dir() else 'file',
                'size': item.stat().st_size if item.is_file() else 0,
                'modified': datetime.fromtimestamp(item.stat().st_mtime).isoformat()
            })

        # Сортировка: сначала папки, потом файлы
        files.sort(key=lambda x: (x['type'] != 'directory', x['name'].lower()))

        return jsonify({
            'path': str(path),
            'files': files
        })

    except Exception as e:
        return jsonify({'error': f'Ошибка чтения файлов: {e}'})


@app.route('/api/file/content')
def get_file_content():
    """Получение содержимого файла."""
    try:
        file_path = request.args.get('path')
        if not file_path:
            return jsonify({'error': 'Не указан путь к файлу'})

        path = Path(file_path)
        if not path.exists() or not path.is_file():
            return jsonify({'error': 'Файл не существует'})

        # Проверка размера файла
        if path.stat().st_size > 1024 * 1024:  # 1MB
            return jsonify({'error': 'Файл слишком большой'})

        with open(path, 'r', encoding='utf-8', errors='ignore') as f:
            content = f.read()

        return jsonify({
            'content': content,
            'path': str(path),
            'name': path.name
        })

    except Exception as e:
        return jsonify({'error': f'Ошибка чтения файла: {e}'})


@app.route('/api/file/save', methods=['POST'])
def save_file():
    """Сохранение файла."""
    try:
        data = request.get_json()
        file_path = data.get('path')
        content = data.get('content', '')

        if not file_path:
            return jsonify({'error': 'Не указан путь к файлу'})

        path = Path(file_path)
        path.parent.mkdir(parents=True, exist_ok=True)

        with open(path, 'w', encoding='utf-8') as f:
            f.write(content)

        return jsonify({
            'success': True,
            'message': f'Файл {path.name} сохранен'
        })

    except Exception as e:
        return jsonify({'error': f'Ошибка сохранения файла: {e}'})


@app.route('/api/models')
def get_models():
    """Получение списка доступных моделей."""
    models = [
        {
            'id': 'gpt-4o',
            'name': 'GPT-4o',
            'description': 'Самая мощная модель OpenAI',
            'provider': 'OpenAI'
        },
        {
            'id': 'gpt-4o-mini',
            'name': 'GPT-4o Mini',
            'description': 'Быстрая и эффективная модель',
            'provider': 'OpenAI'
        },
        {
            'id': 'o1-preview',
            'name': 'O1 Preview',
            'description': 'Экспериментальная модель с улучшенным рассуждением',
            'provider': 'OpenAI'
        },
        {
            'id': 'o1-mini',
            'name': 'O1 Mini',
            'description': 'Компактная версия O1',
            'provider': 'OpenAI'
        }
    ]

    return jsonify({'models': models})


@app.route('/api/chat', methods=['POST'])
def chat_with_model():
    """Отправка сообщения модели и получение ответа."""
    try:
        data = request.get_json()
        message = data.get('message', '')
        model_id = data.get('model', 'gpt-4o-mini')

        if not message:
            return jsonify({'error': 'Сообщение не может быть пустым'})

        # Проверяем наличие GitHub токена
        github_token = os.environ.get('GITHUB_TOKEN')
        if not github_token:
            return jsonify({'error': 'GitHub токен не найден. Установите переменную окружения GITHUB_TOKEN'})

        # Подготовка запроса к GitHub Models API
        headers = {
            'Authorization': f'Bearer {github_token}',
            'Content-Type': 'application/json'
        }

        payload = {
            'messages': [
                {
                    'role': 'user',
                    'content': message
                }
            ],
            'model': model_id,
            'max_tokens': 1000,
            'temperature': 0.7
        }

        # Отправка запроса к GitHub Models API
        response = requests.post(
            'https://models.inference.ai.azure.com/chat/completions',
            headers=headers,
            json=payload,
            timeout=30
        )

        if response.status_code == 200:
            response_data = response.json()
            assistant_message = response_data['choices'][0]['message']['content']

            return jsonify({
                'success': True,
                'response': assistant_message,
                'model': model_id
            })
        else:
            return jsonify({
                'error': f'Ошибка API: {response.status_code} - {response.text}'
            })

    except requests.exceptions.Timeout:
        return jsonify({'error': 'Превышено время ожидания ответа от API'})
    except requests.exceptions.RequestException as e:
        return jsonify({'error': f'Ошибка сети: {str(e)}'})
    except Exception as e:
        logger.error(f"Ошибка чата: {e}")
        return jsonify({'error': f'Внутренняя ошибка сервера: {str(e)}'})


@socketio.on('connect')
def handle_connect():
    """Обработка подключения клиента."""
    emit('connected', {'message': 'Подключение к серверу установлено'})
    logger.info('Клиент подключился')


@socketio.on('disconnect')
def handle_disconnect():
    """Обработка отключения клиента."""
    logger.info('Клиент отключился')


@socketio.on('send_message')
def handle_message(data):
    """Обработка сообщений через WebSocket."""
    try:
        message = data.get('message', '')
        model_id = data.get('model', 'gpt-4o-mini')
        context = data.get('context', {})

        if not message:
            emit('chat_error', {'error': 'Сообщение не может быть пустым'})
            return

        # Отправляем уведомление о начале обработки
        emit('chat_thinking', {'status': 'thinking'})

        # Проверяем наличие GitHub токена
        github_token = os.environ.get('GITHUB_TOKEN')
        if not github_token:
            emit('chat_error', {
                 'error': 'GitHub токен не найден. Установите переменную окружения GITHUB_TOKEN'})
            return

        # Подготовка расширенного контекста для AI
        system_prompt = build_system_prompt(context)
        user_message = build_user_message(message, context)

        # Подготовка запроса
        headers = {
            'Authorization': f'Bearer {github_token}',
            'Content-Type': 'application/json'
        }

        messages = [
            {
                'role': 'system',
                'content': system_prompt
            },
            {
                'role': 'user',
                'content': user_message
            }
        ]

        payload = {
            'messages': messages,
            'model': model_id,
            'max_tokens': 2000,
            'temperature': 0.7
        }

        # Отправка запроса
        response = requests.post(
            'https://models.inference.ai.azure.com/chat/completions',
            headers=headers,
            json=payload,
            timeout=30
        )

        if response.status_code == 200:
            response_data = response.json()
            assistant_message = response_data['choices'][0]['message']['content']

            emit('chat_response', {
                'message': assistant_message,
                'model': model_id,
                'timestamp': datetime.now().isoformat()
            })
        else:
            emit('chat_error', {
                'error': f'Ошибка API: {response.status_code}'
            })

    except Exception as e:
        logger.error(f"Ошибка WebSocket чата: {e}")
        emit('chat_error', {'error': f'Ошибка: {str(e)}'})


def status_monitor():
    """Мониторинг статуса сервера в фоне."""
    with app.app_context():
        while True:
            try:
                status_data = get_server_status().get_json()
                socketio.emit('status_update', status_data)
                time.sleep(5)
            except Exception as e:
                logger.error(f"Ошибка мониторинга: {e}")
                time.sleep(5)

# Создание папок для статических файлов


def create_directories():
    """Создание необходимых папок."""
    templates_dir = Path('gui/templates')
    static_dir = Path('gui/static')

    templates_dir.mkdir(parents=True, exist_ok=True)
    static_dir.mkdir(parents=True, exist_ok=True)
    (static_dir / 'css').mkdir(exist_ok=True)
    (static_dir / 'js').mkdir(exist_ok=True)


@app.route('/test')
def test_page():
    """Тестовая страница."""
    return render_template('test.html')


def build_system_prompt(context):
    """Построение системного промпта с контекстом файлов."""
    prompt = """Ви - AI асистент для розробки коду в GitHub Models MCP Server IDE. 
Ви маєте доступ до файлів проекту та можете аналізувати код, допомагати з рефакторингом, знаходити помилки та пропонувати покращення.

Контекст проекту:"""

    if context.get('activeFile'):
        active_file = context['activeFile']
        prompt += f"""

АКТИВНИЙ ФАЙЛ: {active_file['name']} ({active_file['language']})
Шлях: {active_file['path']}
Контент:
```{active_file['language']}
{active_file['content']}
```"""

    if context.get('openFiles'):
        prompt += f"\n\nВідкриті файли: {', '.join([f['name'] for f in context['openFiles']])}"

    if context.get('fileStructure'):
        files_list = [
            f"{f['type']}: {f['name']}" for f in context['fileStructure'][:10]]
        prompt += f"\n\nСтруктура проекту: {', '.join(files_list)}"

    prompt += """

Будь ласка, надавайте детальні та корисні відповіді, використовуючи контекст коду."""

    return prompt


def build_user_message(message, context):
    """Построение пользовательского сообщения с контекстом."""
    if not context.get('activeFile'):
        return message

    return f"""Запит користувача: {message}

Якщо запит стосується аналізу коду, будь ласка, проаналізуйте активний файл {context['activeFile']['name']}."""


if __name__ == '__main__':
    create_directories()

    # Запуск мониторинга в отдельном потоке
    monitor_thread = threading.Thread(target=status_monitor, daemon=True)
    monitor_thread.start()

    print("🌐 Запуск веб-интерфейса GitHub Models MCP Server...")
    print("📱 Откройте браузер и перейдите по адресу: http://localhost:8080")

    # Запуск веб-сервера
    socketio.run(app, host='0.0.0.0', port=8080, debug=True)
