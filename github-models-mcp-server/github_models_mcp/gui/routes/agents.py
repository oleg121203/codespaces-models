"""
Agent routes for web interface
Маршрути для управління агентами
"""

from flask import Blueprint, render_template, request, jsonify, current_app
from typing import Dict, Any

from ..core.logger import get_gui_logger
from ..agents import AgentManager

logger = get_gui_logger()
agents_bp = Blueprint('agents', __name__)


@agents_bp.route('/')
def index():
    """Головна сторінка агентів."""
    return render_template('agents.html')


@agents_bp.route('/list')
def list_agents():
    """Список доступних агентів."""
    try:
        agent_manager = AgentManager()
        agents_info = agent_manager.get_agents_info()

        return jsonify({
            'success': True,
            'agents': agents_info
        })

    except Exception as e:
        logger.error(
            f"Помилка отримання списку агентів: {str(e)}", exc_info=True)
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@agents_bp.route('/status/<agent_name>')
def agent_status(agent_name: str):
    """Статус конкретного агента."""
    try:
        agent_manager = AgentManager()
        status = agent_manager.get_agent_status(agent_name)

        return jsonify({
            'success': True,
            'agent': agent_name,
            'status': status
        })

    except Exception as e:
        logger.error(
            f"Помилка отримання статусу агента {agent_name}: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@agents_bp.route('/capabilities/<agent_name>')
def agent_capabilities(agent_name: str):
    """Можливості конкретного агента."""
    try:
        agent_configs = current_app.config.get('AGENT_CONFIGS', {})

        if agent_name not in agent_configs:
            return jsonify({
                'success': False,
                'error': f'Агент {agent_name} не знайдено'
            }), 404

        capabilities = agent_configs[agent_name].get('capabilities', [])

        return jsonify({
            'success': True,
            'agent': agent_name,
            'capabilities': capabilities
        })

    except Exception as e:
        logger.error(
            f"Помилка отримання можливостей агента {agent_name}: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@agents_bp.route('/models')
def available_models():
    """Доступні моделі для агентів."""
    try:
        models = current_app.config.get('AVAILABLE_MODELS', {})

        return jsonify({
            'success': True,
            'models': models
        })

    except Exception as e:
        logger.error(f"Помилка отримання моделей: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500
