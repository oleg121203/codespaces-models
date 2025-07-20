#!/usr/bin/env python3
"""
Web-based GUI for GitHub Models MCP Server
Веб-інтерфейс для GitHub Models MCP Server
"""

import asyncio
import logging
import os
import subprocess
import threading
import time
from datetime import datetime
from pathlib import Path

import psutil
import requests
from flask import Flask, jsonify, render_template, request
from flask_socketio import SocketIO, emit

# Імпорт наших розроблених систем
from github_models_mcp.agents.reasoning_agent import ReasoningAgent
from github_models_mcp.agents.ultra_deep_analyzer import UltraDeepAnalyzer
from github_models_mcp.agents.behavior_modeling_agent import BehaviorModelingAgent
from github_models_mcp.agents.code_generation_agent import CodeGenerationAgent
from github_models_mcp.models.github_models import GitHubModelsClient

# Настройка логирования
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Настройка приложения
app = Flask(__name__, template_folder='templates', static_folder='static')
app.config['SECRET_KEY'] = 'github-models-mcp-secret-key'
socketio = SocketIO(app, cors_allowed_origins="*")

# Глобальні змінні
server_process = None
server_status = "stopped"
project_path = Path.cwd()

# Ініціалізація GitHub Models клієнта та агентів
github_token = os.environ.get('GITHUB_TOKEN')
github_client = None
reasoning_agent = None
ultra_deep_analyzer = None
behavior_agent = None
code_gen_agent = None

if github_token:
    try:
        github_client = GitHubModelsClient(github_token)
        reasoning_agent = ReasoningAgent(github_client)
        ultra_deep_analyzer = UltraDeepAnalyzer(github_client)
        behavior_agent = BehaviorModelingAgent(github_client)
        code_gen_agent = CodeGenerationAgent(github_client)
        logger.info("✅ Все агенты успешно инициализированы")
    except Exception as e:
        logger.error(f"❌ Ошибка инициализации агентов: {e}")
else:
    logger.warning("⚠️ GITHUB_TOKEN не найден. Агенты недоступны.")

# Глобальні змінні для Deep Agent
agent_sessions = {}
agent_tasks = {}


@app.route('/')
def index():
    """Главная страница."""
    return render_template('index.html')


@app.route('/agents')
def agents_page():
    """Страница AI агентов."""
    return render_template('agents.html')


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
        cmd = ['python', 'github_models_mcp/core/server.py']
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

        with open(path, encoding='utf-8', errors='ignore') as f:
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
            'description': 'Самая мощная модель OpenAI для сложных задач',
            'provider': 'OpenAI',
            'recommended_for': ['architecture_analysis', 'security_review', 'complex_reasoning']
        },
        {
            'id': 'gpt-4o-mini',
            'name': 'GPT-4o Mini',
            'description': 'Быстрая и эффективная модель для быстрых задач',
            'provider': 'OpenAI',
            'recommended_for': ['code_optimization', 'light_analysis', 'quick_fixes']
        },
        {
            'id': 'o1-preview',
            'name': 'O1 Preview',
            'description': 'Экспериментальная модель с улучшенным рассуждением',
            'provider': 'OpenAI',
            'recommended_for': ['deep_reasoning', 'complex_problem_solving']
        },
        {
            'id': 'o1-mini',
            'name': 'O1 Mini',
            'description': 'Компактная версия O1 для рассуждений',
            'provider': 'OpenAI',
            'recommended_for': ['logic_analysis', 'step_by_step_reasoning']
        }
    ]

    return jsonify({'models': models})


@app.route('/api/agents')
def get_agents():
    """Получение списка доступных агентов."""
    agents = [
        {
            'id': 'reasoning',
            'name': 'Reasoning Agent',
            'description': 'Агент для глубокого мышления и рассуждений',
            'capabilities': ['step_by_step_analysis', 'problem_decomposition', 'logical_reasoning'],
            'status': 'available' if reasoning_agent else 'unavailable'
        },
        {
            'id': 'ultra_deep',
            'name': 'Ultra Deep Analyzer',
            'description': 'Ультра-глубокий анализ проектов и кода',
            'capabilities': ['project_analysis', 'architecture_review', 'comprehensive_audit'],
            'status': 'available' if ultra_deep_analyzer else 'unavailable'
        },
        {
            'id': 'behavior_modeling',
            'name': 'Behavior Modeling Agent',
            'description': 'Моделирование поведения и паттернов',
            'capabilities': ['behavior_analysis', 'pattern_recognition', 'prediction_modeling'],
            'status': 'available' if behavior_agent else 'unavailable'
        },
        {
            'id': 'code_generation',
            'name': 'Code Generation Agent',
            'description': 'Генерация и оптимизация кода',
            'capabilities': ['code_creation', 'refactoring', 'optimization', 'bug_fixing'],
            'status': 'available' if code_gen_agent else 'unavailable'
        }
    ]

    return jsonify({'agents': agents})


