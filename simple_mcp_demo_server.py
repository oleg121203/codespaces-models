#!/usr/bin/env python3
"""
Simple MCP Server Launcher
Простий запуск MCP сервера для тестування VS Code extension
"""

import sys
import os
from pathlib import Path

# Add MCP server to path
sys.path.insert(0, str(Path(__file__).parent / "github-models-mcp-server"))

try:
    from flask import Flask, jsonify, request
    from flask_socketio import SocketIO
    from flask_cors import CORS
    import json
    import time
    from datetime import datetime
    
    app = Flask(__name__)
    app.config['SECRET_KEY'] = 'mcp-demo-secret'
    CORS(app)
    
    socketio = SocketIO(app, cors_allowed_origins="*")
    
    # Simple stats storage
    stats = {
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
    
    logs = []
    
    def log_request(req_type, data):
        """Log request"""
        log_entry = {
            'timestamp': datetime.now().isoformat(),
            'type': req_type,
            'data': data
        }
        logs.insert(0, log_entry)
        if len(logs) > 100:
            logs[:] = logs[:100]
    
    @app.route('/api/v1/health')
    def health():
        return jsonify({
            'status': 'ok',
            'server': 'MCP VS Code Controller Demo',
            'timestamp': datetime.now().isoformat(),
            'uptime': time.time() - stats['start_time']
        })
    
    @app.route('/api/v1/ping')
    def ping():
        return jsonify({'status': 'ok'})
    
    @app.route('/api/v1/info')
    def info():
        return jsonify({
            'name': 'GitHub Models MCP Server Demo',
            'version': '1.0.0',
            'capabilities': [
                'copilot_interception',
                'github_models_integration',
                'context_enhancement',
                'streaming_completions'
            ],
            'models': ['gpt-4o', 'claude-3.5-sonnet'],
            'uptime': time.time() - stats['start_time']
        })
    
    @app.route('/api/v1/stats')
    def get_stats():
        stats['uptime'] = (time.time() - stats['start_time']) * 1000
        return jsonify(stats)
    
    @app.route('/api/v1/models')
    def get_models():
        return jsonify({
            'models': ['gpt-4o', 'gpt-4o-mini', 'claude-3.5-sonnet']
        })
    
    @app.route('/api/v1/chat/enhanced', methods=['POST'])
    def enhanced_chat():
        try:
            data = request.json
            message = data.get('message', '')
            context = data.get('context', {})
            
            stats['requests'] += 1
            stats['chatRequests'] += 1
            stats['enhanced'] += 1
            
            log_request('chat', {'message': message[:100], 'context_keys': list(context.keys())})
            
            # Simulate AI response
            response_content = f"""Hello! This is a simulated response from the MCP server.

Your message: "{message}"

Context received:
- Workspace: {context.get('workspace', {}).get('name', 'Unknown')}
- Active file: {context.get('activeEditor', {}).get('fileName', 'None')}
- Language: {context.get('activeEditor', {}).get('language', 'Unknown')}

This demonstrates that the VS Code extension is successfully communicating with the MCP server!

In a real implementation, this would:
1. Send your request to GitHub Models API
2. Enhance it with project context
3. Return an intelligent AI response
4. Monitor and log all interactions

🎉 MCP VS Code Integration is working!"""
            
            return jsonify({
                'content': response_content,
                'model': 'demo-model',
                'tokens': len(response_content),
                'processing_time': 150,
                'enhanced': True,
                'metadata': {
                    'demo': True,
                    'timestamp': datetime.now().isoformat()
                }
            })
            
        except Exception as e:
            return jsonify({'error': str(e)}), 500
    
    @app.route('/api/v1/copilot/intercept', methods=['POST'])
    def intercept_copilot():
        try:
            data = request.json
            original_request = data.get('original_request', {})
            
            stats['intercepted'] += 1
            req_type = original_request.get('type', 'unknown')
            
            if req_type == 'inline_completion':
                stats['inlineCompletions'] += 1
            elif req_type == 'chat_command':
                stats['chatCommands'] += 1
            elif req_type == 'code_action':
                stats['codeActions'] += 1
            else:
                stats['otherIntercepts'] += 1
            
            log_request('copilot_intercept', {'type': req_type, 'enhanced': True})
            
            # Simulate enhanced response based on type
            if req_type == 'inline_completion':
                return jsonify({
                    'completions': [{
                        'text': '# This completion was enhanced by MCP!\\n    return "Hello from MCP enhanced Copilot!"',
                        'range': original_request.get('position', {}),
                        'metadata': {
                            'model': 'mcp-enhanced',
                            'enhanced': True
                        }
                    }]
                })
            elif req_type == 'chat_command':
                return jsonify({
                    'content': 'This is an MCP-enhanced response to your Copilot chat command! The original request was intercepted and improved.',
                    'enhanced': True,
                    'model': 'mcp-enhanced'
                })
            else:
                return jsonify({
                    'processed': True,
                    'enhanced': True,
                    'message': f'MCP successfully intercepted and enhanced {req_type} request'
                })
                
        except Exception as e:
            return jsonify({'error': str(e)}), 500
    
    @app.route('/api/v1/logs')
    def get_logs():
        limit = request.args.get('limit', 50, type=int)
        return jsonify({'logs': logs[:limit]})
    
    @app.route('/api/v1/config', methods=['POST'])
    def update_config():
        return jsonify({'status': 'updated'})
    
    @app.route('/')
    def index():
        return jsonify({
            'message': 'MCP VS Code Extension Demo Server',
            'status': 'running',
            'endpoints': [
                '/api/v1/health',
                '/api/v1/stats', 
                '/api/v1/chat/enhanced',
                '/api/v1/copilot/intercept'
            ]
        })
    
    @socketio.on('connect')
    def handle_connect():
        print('Client connected to MCP server')
        socketio.emit('connected', {
            'status': 'connected',
            'server': 'MCP Demo',
            'timestamp': datetime.now().isoformat()
        })
    
    @socketio.on('stream_request')
    def handle_stream(data):
        request_id = data.get('request_id')
        prompt = data.get('prompt', '')
        
        # Simulate streaming response
        words = f"This is a streaming response to: {prompt}. Each word appears with a delay to simulate real AI streaming.".split()
        
        for i, word in enumerate(words):
            socketio.sleep(0.1)  # Small delay
            socketio.emit('stream_chunk', {
                'request_id': request_id,
                'type': 'stream_chunk',
                'chunk': word + ' '
            })
        
        socketio.emit('stream_complete', {
            'request_id': request_id,
            'type': 'stream_complete'
        })
    
    if __name__ == '__main__':
        print("🚀 Starting MCP VS Code Extension Demo Server...")
        print("📊 Server will be available at: http://localhost:8000")
        print("🎮 Use this with the VS Code Extension for full demo")
        print("⚠️  This is a demo server - it simulates responses")
        
        try:
            socketio.run(app, host='0.0.0.0', port=8000, debug=False)
        except KeyboardInterrupt:
            print("\\n🛑 Server stopped by user")
        except Exception as e:
            print(f"❌ Server error: {e}")

except ImportError as e:
    print(f"❌ Missing dependencies: {e}")
    print("💡 Install with: pip install flask flask-socketio flask-cors")
    sys.exit(1)
