"""
Agent manager for coordinating all agents
Менеджер агентів для координації всіх агентів
"""

import os
from typing import Dict, Any, List, Optional
from datetime import datetime

from ...models.github_models import GitHubModelsClient
from ...agents.reasoning_agent import ReasoningAgent
from ...agents.ultra_deep_analyzer import UltraDeepAnalyzer
from ...agents.behavior_modeling_agent import BehaviorModelingAgent
from ...agents.code_generation_agent import CodeGenerationAgent

from ..core.logger import get_gui_logger
from ..core.config import get_config
from .status import StatusTracker, AgentStatus
from .executor import AgentExecutor


class AgentManager:
    """Менеджер для управління всіма агентами."""

    def __init__(self):
        self.logger = get_gui_logger()
        self.config = get_config()
        self.status_tracker = StatusTracker()
        self.executor = AgentExecutor(self.status_tracker)

        # Ініціалізація клієнта GitHub Models
        self._github_client = self._init_github_client()

        # Ініціалізація агентів
        self._agents = self._init_agents()

        self.logger.info("AgentManager ініціалізовано")

    def _init_github_client(self) -> Optional[GitHubModelsClient]:
        """Ініціалізація GitHub Models клієнта."""
        github_token = os.environ.get('GITHUB_TOKEN')

        if not github_token:
            self.logger.warning(
                "GITHUB_TOKEN не знайдено - деякі функції будуть недоступні")
            return None

        try:
            client = GitHubModelsClient(token=github_token)
            self.logger.info("GitHub Models клієнт успішно ініціалізовано")
            return client

        except Exception as e:
            self.logger.error(
                f"Помилка ініціалізації GitHub Models клієнта: {str(e)}")
            return None

    def _init_agents(self) -> Dict[str, Any]:
        """Ініціалізація всіх агентів."""
        agents = {}

        if not self._github_client:
            self.logger.warning(
                "GitHub клієнт недоступний - агенти не будуть ініціалізовані")
            return agents

        try:
            # Reasoning Agent
            agents['reasoning'] = ReasoningAgent(self._github_client)
            self.logger.info("ReasoningAgent ініціалізовано")

            # Ultra Deep Analyzer
            agents['ultra_deep'] = UltraDeepAnalyzer(self._github_client)
            self.logger.info("UltraDeepAnalyzer ініціалізовано")

            # Behavior Modeling Agent
            agents['behavior_modeling'] = BehaviorModelingAgent(
                self._github_client)
            self.logger.info("BehaviorModelingAgent ініціалізовано")

            # Code Generation Agent
            agents['code_generation'] = CodeGenerationAgent(
                self._github_client)
            self.logger.info("CodeGenerationAgent ініціалізовано")

        except Exception as e:
            self.logger.error(f"Помилка ініціалізації агентів: {str(e)}")

        return agents

    def get_agents_info(self) -> Dict[str, Any]:
        """Отримання інформації про всіх агентів."""
        agents_info = {}

        for agent_name, config in self.config.AGENT_CONFIGS.items():
            agent_available = agent_name in self._agents
            status = self.status_tracker.get_status(agent_name)

            agents_info[agent_name] = {
                'name': config['name'],
                'description': config['description'],
                'capabilities': config['capabilities'],
                'default_model': config['default_model'],
                'available': agent_available,
                'status': status.to_dict() if status else None
            }

        return agents_info

    def get_agent_status(self, agent_name: str) -> Optional[Dict[str, Any]]:
        """Отримання статусу конкретного агента."""
        status = self.status_tracker.get_status(agent_name)

        if status:
            return status.to_dict()

        return {
            'name': agent_name,
            'state': 'unknown',
            'available': agent_name in self._agents
        }

    def execute_reasoning_agent(
        self,
        query: str,
        model: str = 'gpt-4o'
    ) -> Dict[str, Any]:
        """Виконання reasoning агента."""
        if 'reasoning' not in self._agents:
            raise Exception("Reasoning агент недоступний")

        agent = self._agents['reasoning']

        def _execute():
            return agent.multi_step_reasoning(
                query=query,
                model=model
            )

        task_id = self.executor.execute_agent(
            agent_name='reasoning',
            agent_function=_execute
        )

        return {
            'task_id': task_id,
            'message': 'Reasoning агент запущено'
        }

    def execute_ultra_deep_agent(
        self,
        project_path: str,
        analysis_type: str = 'comprehensive',
        model: str = 'gpt-4o'
    ) -> Dict[str, Any]:
        """Виконання ultra deep агента."""
        if 'ultra_deep' not in self._agents:
            raise Exception("Ultra Deep агент недоступний")

        agent = self._agents['ultra_deep']

        def _execute():
            return agent.analyze_project(
                project_path=project_path,
                analysis_type=analysis_type,
                model=model
            )

        task_id = self.executor.execute_agent(
            agent_name='ultra_deep',
            agent_function=_execute
        )

        return {
            'task_id': task_id,
            'message': 'Ultra Deep агент запущено'
        }

    def execute_behavior_agent(
        self,
        behavior_data: Dict[str, Any],
        analysis_type: str = 'pattern_analysis',
        model: str = 'gpt-4o'
    ) -> Dict[str, Any]:
        """Виконання behavior modeling агента."""
        if 'behavior_modeling' not in self._agents:
            raise Exception("Behavior Modeling агент недоступний")

        agent = self._agents['behavior_modeling']

        def _execute():
            return agent.analyze_behavior(
                behavior_data=behavior_data,
                analysis_type=analysis_type,
                model=model
            )

        task_id = self.executor.execute_agent(
            agent_name='behavior_modeling',
            agent_function=_execute
        )

        return {
            'task_id': task_id,
            'message': 'Behavior Modeling агент запущено'
        }

    def execute_code_generation_agent(
        self,
        requirements: str,
        language: str = 'python',
        style: str = 'clean',
        model: str = 'gpt-4o-mini'
    ) -> Dict[str, Any]:
        """Виконання code generation агента."""
        if 'code_generation' not in self._agents:
            raise Exception("Code Generation агент недоступний")

        agent = self._agents['code_generation']

        def _execute():
            return agent.generate_code(
                requirements=requirements,
                language=language,
                style=style,
                model=model
            )

        task_id = self.executor.execute_agent(
            agent_name='code_generation',
            agent_function=_execute
        )

        return {
            'task_id': task_id,
            'message': 'Code Generation агент запущено'
        }

    def execute_integrated_analysis(
        self,
        project_path: str,
        analysis_options: Dict[str, Any],
        model: str = 'gpt-4o'
    ) -> Dict[str, Any]:
        """Виконання інтегрованого аналізу."""
        def _execute():
            results = {}

            # Ultra Deep аналіз
            if 'ultra_deep' in self._agents:
                ultra_deep_agent = self._agents['ultra_deep']
                results['ultra_deep'] = ultra_deep_agent.analyze_project(
                    project_path=project_path,
                    model=model
                )

            # Reasoning аналіз
            if 'reasoning' in self._agents and analysis_options.get('reasoning_query'):
                reasoning_agent = self._agents['reasoning']
                results['reasoning'] = reasoning_agent.multi_step_reasoning(
                    query=analysis_options['reasoning_query'],
                    model=model
                )

            return results

        task_id = self.executor.execute_agent(
            agent_name='integrated',
            agent_function=_execute
        )

        return {
            'task_id': task_id,
            'message': 'Інтегрований аналіз запущено'
        }

    def execute_multimodal_analysis(
        self,
        content: Dict[str, Any],
        content_type: str = 'mixed',
        model: str = 'gpt-4o'
    ) -> Dict[str, Any]:
        """Виконання мультимодального аналізу."""
        def _execute():
            # Аналіз різних типів контенту
            if content_type == 'code' and 'ultra_deep' in self._agents:
                agent = self._agents['ultra_deep']
                return agent.analyze_project(
                    project_path=content.get('path', ''),
                    model=model
                )

            elif content_type == 'text' and 'reasoning' in self._agents:
                agent = self._agents['reasoning']
                return agent.multi_step_reasoning(
                    query=content.get('text', ''),
                    model=model
                )

            else:
                return {'error': 'Непідтримуваний тип контенту'}

        task_id = self.executor.execute_agent(
            agent_name='multimodal',
            agent_function=_execute
        )

        return {
            'task_id': task_id,
            'message': 'Мультимодальний аналіз запущено'
        }

    def get_system_health(self) -> Dict[str, Any]:
        """Перевірка здоров'я системи."""
        return {
            'github_client_available': self._github_client is not None,
            'agents_available': list(self._agents.keys()),
            'total_agents': len(self._agents),
            'active_tasks': len(self.executor.get_running_tasks()),
            'status_tracker_active': True
        }

    def get_current_time(self) -> str:
        """Отримання поточного часу."""
        return datetime.now().isoformat()

    def cleanup(self):
        """Очищення ресурсів."""
        self.executor.cleanup_finished_tasks()
        self.status_tracker.cleanup_finished()
        self.logger.info("AgentManager очищено")