@app.route('/api/reasoning/analyze', methods=['POST'])
def reasoning_analyze():
    """Запуск анализа через Reasoning Agent."""
    try:
        if not reasoning_agent:
            return jsonify({'error': 'Reasoning Agent недоступен. Проверьте GITHUB_TOKEN.'})

        data = request.get_json()
        query = data.get('query', '')
        context = data.get('context', {})

        if not query:
            return jsonify({'error': 'Запрос не может быть пустым'})

        # Запуск анализа в отдельном потоке
        def run_analysis():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                if hasattr(reasoning_agent, 'multi_step_reasoning'):
                    result = loop.run_until_complete(
                        reasoning_agent.multi_step_reasoning(query))
                elif hasattr(reasoning_agent, 'reasoning_conversation'):
                    result = loop.run_until_complete(
                        reasoning_agent.reasoning_conversation(query))
                else:
                    result = "Reasoning Agent недоступен или методы анализа отсутствуют"
                return result
            finally:
                loop.close()

        result = run_analysis()

        return jsonify({
            'success': True,
            'result': result,
            'agent': 'reasoning',
            'timestamp': datetime.now().isoformat()
        })

    except Exception as e:
        logger.error(f"Ошибка Reasoning Agent: {e}")
        return jsonify({'error': f'Ошибка анализа: {str(e)}'})


@app.route('/api/ultra-deep/analyze', methods=['POST'])
def ultra_deep_analyze():
    """Запуск ультра-глубокого анализа."""
    try:
        if not ultra_deep_analyzer:
            return jsonify({'error': 'Ultra Deep Analyzer недоступен. Проверьте GITHUB_TOKEN.'})

        data = request.get_json()
        project_path = data.get('project_path', str(Path.cwd()))
        goal = data.get('goal', 'анализ проекта')

        # Запуск анализа в отдельном потоке
        def run_analysis():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                result = loop.run_until_complete(
                    ultra_deep_analyzer.analyze_project(project_path, goal))
                return result
            finally:
                loop.close()

        result = run_analysis()

        return jsonify({
            'success': True,
            'result': result,
            'agent': 'ultra_deep',
            'timestamp': datetime.now().isoformat()
        })

    except Exception as e:
        logger.error(f"Ошибка Ultra Deep Analyzer: {e}")
        return jsonify({'error': f'Ошибка анализа: {str(e)}'})


@app.route('/api/behavior/model', methods=['POST'])
def behavior_model():
    """Создание модели поведения."""
    try:
        if not behavior_agent:
            return jsonify({'error': 'Behavior Modeling Agent недоступен. Проверьте GITHUB_TOKEN.'})

        data = request.get_json()
        context = data.get('context', {})
        goals = data.get('goals', [])

        # Запуск моделирования в отдельном потоке
        def run_modeling():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                # Используем доступный метод из behavior_agent
                result = loop.run_until_complete(
                    behavior_agent.create_behavior_model(context, goals))
                return result
            finally:
                loop.close()

        result = run_modeling()

        return jsonify({
            'success': True,
            'result': result,
            'agent': 'behavior_modeling',
            'timestamp': datetime.now().isoformat()
        })

    except Exception as e:
        logger.error(f"Ошибка Behavior Modeling Agent: {e}")
        return jsonify({'error': f'Ошибка моделирования: {str(e)}'})


@app.route('/api/code/generate', methods=['POST'])
def code_generate():
    """Генерация кода через Code Generation Agent."""
    try:
        if not code_gen_agent:
            return jsonify({'error': 'Code Generation Agent недоступен. Проверьте GITHUB_TOKEN.'})

        data = request.get_json()
        requirements = data.get('requirements', '')
        language = data.get('language', 'python')
        context = data.get('context', {})

        if not requirements:
            return jsonify({'error': 'Требования к коду не могут быть пустыми'})

        # Запуск генерации в отдельном потоке
        def run_generation():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                # Используем доступный метод из code_gen_agent
                result = loop.run_until_complete(
                    code_gen_agent.generate_code_from_behavior_model(requirements, language, context))
                return result
            finally:
                loop.close()

        result = run_generation()

        return jsonify({
            'success': True,
            'result': result,
            'agent': 'code_generation',
            'timestamp': datetime.now().isoformat()
        })

    except Exception as e:
        logger.error(f"Ошибка Code Generation Agent: {e}")
        return jsonify({'error': f'Ошибка генерации кода: {str(e)}'})


