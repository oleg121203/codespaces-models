import * as vscode from 'vscode';

export class ChatViewIntegration {
    private static instance: ChatViewIntegration;
    private chatViewProvider: ChatViewProvider;
    private context: vscode.ExtensionContext;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
        this.chatViewProvider = new ChatViewProvider(context);
        
        // Реєструємо provider для chat view
        const provider = vscode.window.registerWebviewViewProvider(
            'copilot-enhanced-chat-controls',
            this.chatViewProvider,
            {
                webviewOptions: {
                    retainContextWhenHidden: true
                }
            }
        );
        
        context.subscriptions.push(provider);
        ChatViewIntegration.instance = this;
    }

    public static getInstance(): ChatViewIntegration {
        return ChatViewIntegration.instance;
    }

    public updateModel(modelId: string) {
        this.chatViewProvider.updateModel(modelId);
    }

    public updateAgent(agentId: string) {
        this.chatViewProvider.updateAgent(agentId);
    }
}

class ChatViewProvider implements vscode.WebviewViewProvider {
    private view?: vscode.WebviewView;
    private context: vscode.ExtensionContext;
    private currentModel = 'gpt-4o';
    private currentAgent = 'default';

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext<unknown>,
        token: vscode.CancellationToken
    ): void | Thenable<void> {
        this.view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this.context.extensionUri]
        };

        webviewView.webview.html = this.getWebviewContent();

        // Handle messages from webview
        webviewView.webview.onDidReceiveMessage(async (message) => {
            switch (message.type) {
                case 'modelChange':
                    await this.handleModelChange(message.modelId);
                    break;
                case 'agentChange':
                    await this.handleAgentChange(message.agentId);
                    break;
                case 'quickPrompt':
                    await this.handleQuickPrompt(message.prompt);
                    break;
                case 'focusChat':
                    await vscode.commands.executeCommand('workbench.panel.chat.view.copilot.focus');
                    break;
            }
        });
    }

    private async handleModelChange(modelId: string) {
        this.currentModel = modelId;
        vscode.window.showInformationMessage(`🤖 Switched to ${modelId}`);
        
        // Оновлюємо статус-бар
        vscode.commands.executeCommand('copilot-enhanced-direct.updateStatusBar', modelId);
    }

    private async handleAgentChange(agentId: string) {
        this.currentAgent = agentId;
        vscode.window.showInformationMessage(`👤 Switched to ${agentId} agent`);
    }

    private async handleQuickPrompt(prompt: string) {
        // Фокусуємося на чаті та вставляємо промпт
        await vscode.commands.executeCommand('workbench.panel.chat.view.copilot.focus');
        
        // Показуємо готовий промпт користувачу
        vscode.window.showInformationMessage(`Готовий промпт: "${prompt}"`);
    }

    public updateModel(modelId: string) {
        this.currentModel = modelId;
        if (this.view) {
            this.view.webview.postMessage({
                type: 'updateModel',
                modelId: modelId
            });
        }
    }

    public updateAgent(agentId: string) {
        this.currentAgent = agentId;
        if (this.view) {
            this.view.webview.postMessage({
                type: 'updateAgent',
                agentId: agentId
            });
        }
    }

    private getWebviewContent(): string {
        return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
                body {
                    font-family: var(--vscode-font-family);
                    font-size: var(--vscode-font-size);
                    color: var(--vscode-foreground);
                    background: var(--vscode-sideBar-background);
                    margin: 0;
                    padding: 8px;
                }
                
                .section {
                    margin-bottom: 16px;
                }
                
                .section-title {
                    font-size: 11px;
                    font-weight: 600;
                    color: var(--vscode-descriptionForeground);
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                    margin-bottom: 8px;
                }
                
                .model-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 4px;
                    margin-bottom: 8px;
                }
                
                .model-button {
                    background: var(--vscode-button-secondaryBackground);
                    border: 1px solid var(--vscode-button-border);
                    color: var(--vscode-button-secondaryForeground);
                    padding: 6px 8px;
                    border-radius: 3px;
                    cursor: pointer;
                    font-size: 10px;
                    text-align: center;
                    transition: all 0.2s;
                }
                
                .model-button:hover {
                    background: var(--vscode-button-secondaryHoverBackground);
                }
                
                .model-button.active {
                    background: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    border-color: var(--vscode-focusBorder);
                }
                
                .agent-button {
                    background: var(--vscode-badge-background);
                    color: var(--vscode-badge-foreground);
                    border: none;
                    padding: 4px 8px;
                    border-radius: 10px;
                    cursor: pointer;
                    font-size: 9px;
                    margin: 2px;
                    transition: all 0.2s;
                }
                
                .agent-button:hover {
                    opacity: 0.8;
                }
                
                .agent-button.active {
                    background: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                }
                
                .prompt-list {
                    display: flex;
                    flex-direction: column;
                    gap: 3px;
                }
                
                .prompt-item {
                    background: var(--vscode-input-background);
                    border: 1px solid var(--vscode-input-border);
                    padding: 6px 8px;
                    border-radius: 3px;
                    cursor: pointer;
                    font-size: 10px;
                    transition: all 0.2s;
                }
                
                .prompt-item:hover {
                    background: var(--vscode-list-hoverBackground);
                }
                
                .chat-button {
                    background: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    border: none;
                    padding: 8px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 11px;
                    width: 100%;
                    margin-top: 8px;
                }
                
                .chat-button:hover {
                    background: var(--vscode-button-hoverBackground);
                }
            </style>
        </head>
        <body>
            <div class="section">
                <div class="section-title">🤖 AI Models</div>
                <div class="model-grid">
                    <div class="model-button active" data-model="gpt-4o">🧠 GPT-4o</div>
                    <div class="model-button" data-model="gpt-4o-mini">🔥 Mini</div>
                    <div class="model-button" data-model="llama-3-1-8b">⚡ Llama</div>
                    <div class="model-button" data-model="claude-3-5-sonnet">🔮 Claude</div>
                </div>
            </div>
            
            <div class="section">
                <div class="section-title">👤 Agents</div>
                <div class="agent-container">
                    <div class="agent-button active" data-agent="default">🤖 Default</div>
                    <div class="agent-button" data-agent="reviewer">🔍 Review</div>
                    <div class="agent-button" data-agent="architect">🏗️ Arch</div>
                    <div class="agent-button" data-agent="debugger">🐛 Debug</div>
                </div>
            </div>
            
            <div class="section">
                <div class="section-title">⚡ Quick Prompts</div>
                <div class="prompt-list">
                    <div class="prompt-item" data-prompt="Поясни цей код">📖 Explain code</div>
                    <div class="prompt-item" data-prompt="Оптимізуй це">⚡ Optimize</div>
                    <div class="prompt-item" data-prompt="Знайди баги">🐛 Find bugs</div>
                    <div class="prompt-item" data-prompt="Напиши тести">🧪 Write tests</div>
                    <div class="prompt-item" data-prompt="Додай коментарі">💬 Add comments</div>
                </div>
            </div>
            
            <button class="chat-button" onclick="focusChat()">
                💬 Open Copilot Chat
            </button>
            
            <script>
                const vscode = acquireVsCodeApi();
                
                // Model selection
                document.querySelectorAll('.model-button').forEach(button => {
                    button.addEventListener('click', () => {
                        document.querySelectorAll('.model-button').forEach(b => b.classList.remove('active'));
                        button.classList.add('active');
                        
                        vscode.postMessage({
                            type: 'modelChange',
                            modelId: button.dataset.model
                        });
                    });
                });
                
                // Agent selection
                document.querySelectorAll('.agent-button').forEach(button => {
                    button.addEventListener('click', () => {
                        document.querySelectorAll('.agent-button').forEach(b => b.classList.remove('active'));
                        button.classList.add('active');
                        
                        vscode.postMessage({
                            type: 'agentChange',
                            agentId: button.dataset.agent
                        });
                    });
                });
                
                // Quick prompts
                document.querySelectorAll('.prompt-item').forEach(item => {
                    item.addEventListener('click', () => {
                        vscode.postMessage({
                            type: 'quickPrompt',
                            prompt: item.dataset.prompt
                        });
                    });
                });
                
                function focusChat() {
                    vscode.postMessage({
                        type: 'focusChat'
                    });
                }
                
                // Handle messages from extension
                window.addEventListener('message', event => {
                    const message = event.data;
                    
                    switch (message.type) {
                        case 'updateModel':
                            document.querySelectorAll('.model-button').forEach(b => {
                                b.classList.toggle('active', b.dataset.model === message.modelId);
                            });
                            break;
                        case 'updateAgent':
                            document.querySelectorAll('.agent-button').forEach(b => {
                                b.classList.toggle('active', b.dataset.agent === message.agentId);
                            });
                            break;
                    }
                });
            </script>
        </body>
        </html>`;
    }
}
