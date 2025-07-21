"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deactivate = exports.activate = void 0;
const vscode = __importStar(require("vscode"));
const mcpClient_1 = require("./mcpClient");
const copilotInterceptor_1 = require("./copilotInterceptor");
const chatProvider_1 = require("./chatProvider");
const logsProvider_1 = require("./logsProvider");
const statsProvider_1 = require("./statsProvider");
let mcpClient;
let copilotInterceptor;
function activate(context) {
    console.log('🚀 GitHub Models MCP Extension activated');
    // Ініціалізація MCP Client
    const serverUrl = vscode.workspace.getConfiguration('mcp').get('server.url') || 'http://localhost:8000';
    mcpClient = new mcpClient_1.MCPClient(serverUrl);
    // Ініціалізація Copilot Interceptor
    copilotInterceptor = new copilotInterceptor_1.CopilotInterceptor(mcpClient, context);
    // Реєстрація провайдерів
    const chatProvider = new chatProvider_1.MCPChatProvider(context.extensionUri, mcpClient);
    const logsProvider = new logsProvider_1.MCPLogsProvider(mcpClient);
    const statsProvider = new statsProvider_1.MCPStatsProvider(mcpClient);
    // Реєстрація views
    context.subscriptions.push(vscode.window.registerWebviewViewProvider('mcp-chat', chatProvider), vscode.window.registerTreeDataProvider('mcp-logs', logsProvider), vscode.window.registerTreeDataProvider('mcp-stats', statsProvider));
    // Реєстрація команд
    context.subscriptions.push(vscode.commands.registerCommand('mcp.openControlPanel', () => {
        createControlPanel(context);
    }), vscode.commands.registerCommand('mcp.interceptCopilot', async () => {
        const enabled = vscode.workspace.getConfiguration('mcp').get('intercept.enabled');
        await vscode.workspace.getConfiguration('mcp').update('intercept.enabled', !enabled, true);
        if (!enabled) {
            copilotInterceptor.enable();
            vscode.window.showInformationMessage('🎮 Copilot interception enabled');
        }
        else {
            copilotInterceptor.disable();
            vscode.window.showInformationMessage('⏸️ Copilot interception disabled');
        }
    }), vscode.commands.registerCommand('mcp.enhancedChat', async () => {
        const input = await vscode.window.showInputBox({
            prompt: 'Enter your message for enhanced chat',
            placeHolder: 'Ask anything...'
        });
        if (input) {
            const response = await mcpClient.enhancedChat(input, getWorkspaceContext());
            showChatResponse(response);
        }
    }), vscode.commands.registerCommand('mcp.clearLogs', () => {
        mcpClient.clearLogs();
        logsProvider.refresh();
        vscode.window.showInformationMessage('🧹 Logs cleared');
    }));
    // Автозапуск перехоплення якщо enabled
    if (vscode.workspace.getConfiguration('mcp').get('intercept.enabled')) {
        copilotInterceptor.enable();
    }
    // Статус bar
    const statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.text = "$(robot) MCP: Ready";
    statusBarItem.tooltip = "GitHub Models MCP Controller";
    statusBarItem.command = 'mcp.openControlPanel';
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);
    // Оновлення статусу
    setInterval(async () => {
        const stats = await mcpClient.getStats();
        statusBarItem.text = `$(robot) MCP: ${stats.requests} req`;
    }, 5000);
}
exports.activate = activate;
function createControlPanel(context) {
    const panel = vscode.window.createWebviewPanel('mcpControlPanel', 'MCP Control Panel', vscode.ViewColumn.One, {
        enableScripts: true,
        retainContextWhenHidden: true
    });
    panel.webview.html = getControlPanelHTML();
    panel.webview.onDidReceiveMessage(async (message) => {
        switch (message.command) {
            case 'getStats':
                const stats = await mcpClient.getStats();
                panel.webview.postMessage({ command: 'updateStats', stats });
                break;
            case 'toggleIntercept':
                const config = vscode.workspace.getConfiguration('mcp');
                const enabled = !config.get('intercept.enabled');
                await config.update('intercept.enabled', enabled, true);
                if (enabled) {
                    copilotInterceptor.enable();
                }
                else {
                    copilotInterceptor.disable();
                }
                break;
            case 'sendChat':
                const response = await mcpClient.enhancedChat(message.text, getWorkspaceContext());
                panel.webview.postMessage({ command: 'chatResponse', response });
                break;
        }
    });
}
function getWorkspaceContext() {
    const activeEditor = vscode.window.activeTextEditor;
    return {
        workspace: vscode.workspace.name,
        activeFile: activeEditor?.document.fileName,
        selection: activeEditor?.document.getText(activeEditor.selection),
        language: activeEditor?.document.languageId,
        workspaceFolders: vscode.workspace.workspaceFolders?.map(f => f.uri.fsPath)
    };
}
function showChatResponse(response) {
    const panel = vscode.window.createWebviewPanel('mcpChatResponse', 'MCP Chat Response', vscode.ViewColumn.Beside, { enableScripts: true });
    panel.webview.html = `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { 
                    font-family: var(--vscode-font-family);
                    background: var(--vscode-editor-background);
                    color: var(--vscode-editor-foreground);
                    padding: 20px;
                }
                .response {
                    background: var(--vscode-textBlockQuote-background);
                    padding: 15px;
                    border-radius: 5px;
                    margin: 10px 0;
                }
                .metadata {
                    font-size: 0.8em;
                    color: var(--vscode-descriptionForeground);
                    margin-top: 10px;
                }
            </style>
        </head>
        <body>
            <h2>🤖 Enhanced Response</h2>
            <div class="response">${response.content}</div>
            <div class="metadata">
                Model: ${response.model} | 
                Tokens: ${response.tokens} | 
                Time: ${response.processingTime}ms
            </div>
        </body>
        </html>
    `;
}
function getControlPanelHTML() {
    return `<!DOCTYPE html>
    <html>
    <head>
        <style>
            body {
                font-family: var(--vscode-font-family);
                background: var(--vscode-editor-background);
                color: var(--vscode-editor-foreground);
                padding: 20px;
                margin: 0;
            }
            .header {
                text-align: center;
                margin-bottom: 30px;
            }
            .stats-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
                gap: 15px;
                margin-bottom: 30px;
            }
            .stat-card {
                background: var(--vscode-input-background);
                border: 1px solid var(--vscode-input-border);
                border-radius: 8px;
                padding: 15px;
                text-align: center;
            }
            .stat-number {
                font-size: 2em;
                font-weight: bold;
                margin-bottom: 5px;
            }
            .controls {
                margin: 20px 0;
            }
            .control-item {
                display: flex;
                align-items: center;
                margin: 10px 0;
                padding: 10px;
                background: var(--vscode-input-background);
                border-radius: 5px;
            }
            .control-item label {
                margin-left: 10px;
                flex: 1;
            }
            .chat-section {
                margin-top: 30px;
                border-top: 1px solid var(--vscode-input-border);
                padding-top: 20px;
            }
            .chat-input {
                width: 100%;
                padding: 10px;
                background: var(--vscode-input-background);
                border: 1px solid var(--vscode-input-border);
                border-radius: 5px;
                color: var(--vscode-input-foreground);
                margin-bottom: 10px;
            }
            .chat-button {
                background: var(--vscode-button-background);
                color: var(--vscode-button-foreground);
                border: none;
                padding: 10px 20px;
                border-radius: 5px;
                cursor: pointer;
            }
            .chat-button:hover {
                background: var(--vscode-button-hoverBackground);
            }
            .log-section {
                margin-top: 20px;
                max-height: 300px;
                overflow-y: auto;
                background: var(--vscode-textBlockQuote-background);
                border-radius: 5px;
                padding: 10px;
            }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>🎮 MCP Control Panel</h1>
            <p>Full control over GitHub Copilot through MCP Server</p>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-number" id="requests">0</div>
                <div>Requests Today</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" id="intercepted">0</div>
                <div>Intercepted</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" id="enhanced">0</div>
                <div>Enhanced</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" id="blocked">0</div>
                <div>Blocked</div>
            </div>
        </div>

        <div class="controls">
            <h3>🔧 Controls</h3>
            
            <div class="control-item">
                <input type="checkbox" id="intercept-toggle" checked>
                <label for="intercept-toggle">Intercept All Copilot Requests</label>
            </div>
            
            <div class="control-item">
                <input type="checkbox" id="enhance-toggle" checked>
                <label for="enhance-toggle">Enhance Responses with GitHub Models</label>
            </div>
            
            <div class="control-item">
                <input type="checkbox" id="logging-toggle" checked>
                <label for="logging-toggle">Enable Request Logging</label>
            </div>
        </div>

        <div class="chat-section">
            <h3>💬 Enhanced Chat</h3>
            <input type="text" id="chat-input" class="chat-input" placeholder="Ask anything...">
            <button class="chat-button" onclick="sendChat()">Send</button>
            <div id="chat-response"></div>
        </div>

        <div class="log-section">
            <h3>📋 Recent Activity</h3>
            <div id="activity-log"></div>
        </div>

        <script>
            const vscode = acquireVsCodeApi();
            
            // Оновлення статистики
            function updateStats() {
                vscode.postMessage({ command: 'getStats' });
            }
            
            // Відправка чату
            function sendChat() {
                const input = document.getElementById('chat-input');
                if (input.value.trim()) {
                    vscode.postMessage({ 
                        command: 'sendChat', 
                        text: input.value 
                    });
                    input.value = '';
                }
            }
            
            // Обробка повідомлень
            window.addEventListener('message', event => {
                const message = event.data;
                
                switch (message.command) {
                    case 'updateStats':
                        document.getElementById('requests').textContent = message.stats.requests || 0;
                        document.getElementById('intercepted').textContent = message.stats.intercepted || 0;
                        document.getElementById('enhanced').textContent = message.stats.enhanced || 0;
                        document.getElementById('blocked').textContent = message.stats.blocked || 0;
                        break;
                    
                    case 'chatResponse':
                        const responseDiv = document.getElementById('chat-response');
                        responseDiv.innerHTML = \`
                            <div style="margin-top: 10px; padding: 10px; background: var(--vscode-textBlockQuote-background); border-radius: 5px;">
                                <strong>Response:</strong><br>
                                \${message.response.content}
                            </div>
                        \`;
                        break;
                }
            });
            
            // Toggle controls
            document.getElementById('intercept-toggle').addEventListener('change', function() {
                vscode.postMessage({ command: 'toggleIntercept' });
            });
            
            // Оновлення кожні 2 секунди
            setInterval(updateStats, 2000);
            updateStats(); // Initial load
            
            // Enter key для чату
            document.getElementById('chat-input').addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    sendChat();
                }
            });
        </script>
    </body>
    </html>`;
}
function deactivate() {
    if (copilotInterceptor) {
        copilotInterceptor.disable();
    }
}
exports.deactivate = deactivate;
//# sourceMappingURL=extension.js.map