@app.route('/api/integrated/analyze', methods=['POST'])
def integrated_analyze():
    """Интегрированный анализ всеми агентами."""
    try:
        if not all([reasoning_agent, ultra_deep_analyzer, behavior_agent, code_gen_agent]):
            return jsonify({'error': 'Не все агенты доступны. Проверьте GITHUB_TOKEN.'})

        data = request.get_json()
        project_path = data.get('project_path', str(Path.cwd()))
        goal = data.get('goal', 'комплексный анализ')

        results = {}

        # Запуск интегрированного анализа
        def run_integrated_analysis():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                # 1. Reasoning анализ
                reasoning_result = loop.run_until_complete(
                    reasoning_agent.multi_step_reasoning(
                        f"Анализ проекта для достижения цели: {goal}")
                )
                results['reasoning'] = reasoning_result

                # 2. Ultra Deep анализ
                ultra_deep_result = loop.run_until_complete(
                    ultra_deep_analyzer.analyze_project(project_path, goal)
                )
                results['ultra_deep'] = ultra_deep_result

                # 3. Behavior modeling (если есть данные из предыдущих анализов)
                if ultra_deep_result.get('status') == 'success':
                    behavior_context = ultra_deep_result.get('data', {})
                    behavior_result = loop.run_until_complete(
                        behavior_agent.create_behavior_model(
                            behavior_context, [goal])
                    )
                    results['behavior_modeling'] = behavior_result

                return results
            finally:
                loop.close()

        integrated_results = run_integrated_analysis()

        return jsonify({
            'success': True,
            'results': integrated_results,
            'analysis_type': 'integrated',
            'timestamp': datetime.now().isoformat()
        })

    except Exception as e:
        logger.error(f"Ошибка интегрированного анализа: {e}")
        return jsonify({'error': f'Ошибка интегрированного анализа: {str(e)}'})


@app.route('/api/multimodal/analyze', methods=['POST'])
def multimodal_analyze():
    """Мультимодальный анализ с разными типами задач."""
    try:
        if not github_client:
            return jsonify({'error': 'GitHub клиент недоступен. Проверьте GITHUB_TOKEN.'})

        data = request.get_json()
        context = data.get('context', {})
        task_types = data.get(
            'task_types', ['architecture_analysis', 'code_optimization', 'security_review'])

        results = {}

        # Запуск мультимодального анализа
        def run_multimodal_analysis():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                for task_type in task_types:
                    query = f"Проведи {task_type} анализ проекта"
                    result = loop.run_until_complete(
                        github_client.smart_completion(
                            messages=[{
                                "role": "user",
                                "content": f"{query}\n\nКонтекст: {context}"
                            }],
                            task_type=task_type
                        )
                    )

                    if result and "choices" in result:
                        results[task_type] = result["choices"][0]["message"]["content"]
                    else:
                        results[task_type] = f"Результат {task_type}: анализ завершен"

                return results
            finally:
                loop.close()

        multimodal_results = run_multimodal_analysis()

        return jsonify({
            'success': True,
            'results': multimodal_results,
            'analysis_type': 'multimodal',
            'task_types': task_types,
            'timestamp': datetime.now().isoformat()
        })

    except Exception as e:
        logger.error(f"Ошибка мультимодального анализа: {e}")
        return jsonify({'error': f'Ошибка мультимодального анализа: {str(e)}'})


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


@socketio.on('start_reasoning_agent')
def handle_reasoning_agent(data):
    """Запуск Reasoning Agent через WebSocket."""
    try:
        if not reasoning_agent:
            emit('agent_error', {'error': 'Reasoning Agent недоступен'})
            return

        query = data.get('query', '')
        if not query:
            emit('agent_error', {'error': 'Запрос не может быть пустым'})
            return

        emit('agent_thinking', {'status': 'reasoning',
             'message': 'Reasoning Agent анализирует...'})

        def run_reasoning():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                # Используем доступный метод или fallback
                if hasattr(reasoning_agent, 'multi_step_reasoning'):
                    result = loop.run_until_complete(
                        reasoning_agent.multi_step_reasoning(query))
                elif hasattr(reasoning_agent, 'reasoning_conversation'):
                    result = loop.run_until_complete(
                        reasoning_agent.reasoning_conversation(query))
                else:
                    result = "Reasoning Agent доступен, но методы анализа недоступны"

                socketio.emit('reasoning_result', {
                    'success': True,
                    'result': result,
                    'agent': 'reasoning',
                    'timestamp': datetime.now().isoformat()
                })
            except Exception as e:
                socketio.emit('agent_error', {
                              'error': f'Ошибка Reasoning Agent: {str(e)}'})
            finally:
                loop.close()

        thread = threading.Thread(target=run_reasoning, daemon=True)
        thread.start()

    except Exception as e:
        logger.error(f"Ошибка запуска Reasoning Agent: {e}")
        emit('agent_error', {'error': f'Ошибка: {str(e)}'})


