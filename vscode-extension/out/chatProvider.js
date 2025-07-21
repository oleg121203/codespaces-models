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
exports.MCPChatProvider = void 0;
const vscode = __importStar(require("vscode"));
class MCPChatProvider {
    constructor(_extensionUri, mcpClient) {
        this._extensionUri = _extensionUri;
        this.mcpClient = mcpClient;
    }
    resolveWebviewView(webviewView, context, _token) {
        this._view = webviewView;
        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };
        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);
        webviewView.webview.onDidReceiveMessage(async (data) => {
            switch (data.type) {
                case 'sendMessage':
                    await this.handleChatMessage(data.message);
                    break;
                case 'clearChat':
                    this.clearChat();
                    break;
                case 'streamMessage':
                    await this.handleStreamMessage(data.message);
                    break;
            }
        });
    }
    async handleChatMessage(message) {
        if (!this._view)
            return;
        try {
            // Показати індикатор завантаження
            this._view.webview.postMessage({
                type: 'messageStart',
                id: Date.now()
            });
            // Отримати контекст поточного workspace
            const context = this.getWorkspaceContext();
            // Відправити запит через MCP
            const response = await this.mcpClient.enhancedChat(message, context);
            // Відправити відповідь до webview
            this._view.webview.postMessage({
                type: 'messageResponse',
                response: {
                    content: response.content,
                    model: response.model,
                    tokens: response.tokens,
                    processingTime: response.processingTime,
                    timestamp: new Date().toISOString()
                }
            });
        }
        catch (error) {
            this._view.webview.postMessage({
                type: 'messageError',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }
    async handleStreamMessage(message) {
        if (!this._view)
            return;
        try {
            const messageId = Date.now();
            // Початок streaming
            this._view.webview.postMessage({
                type: 'streamStart',
                id: messageId
            });
            // Stream completion
            await this.mcpClient.streamCompletion(message, (chunk) => {
                this._view?.webview.postMessage({
                    type: 'streamChunk',
                    id: messageId,
                    chunk: chunk
                });
            });
            // Кінець streaming
            this._view.webview.postMessage({
                type: 'streamEnd',
                id: messageId
            });
        }
        catch (error) {
            this._view?.webview.postMessage({
                type: 'streamError',
                error: error instanceof Error ? error.message : 'Streaming failed'
            });
        }
    }
    clearChat() {
        if (!this._view)
            return;
        this._view.webview.postMessage({
            type: 'clearChat'
        });
    }
    getWorkspaceContext() {
        const activeEditor = vscode.window.activeTextEditor;
        return {
            workspace: {
                name: vscode.workspace.name,
                folders: vscode.workspace.workspaceFolders?.map((f) => f.uri.fsPath) || []
            },
            activeEditor: activeEditor ? {
                fileName: activeEditor.document.fileName,
                language: activeEditor.document.languageId,
                selection: activeEditor.document.getText(activeEditor.selection),
                lineNumber: activeEditor.selection.active.line + 1,
                fullText: activeEditor.document.getText()
            } : null,
            openFiles: vscode.workspace.textDocuments.map(doc => ({
                fileName: doc.fileName,
                language: doc.languageId,
                isDirty: doc.isDirty
            }))
        };
    }
    _getHtmlForWebview(webview) {
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>MCP Enhanced Chat</title>
            <style>
                body {
                    font-family: var(--vscode-font-family);
                    font-size: var(--vscode-font-size);
                    background: var(--vscode-sideBar-background);
                    color: var(--vscode-foreground);
                    margin: 0;
                    padding: 10px;
                    height: 100vh;
                    display: flex;
                    flex-direction: column;
                }

                .chat-container {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    height: 100%;
                }

                .messages {
                    flex: 1;
                    overflow-y: auto;
                    padding: 10px 0;
                    margin-bottom: 10px;
                }

                .message {
                    margin: 10px 0;
                    padding: 10px;
                    border-radius: 8px;
                    word-wrap: break-word;
                }

                .message.user {
                    background: var(--vscode-inputValidation-infoBackground);
                    border-left: 3px solid var(--vscode-textLink-foreground);
                }

                .message.assistant {
                    background: var(--vscode-textBlockQuote-background);
                    border-left: 3px solid var(--vscode-textLink-activeForeground);
                }

                .message.error {
                    background: var(--vscode-inputValidation-errorBackground);
                    border-left: 3px solid var(--vscode-errorForeground);
                }

                .message-metadata {
                    font-size: 0.8em;
                    color: var(--vscode-descriptionForeground);
                    margin-top: 5px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .input-container {
                    display: flex;
                    gap: 5px;
                    border-top: 1px solid var(--vscode-sideBarSectionHeader-border);
                    padding-top: 10px;
                }

                .message-input {
                    flex: 1;
                    padding: 8px;
                    background: var(--vscode-input-background);
                    border: 1px solid var(--vscode-input-border);
                    border-radius: 4px;
                    color: var(--vscode-input-foreground);
                    font-family: inherit;
                    resize: vertical;
                    min-height: 40px;
                    max-height: 120px;
                }

                .send-button, .stream-button, .clear-button {
                    padding: 8px 12px;
                    background: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 0.9em;
                    white-space: nowrap;
                }

                .send-button:hover, .stream-button:hover, .clear-button:hover {
                    background: var(--vscode-button-hoverBackground);
                }

                .clear-button {
                    background: var(--vscode-statusBarItem-warningBackground);
                }

                .loading {
                    display: flex;
                    align-items: center;
                    gap: 5px;
                    color: var(--vscode-descriptionForeground);
                    font-style: italic;
                }

                .loading::after {
                    content: '...';
                    animation: dots 1.5s steps(5, end) infinite;
                }

                @keyframes dots {
                    0%, 20% { content: '.'; }
                    40% { content: '..'; }
                    60% { content: '...'; }
                    90%, 100% { content: ''; }
                }

                .header {
                    padding: 10px 0;
                    border-bottom: 1px solid var(--vscode-sideBarSectionHeader-border);
                    margin-bottom: 10px;
                }

                .header h3 {
                    margin: 0;
                    color: var(--vscode-sideBarTitle-foreground);
                }

                .context-info {
                    font-size: 0.8em;
                    color: var(--vscode-descriptionForeground);
                    padding: 5px 8px;
                    background: var(--vscode-badge-background);
                    border-radius: 3px;
                    margin: 5px 0;
                    display: inline-block;
                }

                .streaming-message {
                    border-left: 3px solid var(--vscode-progressBar-background);
                    animation: pulse 1s ease-in-out infinite alternate;
                }

                @keyframes pulse {
                    from { opacity: 0.8; }
                    to { opacity: 1; }
                }

                code {
                    background: var(--vscode-textCodeBlock-background);
                    padding: 2px 4px;
                    border-radius: 3px;
                    font-family: var(--vscode-editor-font-family);
                }

                pre {
                    background: var(--vscode-textCodeBlock-background);
                    padding: 10px;
                    border-radius: 5px;
                    overflow-x: auto;
                    font-family: var(--vscode-editor-font-family);
                }
            </style>
        </head>
        <body>
            <div class="chat-container">
                <div class="header">
                    <h3>🤖 MCP Enhanced Chat</h3>
                    <div class="context-info" id="context-info">Ready</div>
                </div>

                <div class="messages" id="messages">
                    <div class="message assistant">
                        <div>Welcome! I'm your enhanced AI assistant powered by GitHub Models through MCP.</div>
                        <div class="message-metadata">
                            <span>Model: GitHub Models</span>
                            <span>Status: Connected</span>
                        </div>
                    </div>
                </div>

                <div class="input-container">
                    <textarea 
                        id="messageInput" 
                        class="message-input" 
                        placeholder="Ask anything... (Shift+Enter for new line)"
                        rows="2"
                    ></textarea>
                    <button id="sendButton" class="send-button">Send</button>
                    <button id="streamButton" class="stream-button">Stream</button>
                    <button id="clearButton" class="clear-button">Clear</button>
                </div>
            </div>

            <script>
                const vscode = acquireVsCodeApi();
                let messageCounter = 0;

                // DOM elements
                const messagesContainer = document.getElementById('messages');
                const messageInput = document.getElementById('messageInput');
                const sendButton = document.getElementById('sendButton');
                const streamButton = document.getElementById('streamButton');
                const clearButton = document.getElementById('clearButton');
                const contextInfo = document.getElementById('context-info');

                // Event listeners
                sendButton.addEventListener('click', sendMessage);
                streamButton.addEventListener('click', sendStreamMessage);
                clearButton.addEventListener('click', clearChat);

                messageInput.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage();
                    }
                });

                // Functions
                function sendMessage() {
                    const message = messageInput.value.trim();
                    if (!message) return;

                    addMessage('user', message);
                    messageInput.value = '';
                    
                    vscode.postMessage({
                        type: 'sendMessage',
                        message: message
                    });

                    showLoading();
                }

                function sendStreamMessage() {
                    const message = messageInput.value.trim();
                    if (!message) return;

                    addMessage('user', message);
                    messageInput.value = '';
                    
                    vscode.postMessage({
                        type: 'streamMessage',
                        message: message
                    });

                    showLoading();
                }

                function clearChat() {
                    vscode.postMessage({ type: 'clearChat' });
                    messagesContainer.innerHTML = '';
                    addMessage('assistant', 'Chat cleared. How can I help you?');
                }

                function addMessage(type, content, metadata = null) {
                    const messageDiv = document.createElement('div');
                    messageDiv.className = \`message \${type}\`;
                    messageDiv.innerHTML = \`
                        <div>\${content}</div>
                        \${metadata ? \`<div class="message-metadata">
                            <span>Model: \${metadata.model || 'Unknown'}</span>
                            <span>Tokens: \${metadata.tokens || 0} | Time: \${metadata.processingTime || 0}ms</span>
                        </div>\` : ''}
                    \`;
                    
                    messagesContainer.appendChild(messageDiv);
                    messagesContainer.scrollTop = messagesContainer.scrollHeight;
                    return messageDiv;
                }

                function showLoading() {
                    const loadingDiv = document.createElement('div');
                    loadingDiv.className = 'message assistant loading';
                    loadingDiv.id = 'loading-message';
                    loadingDiv.textContent = 'Thinking';
                    
                    messagesContainer.appendChild(loadingDiv);
                    messagesContainer.scrollTop = messagesContainer.scrollHeight;
                }

                function hideLoading() {
                    const loadingMsg = document.getElementById('loading-message');
                    if (loadingMsg) {
                        loadingMsg.remove();
                    }
                }

                function updateContextInfo(info) {
                    contextInfo.textContent = info;
                }

                // Handle messages from extension
                window.addEventListener('message', event => {
                    const message = event.data;

                    switch (message.type) {
                        case 'messageResponse':
                            hideLoading();
                            addMessage('assistant', message.response.content, message.response);
                            updateContextInfo(\`Last response: \${message.response.model}\`);
                            break;

                        case 'messageError':
                            hideLoading();
                            addMessage('error', \`Error: \${message.error}\`);
                            updateContextInfo('Error occurred');
                            break;

                        case 'streamStart':
                            hideLoading();
                            const streamDiv = addMessage('assistant', '');
                            streamDiv.id = \`stream-\${message.id}\`;
                            streamDiv.classList.add('streaming-message');
                            break;

                        case 'streamChunk':
                            const streamMsg = document.getElementById(\`stream-\${message.id}\`);
                            if (streamMsg) {
                                const contentDiv = streamMsg.querySelector('div');
                                contentDiv.textContent += message.chunk;
                                messagesContainer.scrollTop = messagesContainer.scrollHeight;
                            }
                            break;

                        case 'streamEnd':
                            const finishedMsg = document.getElementById(\`stream-\${message.id}\`);
                            if (finishedMsg) {
                                finishedMsg.classList.remove('streaming-message');
                            }
                            updateContextInfo('Stream completed');
                            break;

                        case 'streamError':
                            hideLoading();
                            addMessage('error', \`Streaming error: \${message.error}\`);
                            break;

                        case 'clearChat':
                            messagesContainer.innerHTML = '';
                            break;
                    }
                });

                // Initialize
                updateContextInfo('Ready - Connected to MCP Server');
            </script>
        </body>
        </html>`;
    }
}
exports.MCPChatProvider = MCPChatProvider;
MCPChatProvider.viewType = 'mcp-chat';
//# sourceMappingURL=chatProvider.js.map