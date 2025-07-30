"""
Chat API endpoints for the GitHub Models MCP Server
Handles different chat modes: standard, deep_thinking, mcp_agent, reasoning
"""

from flask import Blueprint, request, jsonify, Response, stream_with_context
import json
import time
import logging
import asyncio
import requests
from typing import Generator, Dict, Any

chat_api = Blueprint('chat_api', __name__, url_prefix='/api/chat')

logger = logging.getLogger(__name__)


class MockGitHubClient:
    def chat_completion(self, model, messages, temperature=0.7, max_tokens=2048):
        # Mock GitHub Models API call
        return f"Mock response from {model}: {messages[-1]['content'][:50]}..."


class MockReasoningAgent:
    def reason(self, query, model, depth=3):
        return {
            'conclusion': f"Reasoning conclusion for: {query}",
            'steps': [
                {'step': 1, 'content': 'Analyzing problem'},
                {'step': 2, 'content': 'Evaluating options'},
                {'step': 3, 'content': 'Drawing conclusions'}
            ],
            'confidence': 0.85
        }


class MockUltraDeepAnalyzer:
    def analyze(self, query, model):
        return {
            'analysis': f"Deep analysis of: {query}",
            'steps': [
                'Initial assessment',
                'Deep dive analysis',
                'Synthesis'
            ],
            'confidence': 0.9
        }


# Global client instances
github_client = MockGitHubClient()
reasoning_agent = MockReasoningAgent()
ultra_deep_agent = MockUltraDeepAnalyzer()


def initialize_chat_components():
    """Initialize chat components if not already initialized"""
    global github_client, reasoning_agent, ultra_deep_agent
    # Components are already initialized as mocks