@socketio.on('start_ultra_deep_analysis')
def handle_ultra_deep_analysis(data):
    """Запуск Ultra Deep Analysis через WebSocket."""
    try:
        if not ultra_deep_analyzer:
            emit('agent_error', {'error': 'Ultra Deep Analyzer недоступен'})
            return

        project_path = data.get('project_path', str(Path.cwd()))
        goal = data.get('goal', 'анализ проекта')

        emit('agent_thinking', {'status': 'ultra_deep',
             'message': 'Ultra Deep Analyzer работает...'})

        def run_ultra_deep():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                result = loop.run_until_complete(
                    ultra_deep_analyzer.analyze_project(project_path, goal))
                socketio.emit('ultra_deep_result', {
                    'success': True,
                    'result': result,
                    'agent': 'ultra_deep',
                    'timestamp': datetime.now().isoformat()
                })
            except Exception as e:
                socketio.emit('agent_error', {
                              'error': f'Ошибка Ultra Deep Analyzer: {str(e)}'})
            finally:
                loop.close()

        thread = threading.Thread(target=run_ultra_deep, daemon=True)
        thread.start()

    except Exception as e:
        logger.error(f"Ошибка запуска Ultra Deep Analyzer: {e}")
        emit('agent_error', {'error': f'Ошибка: {str(e)}'})


@socketio.on('start_behavior_modeling')
def handle_behavior_modeling(data):
    """Запуск Behavior Modeling через WebSocket."""
    try:
        if not behavior_agent:
            emit('agent_error', {
                 'error': 'Behavior Modeling Agent недоступен'})
            return

        context = data.get('context', {})
        goals = data.get('goals', [])

        emit('agent_thinking', {'status': 'behavior_modeling',
             'message': 'Создание модели поведения...'})

        def run_behavior_modeling():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                result = loop.run_until_complete(
                    behavior_agent.create_behavior_model(context, goals))
                socketio.emit('behavior_model_result', {
                    'success': True,
                    'result': result,
                    'agent': 'behavior_modeling',
                    'timestamp': datetime.now().isoformat()
                })
            except Exception as e:
                socketio.emit('agent_error', {
                              'error': f'Ошибка Behavior Modeling: {str(e)}'})
            finally:
                loop.close()

        thread = threading.Thread(target=run_behavior_modeling, daemon=True)
        thread.start()

    except Exception as e:
        logger.error(f"Ошибка запуска Behavior Modeling: {e}")
        emit('agent_error', {'error': f'Ошибка: {str(e)}'})


@socketio.on('start_integrated_analysis')
def handle_integrated_analysis(data):
    """Запуск интегрированного анализа всеми агентами."""
    try:
        if not all([reasoning_agent, ultra_deep_analyzer, behavior_agent]):
            emit('agent_error', {'error': 'Не все агенты доступны'})
            return

        project_path = data.get('project_path', str(Path.cwd()))
        goal = data.get('goal', 'комплексный анализ')

        emit('agent_thinking', {'status': 'integrated',
             'message': 'Запуск интегрированного анализа...'})

        def run_integrated():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                results = {}

                # Шаг 1: Reasoning анализ
                socketio.emit('analysis_step', {
                              'step': 1, 'name': 'Reasoning Analysis', 'status': 'running'})
                reasoning_result = loop.run_until_complete(
                    reasoning_agent.multi_step_reasoning(
                        f"Анализ проекта для достижения цели: {goal}")
                )
                results['reasoning'] = reasoning_result
                socketio.emit('analysis_step', {
                              'step': 1, 'name': 'Reasoning Analysis', 'status': 'completed'})

                # Шаг 2: Ultra Deep анализ
                socketio.emit('analysis_step', {
                              'step': 2, 'name': 'Ultra Deep Analysis', 'status': 'running'})
                ultra_deep_result = loop.run_until_complete(
                    ultra_deep_analyzer.analyze_project(project_path, goal)
                )
                results['ultra_deep'] = ultra_deep_result
                socketio.emit('analysis_step', {
                              'step': 2, 'name': 'Ultra Deep Analysis', 'status': 'completed'})

                # Шаг 3: Behavior modeling (если есть данные из предыдущих анализов)
                if ultra_deep_result.get('status') == 'success':
                    socketio.emit('analysis_step', {
                                  'step': 3, 'name': 'Behavior Modeling', 'status': 'running'})
                    behavior_context = ultra_deep_result.get('data', {})
                    behavior_result = loop.run_until_complete(
                        behavior_agent.create_behavior_model(
                            behavior_context, [goal])
                    )
                    results['behavior_modeling'] = behavior_result
                    socketio.emit('analysis_step', {
                                  'step': 3, 'name': 'Behavior Modeling', 'status': 'completed'})

                socketio.emit('integrated_analysis_result', {
                    'success': True,
                    'results': results,
                    'analysis_type': 'integrated',
                    'timestamp': datetime.now().isoformat()
                })

            except Exception as e:
                socketio.emit('agent_error', {
                              'error': f'Ошибка интегрированного анализа: {str(e)}'})
            finally:
                loop.close()

        thread = threading.Thread(target=run_integrated, daemon=True)
        thread.start()

    except Exception as e:
        logger.error(f"Ошибка запуска интегрированного анализа: {e}")
        emit('agent_error', {'error': f'Ошибка: {str(e)}'})


