"""
VS Code Extension API routes for MCP Server
Provides full Copilot interception and enhancement capabilities
"""

from flask import Blueprint, request, jsonify, current_app
from flask_socketio import emit
import asyncio
import json
import time
from datetime import datetime
import logging
from typing import Dict, Any, List, Optional

# Import existing MCP components
from ..core.github_models_client import GitHubModelsClient
from ..agents.base_agent import Agent

vscode_api = Blueprint('vscode_api', __name__, url_prefix='/api/v1')

class VSCodeMCPController:
    """Controller for VS Code Extension integration"""
    
    def __init__(self, app=None, socketio=None):
        self.app = app
        self.socketio = socketio
        self.github_client = GitHubModelsClient()
        self.stats = {
            'requests': 0,
            'intercepted': 0,
            'enhanced': 0,
            'blocked': 0,
            'uptime': 0,
            'start_time': time.time(),
            'chatRequests': 0,
            'completionRequests': 0,
            'streamRequests': 0,
            'apiCalls': 0,
            'inlineCompletions': 0,
            'chatCommands': 0,
            'codeActions': 0,
            'otherIntercepts': 0,
            'gpt4Enhanced': 0,
            'claudeEnhanced': 0,
            'customEnhanced': 0,
            'contextAdded': 0
        }
        self.request_log = []
        self.intercept_enabled = True
        
        if app:
            self.init_app(app)
    
    def init_app(self, app):
        """Initialize with Flask app"""
        app.register_blueprint(vscode_api)
        
        # WebSocket events
        if self.socketio:
            self.setup_websocket_handlers()
    
    def setup_websocket_handlers(self):
        """Setup WebSocket event handlers"""
        
        @self.socketio.on('connect')
        def handle_connect():
            emit('connected', {
                'status': 'connected',
                'server': 'MCP VS Code Controller',
                'timestamp': datetime.now().isoformat()
            })
        
        @self.socketio.on('stream_request')
        def handle_stream_request(data):
            """Handle streaming completion requests"""
            request_id = data.get('request_id')
            prompt = data.get('prompt')
            model = data.get('model', 'gpt-4o')
            
            self.stats['streamRequests'] += 1
            
            async def stream_completion():
                try:
                    async for chunk in self.github_client.stream_completion(prompt, model):
                        self.socketio.emit('stream_chunk', {
                            'request_id': request_id,
                            'type': 'stream_chunk',
                            'chunk': chunk
                        })
                    
                    self.socketio.emit('stream_complete', {
                        'request_id': request_id,
                        'type': 'stream_complete'
                    })
                    
                except Exception as e:
                    self.socketio.emit('stream_error', {
                        'request_id': request_id,
                        'type': 'stream_error',
                        'error': str(e)
                    })
            
            self.socketio.start_background_task(stream_completion)
    
    def log_request(self, request_type: str, data: Dict[str, Any]):
        """Log request for debugging and analytics"""
        log_entry = {
            'timestamp': datetime.now().isoformat(),
            'type': request_type,
            'data': data
        }
        
        self.request_log.insert(0, log_entry)
        
        # Keep only last 1000 entries
        if len(self.request_log) > 1000:
            self.request_log = self.request_log[:1000]
        
        # Emit to WebSocket clients
        if self.socketio:
            self.socketio.emit('request_log', {
                'type': 'request_log',
                'data': log_entry
            })

# Global controller instance
controller = VSCodeMCPController()

@vscode_api.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'ok',
        'server': 'MCP VS Code Controller',
        'timestamp': datetime.now().isoformat(),
        'uptime': time.time() - controller.stats['start_time']
    })

@vscode_api.route('/ping', methods=['GET'])
def ping():
    """Simple ping endpoint"""
    return jsonify({'status': 'ok'})

@vscode_api.route('/info', methods=['GET'])
def get_server_info():
    """Get server information"""
    return jsonify({
        'name': 'GitHub Models MCP Server',
        'version': '1.0.0',
        'capabilities': [
            'copilot_interception',
            'github_models_integration',
            'context_enhancement',
            'streaming_completions',
            'code_analysis'
        ],
        'models': ['gpt-4o', 'gpt-4o-mini', 'claude-3.5-sonnet'],
        'uptime': time.time() - controller.stats['start_time']
    })

@vscode_api.route('/stats', methods=['GET'])
def get_stats():
    """Get server statistics"""
    controller.stats['uptime'] = (time.time() - controller.stats['start_time']) * 1000
    return jsonify(controller.stats)

