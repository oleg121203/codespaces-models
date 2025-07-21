#!/usr/bin/env python3
"""
GUI Entry point for GitHub Models MCP Server
"""

from github_models_mcp.gui.core.app import create_app

if __name__ == "__main__":
    app, socketio = create_app()
    print('🚀 Starting GitHub Models MCP Server GUI on http://0.0.0.0:8080')
    print('   - Розширений чат з 4 режимами: Standard, Deep Thinking, MCP Agent, Reasoning')
    print('   - MCP панель для глубокого мислення')
    print('   - VS Code стиль інтерфейсу')
    print('   - WebSocket підтримка')

    try:
        socketio.run(app, host='0.0.0.0', port=8080,
                     debug=False, allow_unsafe_werkzeug=True)
    except KeyboardInterrupt:
        print('\n👋 Сервер зупинено')
    except Exception as e:
        print(f'❌ Помилка: {e}')