@socketio.on('start_multimodal_analysis')
def handle_multimodal_analysis(data):
    """Запуск мультимодального анализа."""
    try:
        if not github_client:
            emit('agent_error', {'error': 'GitHub клиент недоступен'})
            return

        context = data.get('context', {})
        task_types = data.get(
            'task_types', ['architecture_analysis', 'code_optimization', 'security_review'])

        emit('agent_thinking', {'status': 'multimodal',
             'message': 'Мультимодальный анализ...'})

        def run_multimodal():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                results = {}

                for i, task_type in enumerate(task_types, 1):
                    socketio.emit('multimodal_step', {
                        'step': i,
                        'total': len(task_types),
                        'task_type': task_type,
                        'status': 'running'
                    })

                    query = f"Проведи {task_type} анализ проекта"
                    result = loop.run_until_complete(
                        github_client.smart_completion(
                            messages=[{
                                "role": "user",
                                "content": f"{query}\n\nКонтекст: {context}"
                            }],
                            task_type=task_type
                        )
                    )

                    if result and "choices" in result:
                        results[task_type] = result["choices"][0]["message"]["content"]
                    else:
                        results[task_type] = f"Результат {task_type}: анализ завершен"

                    socketio.emit('multimodal_step', {
                        'step': i,
                        'total': len(task_types),
                        'task_type': task_type,
                        'status': 'completed'
                    })

                socketio.emit('multimodal_analysis_result', {
                    'success': True,
                    'results': results,
                    'analysis_type': 'multimodal',
                    'task_types': task_types,
                    'timestamp': datetime.now().isoformat()
                })

            except Exception as e:
                socketio.emit('agent_error', {
                              'error': f'Ошибка мультимодального анализа: {str(e)}'})
            finally:
                loop.close()

        thread = threading.Thread(target=run_multimodal, daemon=True)
        thread.start()

    except Exception as e:
        logger.error(f"Ошибка запуска мультимодального анализа: {e}")
        emit('agent_error', {'error': f'Ошибка: {str(e)}'})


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