@vscode_api.route('/chat/enhanced', methods=['POST'])
async def enhanced_chat():
    """Enhanced chat endpoint"""
    try:
        data = request.json
        message = data.get('message', '')
        context = data.get('context', {})
        model = data.get('model', 'gpt-4o')
        
        controller.stats['requests'] += 1
        controller.stats['chatRequests'] += 1
        
        # Log request
        controller.log_request('chat', {
            'message': message[:100] + '...' if len(message) > 100 else message,
            'context_keys': list(context.keys()) if context else [],
            'model': model
        })
        
        start_time = time.time()
        
        # Build enhanced prompt with context
        enhanced_prompt = build_enhanced_prompt(message, context)
        
        # Call GitHub Models
        response = await controller.github_client.complete({
            'model': model,
            'messages': [
                {'role': 'system', 'content': 'You are an enhanced AI assistant integrated with VS Code through MCP. Provide helpful, context-aware responses.'},
                {'role': 'user', 'content': enhanced_prompt}
            ],
            'temperature': 0.7,
            'max_tokens': 4000
        })
        
        processing_time = (time.time() - start_time) * 1000
        
        controller.stats['enhanced'] += 1
        if model.startswith('gpt-4'):
            controller.stats['gpt4Enhanced'] += 1
        elif 'claude' in model:
            controller.stats['claudeEnhanced'] += 1
        
        return jsonify({
            'content': response.get('choices', [{}])[0].get('message', {}).get('content', ''),
            'model': model,
            'tokens': response.get('usage', {}).get('total_tokens', 0),
            'processing_time': processing_time,
            'enhanced': True,
            'metadata': {
                'context_used': bool(context),
                'timestamp': datetime.now().isoformat()
            }
        })
        
    except Exception as e:
        logging.error(f"Enhanced chat error: {e}")
        return jsonify({'error': str(e)}), 500

@vscode_api.route('/copilot/intercept', methods=['POST'])
async def intercept_copilot():
    """Intercept and enhance Copilot requests"""
    try:
        data = request.json
        original_request = data.get('original_request', {})
        enhance = data.get('enhance', True)
        context = data.get('context', {})
        
        controller.stats['intercepted'] += 1
        
        # Log interception
        controller.log_request('copilot_intercept', {
            'type': original_request.get('type', 'unknown'),
            'enhance': enhance,
            'context_provided': bool(context)
        })
        
        # Emit to WebSocket
        if controller.socketio:
            controller.socketio.emit('copilot_intercepted', {
                'type': 'copilot_intercepted',
                'data': {
                    'request_type': original_request.get('type'),
                    'timestamp': datetime.now().isoformat()
                }
            })
        
        # Security filters
        if security_filter(original_request):
            controller.stats['blocked'] += 1
            return jsonify({
                'blocked': True,
                'reason': 'Request blocked by security filter'
            }), 403
        
        # Process based on request type
        request_type = original_request.get('type', 'unknown')
        
        if request_type == 'inline_completion':
            return await handle_inline_completion(original_request, enhance)
        elif request_type == 'chat_command':
            return await handle_chat_command(original_request, enhance)
        elif request_type == 'code_action':
            return await handle_code_action(original_request, enhance)
        else:
            return await handle_generic_request(original_request, enhance)
            
    except Exception as e:
        logging.error(f"Copilot intercept error: {e}")
        return jsonify({'error': str(e)}), 500

async def handle_inline_completion(request_data: Dict[str, Any], enhance: bool) -> Dict[str, Any]:
    """Handle inline completion requests"""
    controller.stats['inlineCompletions'] += 1
    
    document = request_data.get('document', {})
    position = request_data.get('position', {})
    context = request_data.get('context', {})
    
    # Build completion prompt
    prompt = f"""
    Complete the following code:
    
    Language: {document.get('languageId', 'unknown')}
    File: {document.get('uri', '').split('/')[-1] if document.get('uri') else 'untitled'}
    
    Context:
    {context.get('surrounding', {}).get('prefix', '')}<CURSOR>{context.get('surrounding', {}).get('suffix', '')}
    
    Provide a natural, contextually appropriate completion.
    """
    
    if enhance:
        response = await controller.github_client.complete({
            'model': 'gpt-4o',
            'messages': [
                {'role': 'system', 'content': 'You are a code completion assistant. Provide only the completion text, no explanations.'},
                {'role': 'user', 'content': prompt}
            ],
            'temperature': 0.3,
            'max_tokens': 200
        })
        
        completion_text = response.get('choices', [{}])[0].get('message', {}).get('content', '')
        
        return {
            'completions': [{
                'text': completion_text,
                'range': {
                    'start': position,
                    'end': position
                },
                'metadata': {
                    'model': 'gpt-4o',
                    'enhanced': True
                }
            }]
        }
    
    return {'completions': []}

