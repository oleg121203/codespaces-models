"""
Agent manager for coordinating all agents
"""

import os
from typing import Dict, Any, Optional
from datetime import datetime

from ...models.github_models import GitHubModelsClient
from ...agents.reasoning_agent import ReasoningAgent
from ...agents.ultra_deep_analyzer import UltraDeepAnalyzer
from ...agents.behavior_modeling_agent import BehaviorModelingAgent
from ...agents.code_generation_agent import CodeGenerationAgent

from ..core.logger import get_gui_logger
from ..core.config import get_config
from .status import StatusTracker
from .executor import AgentExecutor


class AgentManager:
    """Manager for coordinating all agents."""

    def __init__(self):
        self.logger = get_gui_logger()
        self.config = get_config()
        self.status_tracker = StatusTracker()
        self.executor = AgentExecutor(self.status_tracker)

        # Initialize GitHub Models client
        self._github_client = self._init_github_client()

        # Initialize agents
        self._agents = self._init_agents()

        self.logger.info("AgentManager initialized")

    def _init_github_client(self) -> Optional[GitHubModelsClient]:
        """Initializes the GitHub Models client."""
        github_token = os.environ.get('GITHUB_TOKEN')

        if not github_token:
            self.logger.warning(
                "GITHUB_TOKEN not found - some features will be unavailable")
            return None

        try:
            client = GitHubModelsClient(token=github_token)
            self.logger.info("GitHub Models client initialized successfully")
            return client

        except Exception as e:
            self.logger.error(
                f"Error initializing GitHub Models client: {str(e)}")
            return None

    def _init_agents(self) -> Dict[str, Any]:
        """Initializes all agents."""
        agents = {}

        if not self._github_client:
            self.logger.warning(
                "GitHub client not available - agents will not be initialized")
            return agents

        try:
            # Reasoning Agent
            agents['reasoning'] = ReasoningAgent(self._github_client)
            self.logger.info("ReasoningAgent initialized")

            # Ultra Deep Analyzer
            agents['ultra_deep'] = UltraDeepAnalyzer(self._github_client)
            self.logger.info("UltraDeepAnalyzer initialized")

            # Behavior Modeling Agent
            agents['behavior_modeling'] = BehaviorModelingAgent(
                self._github_client)
            self.logger.info("BehaviorModelingAgent initialized")

            # Code Generation Agent
            agents['code_generation'] = CodeGenerationAgent(
                self._github_client)
            self.logger.info("CodeGenerationAgent initialized")

        except Exception as e:
            self.logger.error(f"Error initializing agents: {str(e)}")

        return agents

    def get_agents_info(self) -> Dict[str, Any]:
        """Gets information about all agents."""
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
        """Gets the status of a specific agent."""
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
        """Executes the reasoning agent."""
        if 'reasoning' not in self._agents:
            raise Exception("Reasoning agent not available")

        agent = self._agents['reasoning']

        async def _execute():
            # Assuming multi_step_reasoning is an async method
            return await agent.multi_step_reasoning(
                problem=query, model=model
            )

        task_id = self.executor.execute_agent(
            agent_name='reasoning',
            agent_function=_execute
        )

        return {
            'task_id': task_id,
            'message': 'Reasoning agent started'
        }

    def execute_ultra_deep_agent(
        self,
        project_path: str,
        analysis_prompt: str = 'Perform a comprehensive project analysis',
        model: str = 'gpt-4o'
    ) -> Dict[str, Any]:
        """Executes the ultra deep agent."""
        if 'ultra_deep' not in self._agents:
            raise Exception("Ultra Deep agent not available")

        agent = self._agents['ultra_deep']

        async def _execute():
            return await agent.analyze_project(
                project_path=project_path,
                analysis_prompt=analysis_prompt
            )

        task_id = self.executor.execute_agent(
            agent_name='ultra_deep',
            agent_function=_execute
        )

        return {
            'task_id': task_id,
            'message': 'Ultra Deep agent started'
        }

    def execute_behavior_agent(
        self,
        behavior_data: Dict[str, Any],
        analysis_type: str = 'pattern_analysis',
        model: str = 'gpt-4o'
    ) -> Dict[str, Any]:
        """Executes the behavior modeling agent."""
        if 'behavior_modeling' not in self._agents:
            raise Exception("Behavior Modeling agent not available")

        agent = self._agents['behavior_modeling']

        async def _execute():
            return await agent.analyze_behavior(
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
            'message': 'Behavior Modeling agent started'
        }

    def execute_code_generation_agent(
        self,
        query: str,
        model: str = 'gpt-4o-mini',
        **kwargs
    ) -> Dict[str, Any]:
        """Executes the code generation agent."""
        if 'code_generation' not in self._agents:
            raise Exception("Code Generation agent not available")

        agent = self._agents['code_generation']

        async def _execute():
            return await agent.generate_code(
                requirements=query,
                language=kwargs.get('language', 'python'),
                style=kwargs.get('style', 'clean'),
                model=model
            )

        task_id = self.executor.execute_agent(
            agent_name='code_generation',
            agent_function=_execute
        )

        return {
            'task_id': task_id,
            'message': 'Code Generation agent started'
        }

    def execute_integrated_analysis(
        self,
        project_path: str,
        analysis_options: Dict[str, Any],
        model: str = 'gpt-4o'
    ) -> Dict[str, Any]:
        """Executes an integrated analysis."""
        async def _execute():
            results = {}

            # Ultra Deep analysis
            if 'ultra_deep' in self._agents:
                ultra_deep_agent = self._agents['ultra_deep']
                results['ultra_deep'] = await ultra_deep_agent.analyze_project(
                    project_path=project_path,
                    model=model
                )

            # Reasoning analysis
            if 'reasoning' in self._agents and analysis_options.get('reasoning_query'):
                reasoning_agent = self._agents['reasoning']
                results['reasoning'] = await reasoning_agent.multi_step_reasoning(
                    problem=analysis_options['reasoning_query'],
                    model=model
                )

            return results

        task_id = self.executor.execute_agent(
            agent_name='integrated',
            agent_function=_execute
        )

        return {
            'task_id': task_id,
            'message': 'Integrated analysis started'
        }

    def execute_multimodal_analysis(
        self,
        content: Dict[str, Any],
        content_type: str = 'mixed',
        model: str = 'gpt-4o'
    ) -> Dict[str, Any]:
        """Executes a multimodal analysis."""
        async def _execute():
            # Analysis of different content types
            if content_type == 'code' and 'ultra_deep' in self._agents:
                agent = self._agents['ultra_deep']
                return await agent.analyze_project(
                    project_path=content.get('path', ''),
                    model=model
                )

            elif content_type == 'text' and 'reasoning' in self._agents:
                agent = self._agents['reasoning']
                return await agent.multi_step_reasoning(
                    problem=content.get('text', ''),
                    model=model
                )

            else:
                return {'error': 'Unsupported content type'}

        task_id = self.executor.execute_agent(
            agent_name='multimodal',
            agent_function=_execute
        )

        return {
            'task_id': task_id,
            'message': 'Multimodal analysis started'
        }

    def get_system_health(self) -> Dict[str, Any]:
        """Checks the system health."""
        return {
            'github_client_available': self._github_client is not None,
            'agents_available': list(self._agents.keys()),
            'total_agents': len(self._agents),
            'active_tasks': len(self.executor.get_running_tasks()),
            'status_tracker_active': True
        }

    def get_current_time(self) -> str:
        """Gets the current time."""
        return datetime.now().isoformat()

    def cleanup(self):
        """Cleans up resources."""
        self.executor.cleanup_finished_tasks()
        self.status_tracker.cleanup_finished()
        self.logger.info("AgentManager cleaned up")