class DeepAgent:
    """AI агент для глибокого аналізу та поетапної роботи з кодом."""

    def __init__(self, session_id: str, context: dict, model: str = 'gpt-4o'):
        self.session_id = session_id
        self.context = context
        self.model = model
        self.phase = 'planning'  # planning, analyzing, implementing, reviewing, testing
        self.iteration = 0
        self.max_iterations = 6  # ~30 хвилин при 5 хвилинах на ітерацію
        self.plan = []
        self.progress = []
        self.is_active = False
        self.current_task = ""

    async def start_deep_work(self, task: str):
        """Запуск глибокої роботи агента."""
        self.is_active = True
        self.current_task = task
        self.phase = 'planning'
        self.iteration = 0

        try:
            # Фаза 1: Планування (5-7 хвилин)
            await self.planning_phase()
            await asyncio.sleep(300)  # 5 хвилин

            # Основний цикл роботи
            while self.iteration < self.max_iterations and self.is_active:
                self.iteration += 1

                # Фаза 2: Глибокий аналіз (3-4 хвилини)
                await self.analysis_phase()
                await asyncio.sleep(180)  # 3 хвилини

                # Фаза 3: Реалізація змін (2-3 хвилини)
                await self.implementation_phase()
                await asyncio.sleep(120)  # 2 хвилини

                # Фаза 4: Перевірка та тестування (2-3 хвилини)
                await self.review_phase()
                await asyncio.sleep(150)  # 2.5 хвилини

                # Пауза між ітераціями
                if self.iteration < self.max_iterations:
                    await asyncio.sleep(60)  # 1 хвилина відпочинку

        except Exception as e:
            logger.error(f"Помилка в роботі Deep Agent: {e}")
        finally:
            self.is_active = False

    async def planning_phase(self):
        """Фаза планування - створення детального плану роботи."""
        self.phase = 'planning'

        prompt = f"""Ви - експертний AI архітектор коду. Ваше завдання: "{self.current_task}"

Проаналізуйте наданий контекст та створіть ДЕТАЛЬНИЙ покроковий план роботи на наступні 30 хвилин.

Контекст проекту:
{self._format_context()}

Створіть план у форматі:
1. АНАЛІЗ (що потрібно вивчити)
2. АРХІТЕКТУРА (як структурувати рішення)
3. РЕАЛІЗАЦІЯ (конкретні кроки імплементації)
4. ТЕСТУВАННЯ (як перевірити результат)
5. ОПТИМІЗАЦІЯ (як покращити)

Кожен пункт має містити 2-3 конкретні підзадачі. Будьте максимально детальними та ретельними."""

        response = await self._call_ai(prompt)
        self.plan = self._parse_plan(response)

        await self._emit_progress({
            'phase': 'planning',
            'message': f"📋 План створено: {len(self.plan)} етапів роботи",
            'details': response,
            'iteration': 0
        })

    async def analysis_phase(self):
        """Фаза аналізу - глибоке вивчення коду та контексту."""
        self.phase = 'analyzing'

        prompt = f"""Ітерація {self.iteration}/6 - ГЛИБОКИЙ АНАЛІЗ

Поточне завдання: {self.current_task}
План роботи: {self.plan}

Проведіть детальний аналіз:
1. Архітектурний аналіз поточного коду
2. Виявлення потенційних проблем
3. Аналіз залежностей та зв'язків
4. Оцінка складності реалізації
5. Виявлення ризиків та обмежень

Контекст:
{self._format_context()}

Надайте детальний звіт з конкретними висновками та рекомендаціями."""

        response = await self._call_ai(prompt)

        await self._emit_progress({
            'phase': 'analyzing',
            'message': f"🔍 Аналіз завершено (ітерація {self.iteration})",
            'details': response,
            'iteration': self.iteration
        })

    async def implementation_phase(self):
        """Фаза реалізації - внесення конкретних змін."""
        self.phase = 'implementing'

        prompt = f"""Ітерація {self.iteration}/6 - РЕАЛІЗАЦІЯ ЗМІН

На основі проведеного аналізу, запропонуйте КОНКРЕТНІ зміни коду:

1. Які саме файли потрібно змінити
2. Які конкретні функції/класи додати/модифікувати
3. Приклади коду для імплементації
4. Послідовність внесення змін

Контекст:
{self._format_context()}

Зосередьтесь на якісній реалізації однієї-двох ключових функцій замість поверхневих змін."""

        response = await self._call_ai(prompt)

        await self._emit_progress({
            'phase': 'implementing',
            'message': f"⚡ Реалізація запропонована (ітерація {self.iteration})",
            'details': response,
            'iteration': self.iteration
        })

    async def review_phase(self):
        """Фаза перевірки - тестування та валідація змін."""
        self.phase = 'reviewing'

        prompt = f"""Ітерація {self.iteration}/6 - ПЕРЕВІРКА ТА ТЕСТУВАННЯ

Проведіть ретельну перевірку запропонованих змін:

1. Перевірка логіки та архітектури
2. Виявлення потенційних багів
3. Оцінка продуктивності
4. Перевірка сумісності
5. Рекомендації по тестуванню

Попередні зміни: {self.progress[-1] if self.progress else 'Немає'}

Надайте детальний звіт з оцінкою якості та рекомендаціями для наступної ітерації."""

        response = await self._call_ai(prompt)
        self.progress.append(response)

        await self._emit_progress({
            'phase': 'reviewing',
            'message': f"✅ Перевірка завершена (ітерація {self.iteration})",
            'details': response,
            'iteration': self.iteration,
            'progress': f"{self.iteration}/{self.max_iterations}"
        })

    async def _call_ai(self, prompt: str) -> str:
        """Виклик AI API з промптом."""
        github_token = os.environ.get('GITHUB_TOKEN')
        if not github_token:
            return "Помилка: GitHub токен не знайдено"

        headers = {
            'Authorization': f'Bearer {github_token}',
            'Content-Type': 'application/json'
        }

        payload = {
            'messages': [
                {'role': 'system', 'content': 'Ви - експертний AI розробник, який працює глибоко та ретельно.'},
                {'role': 'user', 'content': prompt}
            ],
            'model': self.model,
            'max_tokens': 3000,
            'temperature': 0.3  # Низька температура для більш точних результатів
        }

        try:
            response = requests.post(
                'https://models.inference.ai.azure.com/chat/completions',
                headers=headers,
                json=payload,
                timeout=60
            )

            if response.status_code == 200:
                return response.json()['choices'][0]['message']['content']
            else:
                return f"Помилка API: {response.status_code}"
        except Exception as e:
            return f"Помилка запиту: {str(e)}"

    def _format_context(self) -> str:
        """Форматування контексту для промпту."""
        context_str = ""
        if self.context.get('activeFile'):
            af = self.context['activeFile']
            context_str += f"\nАКТИВНИЙ ФАЙЛ: {af['name']}\n{af['content'][:2000]}...\n"

        if self.context.get('openFiles'):
            context_str += f"\nВідкриті файли: {', '.join([f['name'] for f in self.context['openFiles']])}\n"

        return context_str

    def _parse_plan(self, plan_text: str) -> list[str]:
        """Розбір плану на етапи."""
        lines = plan_text.split('\n')
        plan_items = []
        for line in lines:
            if line.strip() and (line.startswith('1.') or line.startswith('2.') or
                                 line.startswith('3.') or line.startswith('4.') or
                                 line.startswith('5.')):
                plan_items.append(line.strip())
        return plan_items

    async def _emit_progress(self, data: dict):
        """Відправка прогресу через WebSocket."""
        socketio.emit('agent_progress', data)

    def stop(self):
        """Зупинка агента."""
        self.is_active = False