async def handle_chat_command(request_data: Dict[str, Any], enhance: bool) -> Dict[str, Any]:
    """Handle chat command requests"""
    controller.stats['chatCommands'] += 1
    
    command = request_data.get('command', '')
    args = request_data.get('args', [])
    context = request_data.get('context', {})
    
    # Enhanced chat command processing
    if enhance:
        prompt = f"""
        Process this VS Code command: {command}
        Arguments: {args}
        Workspace context: {context.get('workspace', {}).get('name', 'unknown')}
        Active file: {context.get('activeFile', 'none')}
        
        Provide a helpful response based on the command and context.
        """
        
        response = await controller.github_client.complete({
            'model': 'gpt-4o',
            'messages': [
                {'role': 'system', 'content': 'You are a VS Code assistant. Help users with their code and workspace.'},
                {'role': 'user', 'content': prompt}
            ],
            'temperature': 0.7,
            'max_tokens': 1000
        })
        
        return {
            'content': response.get('choices', [{}])[0].get('message', {}).get('content', ''),
            'enhanced': True,
            'model': 'gpt-4o'
        }
    
    return {'content': 'Command processed', 'enhanced': False}

async def handle_code_action(request_data: Dict[str, Any], enhance: bool) -> Dict[str, Any]:
    """Handle code action requests"""
    controller.stats['codeActions'] += 1
    
    document = request_data.get('document', {})
    range_data = request_data.get('range', {})
    context = request_data.get('context', {})
    
    if enhance:
        # Analyze code and suggest actions
        prompt = f"""
        Analyze this code and suggest improvements:
        
        Code: {document.get('text', '')}
        
        Diagnostics: {[d.get('message') for d in context.get('diagnostics', [])]}
        
        Suggest code actions like fixes, refactoring, or optimizations.
        """
        
        response = await controller.github_client.complete({
            'model': 'gpt-4o',
            'messages': [
                {'role': 'system', 'content': 'You are a code analysis assistant. Suggest specific code actions.'},
                {'role': 'user', 'content': prompt}
            ],
            'temperature': 0.3,
            'max_tokens': 500
        })
        
        suggestions = response.get('choices', [{}])[0].get('message', {}).get('content', '')
        
        return {
            'actions': [{
                'title': 'AI-Enhanced Fix',
                'kind': 'quickfix',
                'isPreferred': True,
                'command': {
                    'title': 'Apply AI Suggestion',
                    'command': 'mcp.applyAISuggestion',
                    'arguments': [suggestions]
                }
            }]
        }
    
    return {'actions': []}

async def handle_generic_request(request_data: Dict[str, Any], enhance: bool) -> Dict[str, Any]:
    """Handle generic requests"""
    controller.stats['otherIntercepts'] += 1
    
    return {
        'processed': True,
        'enhanced': enhance,
        'timestamp': datetime.now().isoformat()
    }

def build_enhanced_prompt(message: str, context: Dict[str, Any]) -> str:
    """Build enhanced prompt with context"""
    prompt_parts = [message]
    
    if context:
        controller.stats['contextAdded'] += 1
        
        # Add workspace context
        if workspace := context.get('workspace'):
            prompt_parts.append(f"\nWorkspace: {workspace.get('name', 'unknown')}")
        
        # Add active editor context
        if editor := context.get('activeEditor'):
            prompt_parts.append(f"\nActive file: {editor.get('fileName', 'unknown')}")
            prompt_parts.append(f"Language: {editor.get('language', 'unknown')}")
            
            if selection := editor.get('selection'):
                prompt_parts.append(f"Selected code:\n```\n{selection}\n```")
        
        # Add open files context
        if files := context.get('openFiles'):
            file_names = [f.get('fileName', '').split('/')[-1] for f in files[:5]]
            prompt_parts.append(f"\nOpen files: {', '.join(file_names)}")
    
    return '\n'.join(prompt_parts)

def security_filter(request_data: Dict[str, Any]) -> bool:
    """Security filter for requests"""
    # Check for sensitive data patterns
    sensitive_patterns = ['password', 'secret', 'token', 'key', 'api_key']
    
    request_str = json.dumps(request_data).lower()
    
    for pattern in sensitive_patterns:
        if pattern in request_str:
            logging.warning(f"Blocked request containing sensitive pattern: {pattern}")
            return True
    
    return False

@vscode_api.route('/models', methods=['GET'])
def get_available_models():
    """Get available models"""
    return jsonify({
        'models': [
            'gpt-4o',
            'gpt-4o-mini', 
            'claude-3.5-sonnet',
            'claude-3.5-haiku'
        ]
    })

@vscode_api.route('/config', methods=['POST'])
def update_config():
    """Update MCP configuration"""
    try:
        config = request.json
        
        if 'intercept_enabled' in config:
            controller.intercept_enabled = config['intercept_enabled']
        
        return jsonify({'status': 'updated'})
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@vscode_api.route('/logs', methods=['GET'])
def get_logs():
    """Get request logs"""
    limit = request.args.get('limit', 50, type=int)
    return jsonify({
        'logs': controller.request_log[:limit]
    })

@vscode_api.route('/logs', methods=['DELETE'])
def clear_logs():
    """Clear request logs"""
    controller.request_log.clear()
    return jsonify({'status': 'cleared'})

# Initialize controller when module is imported
def init_vscode_controller(app, socketio=None):
    """Initialize VS Code controller with app and socketio"""
    global controller
    controller = VSCodeMCPController(app, socketio)
    return controller