@chat_api.route('/standard', methods=['POST'])
def standard_chat():
    """Standard chat mode - direct model interaction"""
    try:
        initialize_chat_components()

        data = request.get_json()
        message = data.get('message', '')
        model = data.get('model', 'gpt-4o')
        system_prompt = data.get('system_prompt', '')
        temperature = data.get('temperature', 0.7)
        max_tokens = data.get('max_tokens', 2048)

        # Prepare messages
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})

        # Add conversation history
        history = data.get('history', [])
        messages.extend(history)

        # Add current message
        messages.append({"role": "user", "content": message})

        # Generate response
        response = github_client.chat_completion(
            model=model,
            messages=messages,
            temperature=temperature,
            max_tokens=max_tokens
        )

        return jsonify({
            'success': True,
            'response': response,
            'model': model,
            'tokens_used': len(response.split()) * 1.3  # Rough estimate
        })

    except Exception as e:
        logger.error(f"Standard chat error: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@chat_api.route('/deep-thinking', methods=['POST'])
def deep_thinking_chat():
    """Deep thinking mode with streaming response"""
    try:
        initialize_chat_components()

        data = request.get_json()
        message = data.get('message', '')
        model = data.get('model', 'gpt-4o')
        stream = data.get('stream', False)

        if stream:
            return Response(
                stream_with_context(deep_thinking_stream(message, model)),
                mimetype='text/plain'
            )
        else:
            # Non-streaming response
            result = ultra_deep_agent.analyze(
                query=message,
                model=model
            )

            return jsonify({
                'success': True,
                'response': result.get('analysis', ''),
                'thinking_steps': result.get('steps', []),
                'confidence': result.get('confidence', 0.8),
                'model': model
            })

    except Exception as e:
        logger.error(f"Deep thinking chat error: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


def deep_thinking_stream(message: str, model: str) -> Generator[str, None, None]:
    """Stream deep thinking analysis"""
    try:
        # Send initial status
        yield f"data: {json.dumps({'type': 'status', 'message': 'Starting deep analysis...'})}\n\n"

        # Simulate thinking process with steps
        thinking_steps = [
            "Analyzing the problem space...",
            "Considering multiple perspectives...",
            "Evaluating potential solutions...",
            "Synthesizing comprehensive response..."
        ]

        for i, step in enumerate(thinking_steps):
            yield f"data: {json.dumps({'type': 'thinking', 'step': i+1, 'message': step})}\n\n"
            time.sleep(0.5)  # Simulate processing time

        # Generate the actual response
        response = github_client.chat_completion(
            model=model,
            messages=[
                {"role": "system", "content": "You are an expert AI assistant with deep analytical capabilities. Provide thorough, well-reasoned responses."},
                {"role": "user", "content": message}
            ],
            temperature=0.3,
            max_tokens=4000
        )

        # Stream the response
        words = response.split()
        for i, word in enumerate(words):
            yield f"data: {json.dumps({'type': 'response', 'word': word, 'position': i})}\n\n"
            time.sleep(0.05)  # Simulate typing effect

        # Send completion
        yield f"data: {json.dumps({'type': 'complete', 'full_response': response})}\n\n"

    except Exception as e:
        yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"


@chat_api.route('/mcp', methods=['POST'])
def mcp_chat():
    """MCP agent mode - uses Model Context Protocol for complex tasks"""
    try:
        initialize_chat_components()

        data = request.get_json()
        message = data.get('message', '')
        model = data.get('model', 'gpt-4o')
        tools = data.get('tools', [])

        # Simulate MCP agent interaction
        steps = []

        # Step 1: Analyze request
        steps.append({
            'step': 1,
            'action': 'analyze_request',
            'description': 'Analyzing user request and identifying required tools',
            'status': 'completed'
        })

        # Step 2: Plan execution
        steps.append({
            'step': 2,
            'action': 'plan_execution',
            'description': 'Creating execution plan with available MCP tools',
            'status': 'completed'
        })

        # Step 3: Execute with tools
        steps.append({
            'step': 3,
            'action': 'execute_tools',
            'description': 'Executing planned actions using MCP protocol',
            'status': 'in_progress'
        })

        # Generate response using the standard client for now
        response = github_client.chat_completion(
            model=model,
            messages=[
                {"role": "system", "content": "You are an MCP-enabled AI assistant with access to various tools and protocols. Provide detailed, actionable responses."},
                {"role": "user", "content": message}
            ],
            temperature=0.5,
            max_tokens=3000
        )

        # Mark execution as completed
        steps[2]['status'] = 'completed'

        # Add final result step
        steps.append({
            'step': 4,
            'action': 'generate_response',
            'description': 'Synthesizing results and generating final response',
            'status': 'completed'
        })

        return jsonify({
            'success': True,
            'response': response,
            'mcp_steps': steps,
            'tools_used': tools,
            'model': model
        })

    except Exception as e:
        logger.error(f"MCP chat error: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@chat_api.route('/reasoning', methods=['POST'])
def reasoning_chat():
    """Reasoning mode - uses structured reasoning agent"""
    try:
        initialize_chat_components()

        data = request.get_json()
        message = data.get('message', '')
        model = data.get('model', 'gpt-4o')
        reasoning_depth = data.get('reasoning_depth', 3)

        # Use the reasoning agent
        result = reasoning_agent.reason(
            query=message,
            model=model,
            depth=reasoning_depth
        )

        return jsonify({
            'success': True,
            'response': result.get('conclusion', ''),
            'reasoning_steps': result.get('steps', []),
            'confidence': result.get('confidence', 0.8),
            'reasoning_depth': reasoning_depth,
            'model': model
        })

    except Exception as e:
        logger.error(f"Reasoning chat error: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@chat_api.route('/models', methods=['GET'])
def get_available_models():
    """Get list of available models"""
    try:
        initialize_chat_components()

        # Standard GitHub Models
        models = [
            {
                'id': 'gpt-4o',
                'name': 'GPT-4o',
                'description': 'Most capable GPT-4 model with enhanced reasoning',
                'max_tokens': 4096
            },
            {
                'id': 'gpt-4o-mini',
                'name': 'GPT-4o Mini',
                'description': 'Faster, cost-effective version of GPT-4o',
                'max_tokens': 4096
            },
            {
                'id': 'o1-preview',
                'name': 'o1 Preview',
                'description': 'Advanced reasoning model for complex problems',
                'max_tokens': 32768
            },
            {
                'id': 'o1-mini',
                'name': 'o1 Mini',
                'description': 'Smaller reasoning model for coding and math',
                'max_tokens': 65536
            }
        ]

        return jsonify({
            'success': True,
            'models': models
        })

    except Exception as e:
        logger.error(f"Get models error: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


@chat_api.route('/export', methods=['POST'])
def export_conversation():
    """Export conversation in various formats"""
    try:
        data = request.get_json()
        conversation = data.get('conversation', [])
        format_type = data.get('format', 'json')

        if format_type == 'json':
            return jsonify({
                'success': True,
                'data': conversation,
                'format': 'json'
            })
        elif format_type == 'markdown':
            markdown = convert_to_markdown(conversation)
            return jsonify({
                'success': True,
                'data': markdown,
                'format': 'markdown'
            })
        elif format_type == 'txt':
            text = convert_to_text(conversation)
            return jsonify({
                'success': True,
                'data': text,
                'format': 'text'
            })
        else:
            return jsonify({
                'success': False,
                'error': 'Unsupported format'
            }), 400

    except Exception as e:
        logger.error(f"Export error: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500


def convert_to_markdown(conversation):
    """Convert conversation to markdown format"""
    markdown = "# Chat Conversation\n\n"

    for message in conversation:
        role = message.get('role', 'unknown')
        content = message.get('content', '')
        timestamp = message.get('timestamp', '')

        if role == 'user':
            markdown += f"## 👤 User\n*{timestamp}*\n\n{content}\n\n"
        elif role == 'assistant':
            markdown += f"## 🤖 Assistant\n*{timestamp}*\n\n{content}\n\n"
        elif role == 'system':
            markdown += f"## ⚙️ System\n*{timestamp}*\n\n{content}\n\n"

    return markdown


def convert_to_text(conversation):
    """Convert conversation to plain text format"""
    text = "Chat Conversation\n" + "="*50 + "\n\n"

    for message in conversation:
        role = message.get('role', 'unknown')
        content = message.get('content', '')
        timestamp = message.get('timestamp', '')

        text += f"{role.upper()} ({timestamp}):\n{content}\n\n" + \
            "-"*30 + "\n\n"

    return text