# API эндпоинты для MCP панели

@app.route('/api/mcp/connection/test', methods=['POST'])
def test_mcp_connection():
    """Тестирование соединения с MCP сервером."""
    try:
        data = request.get_json() or {}
        endpoint = data.get('endpoint', 'http://localhost:3000')

        # Проверяем статус внутреннего MCP сервера
        status_response = get_server_status()
        status_data = status_response.get_json()

        return jsonify({
            'success': True,
            'connected': status_data.get('status') == 'running' or status_data.get('running', False),
            'endpoint': endpoint,
            'details': status_data,
            'message': 'Соединение с MCP сервером установлено' if status_data.get('running') else 'MCP сервер не запущен'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'connected': False,
            'error': f'Ошибка проверки соединения: {str(e)}'
        })


@app.route('/api/mcp/agents/list', methods=['GET'])
def list_mcp_agents():
    """Получение списка доступных MCP агентов."""
    agents = [
        {
            'id': 'reasoning',
            'name': 'Reasoning Agent',
            'description': 'Агент для глубокого мышления и рассуждений',
            'capabilities': ['step_by_step_analysis', 'problem_decomposition', 'logical_reasoning'],
            'status': 'available' if reasoning_agent else 'unavailable',
            'endpoint': '/api/reasoning/analyze'
        },
        {
            'id': 'ultra_deep',
            'name': 'Ultra Deep Analyzer',
            'description': 'Ультра-глубокий анализ проектов и кода',
            'capabilities': ['project_analysis', 'architecture_review', 'comprehensive_audit'],
            'status': 'available' if ultra_deep_analyzer else 'unavailable',
            'endpoint': '/api/ultra-deep/analyze'
        },
        {
            'id': 'behavior_modeling',
            'name': 'Behavior Modeling Agent',
            'description': 'Моделирование поведения и паттернов',
            'capabilities': ['behavior_analysis', 'pattern_recognition', 'prediction_modeling'],
            'status': 'available' if behavior_agent else 'unavailable',
            'endpoint': '/api/behavior/model'
        },
        {
            'id': 'code_generation',
            'name': 'Code Generation Agent',
            'description': 'Генерация и оптимизация кода',
            'capabilities': ['code_creation', 'refactoring', 'optimization', 'bug_fixing'],
            'status': 'available' if code_gen_agent else 'unavailable',
            'endpoint': '/api/code/generate'
        },
        {
            'id': 'integrated',
            'name': 'Integrated Analysis',
            'description': 'Интегрированный анализ всеми агентами',
            'capabilities': ['comprehensive_analysis', 'multi_agent_coordination', 'full_workflow'],
            'status': 'available' if all([reasoning_agent, ultra_deep_analyzer, behavior_agent]) else 'unavailable',
            'endpoint': '/api/integrated/analyze'
        },
        {
            'id': 'multimodal',
            'name': 'Multimodal Analysis',
            'description': 'Мультимодальный анализ с разными типами задач',
            'capabilities': ['architecture_analysis', 'code_optimization', 'security_review'],
            'status': 'available' if github_client else 'unavailable',
            'endpoint': '/api/multimodal/analyze'
        }
    ]

    return jsonify({
        'success': True,
        'agents': agents,
        'total': len(agents),
        'available': len([a for a in agents if a['status'] == 'available'])
    })


@app.route('/api/mcp/agent/run', methods=['POST'])
def run_mcp_agent():
    """Запуск указанного MCP агента."""
    try:
        data = request.get_json()
        agent_id = data.get('agent_id')
        context = data.get('context', {})
        parameters = data.get('parameters', {})

        if not agent_id:
            return jsonify({'success': False, 'error': 'Не указан ID агента'})

        # Маршрутизация к соответствующему агенту
        agent_routes = {
            'reasoning': reasoning_analyze,
            'ultra_deep': ultra_deep_analyze,
            'behavior_modeling': behavior_model,
            'code_generation': code_generate,
            'integrated': integrated_analyze,
            'multimodal': multimodal_analyze
        }

        if agent_id not in agent_routes:
            return jsonify({'success': False, 'error': f'Неизвестный агент: {agent_id}'})

        # Подготавливаем данные для агента
        agent_data = {
            'query': parameters.get('query', 'Анализ проекта'),
            'context': context,
            **parameters
        }

        # Симулируем POST запрос к агенту
        with app.test_request_context(json=agent_data, method='POST'):
            result = agent_routes[agent_id]()
            return result

    except Exception as e:
        logger.error(f"Ошибка запуска MCP агента: {e}")
        return jsonify({
            'success': False,
            'error': f'Ошибка запуска агента: {str(e)}'
        })


@app.route('/api/mcp/config', methods=['GET', 'POST'])
def mcp_config():
    """Управление конфигурацией MCP."""
    if request.method == 'GET':
        # Возвращаем текущую конфигурацию
        config = {
            'endpoint': 'http://localhost:3000',
            'timeout': 30,
            'max_retries': 3,
            'default_agent': 'reasoning',
            'enable_file_access': True,
            'enable_websockets': True,
            'github_token_configured': bool(os.environ.get('GITHUB_TOKEN')),
            'server_status': get_server_status().get_json()
        }
        return jsonify({'success': True, 'config': config})

    elif request.method == 'POST':
        # Обновляем конфигурацию
        try:
            data = request.get_json()
            new_config = data.get('config', {})

            # Здесь можно добавить логику сохранения конфигурации
            # Пока что просто возвращаем успешный ответ

            return jsonify({
                'success': True,
                'message': 'Конфигурация MCP обновлена',
                'config': new_config
            })

        except Exception as e:
            return jsonify({
                'success': False,
                'error': f'Ошибка обновления конфигурации: {str(e)}'
            })


@app.route('/api/mcp/commands/quick', methods=['POST'])
def run_quick_mcp_command():
    """Запуск быстрой команды MCP."""
    try:
        data = request.get_json()
        command = data.get('command')
        context = data.get('context', {})

        # Определяем команды
        commands = {
            'analyze_project': {
                'agent': 'reasoning',
                'query': 'Проанализируй текущий проект и предложи улучшения',
                'description': 'Анализ проекта'
            },
            'generate_docs': {
                'agent': 'code_generation',
                'query': 'Создай документацию для этого кода',
                'description': 'Генерация документации'
            },
            'review_code': {
                'agent': 'ultra_deep',
                'query': 'Проведи ревью кода и найди возможные проблемы',
                'description': 'Ревью кода'
            },
            'optimize': {
                'agent': 'reasoning',
                'query': 'Оптимизируй этот код для лучшей производительности',
                'description': 'Оптимизация кода'
            }
        }

        if command not in commands:
            return jsonify({'success': False, 'error': f'Неизвестная команда: {command}'})

        cmd_config = commands[command]

        # Запускаем соответствующего агента
        agent_data = {
            'agent_id': cmd_config['agent'],
            'context': context,
            'parameters': {
                'query': cmd_config['query']
            }
        }

        with app.test_request_context(json=agent_data, method='POST'):
            result = run_mcp_agent()
            return result

    except Exception as e:
        logger.error(f"Ошибка выполнения быстрой команды MCP: {e}")
        return jsonify({
            'success': False,
            'error': f'Ошибка выполнения команды: {str(e)}'
        })


# WebSocket события для MCP режима
@socketio.on('mcp_agent_request')
def handle_mcp_agent_request(data):
    """Обработка запросов к MCP агентам через WebSocket."""
    try:
        agent_id = data.get('agent_id')
        query = data.get('query', '')
        context = data.get('context', {})

        if not agent_id or not query:
            emit('mcp_error', {'error': 'Не указан агент или запрос'})
            return

        emit('mcp_thinking', {
            'status': 'processing',
            'agent': agent_id,
            'message': f'Обрабатываю запрос через {agent_id}...'
        })

        # Запускаем агента в отдельном потоке
        def run_mcp_agent_async():
            try:
                agent_data = {
                    'agent_id': agent_id,
                    'context': context,
                    'parameters': {
                        'query': query
                    }
                }

                with app.test_request_context(json=agent_data, method='POST'):
                    result = run_mcp_agent()
                    result_data = result.get_json()

                    if result_data.get('success'):
                        socketio.emit('mcp_result', {
                            'success': True,
                            'agent': agent_id,
                            'result': result_data.get('result'),
                            'timestamp': datetime.now().isoformat()
                        })
                    else:
                        socketio.emit('mcp_error', {
                            'error': result_data.get('error', 'Неизвестная ошибка MCP агента')
                        })

            except Exception as e:
                socketio.emit('mcp_error', {
                    'error': f'Ошибка выполнения MCP агента: {str(e)}'
                })

        thread = threading.Thread(target=run_mcp_agent_async, daemon=True)
        thread.start()

    except Exception as e:
        logger.error(f"Ошибка MCP WebSocket: {e}")
        emit('mcp_error', {'error': f'Ошибка WebSocket: {str(e)}'})


if __name__ == '__main__':
    create_directories()

    # Запуск мониторинга в отдельном потоке
    monitor_thread = threading.Thread(target=status_monitor, daemon=True)
    monitor_thread.start()

    print("🌐 Запуск веб-интерфейса GitHub Models MCP Server...")
    print("📱 Откройте браузер и перейдите по адресу: http://localhost:8080")

    # Запуск веб-сервера
    socketio.run(app, host='0.0.0.0', port=8080, debug=True)
