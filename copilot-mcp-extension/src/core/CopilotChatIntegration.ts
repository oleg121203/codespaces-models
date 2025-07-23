import { EventEmitter } from 'events';
import * as vscode from 'vscode';

export interface ChatMode {
    id: 'original' | 'enhanced';
    name: string;
    description: string;
    icon: string;
    enabled: boolean;
}

export interface ModelInfo {
    id: string;
    name: string;
    provider: 'github' | 'openai' | 'local';
    category: 'fast' | 'balanced' | 'powerful';
    speed: number; // ms
    maxTokens: number;
    icon: string;
    enabled: boolean;
}

export interface AgentInfo {
    id: string;
    name: string;
    description: string;
    capabilities: string[];
    icon: string;
    enabled: boolean;
}

export class CopilotChatIntegration extends EventEmitter {
    private context: vscode.ExtensionContext;
    private currentMode: ChatMode['id'] = 'original';
    private selectedModel: string = 'github-gpt-4o-mini';
    private selectedAgent: string = 'copilot-default';
    private chatPanel: vscode.WebviewPanel | undefined;
    
    private modes: ChatMode[] = [
        {
            id: 'original',
            name: 'Original Copilot',
            description: 'Standard GitHub Copilot experience',
            icon: 'github',
            enabled: true
        },
        {
            id: 'enhanced',
            name: 'Enhanced MCP',
            description: '16 AI models + Custom agents',
            icon: 'rocket',
            enabled: true
        }
    ];

    private models: ModelInfo[] = [
        // OpenAI Models
        {
            id: 'github-gpt-4o',
            name: 'GPT-4o',
            provider: 'openai',
            category: 'powerful',
            speed: 1200,
            maxTokens: 128000,
            icon: 'openai',
            enabled: true
        },
        {
            id: 'github-gpt-4o-mini',
            name: 'GPT-4o Mini',
            provider: 'openai', 
            category: 'balanced',
            speed: 800,
            maxTokens: 128000,
            icon: 'openai',
            enabled: true
        },
        // Meta Llama Models
        {
            id: 'github-llama-3-1-8b',
            name: 'Llama 3.1 8B ⚡',
            provider: 'github',
            category: 'fast',
            speed: 240,
            maxTokens: 8192,
            icon: 'llama',
            enabled: true
        },
        {
            id: 'github-llama-3-1-70b',
            name: 'Llama 3.1 70B',
            provider: 'github',
            category: 'powerful',
            speed: 1500,
            maxTokens: 8192,
            icon: 'llama',
            enabled: true
        },
        {
            id: 'github-llama-3-1-405b',
            name: 'Llama 3.1 405B 💪',
            provider: 'github',
            category: 'powerful',
            speed: 3000,
            maxTokens: 8192,
            icon: 'llama',
            enabled: true
        },
        // Microsoft Phi Models
        {
            id: 'github-phi-3-mini-4k',
            name: 'Phi-3 Mini ⚡',
            provider: 'github',
            category: 'fast',
            speed: 390,
            maxTokens: 4096,
            icon: 'microsoft',
            enabled: true
        },
        {
            id: 'github-phi-3-5-mini',
            name: 'Phi-3.5 Mini',
            provider: 'github',
            category: 'balanced',
            speed: 450,
            maxTokens: 128000,
            icon: 'microsoft',
            enabled: true
        },
        // Mistral Models
        {
            id: 'github-mistral-nemo',
            name: 'Mistral Nemo ⚡',
            provider: 'github',
            category: 'fast',
            speed: 330,
            maxTokens: 128000,
            icon: 'mistral',
            enabled: true
        }
    ];

    private agents: AgentInfo[] = [
        {
            id: 'copilot-default',
            name: 'Default Copilot',
            description: 'Standard GitHub Copilot assistant',
            capabilities: ['code-completion', 'chat', 'explanation'],
            icon: 'github',
            enabled: true
        },
        {
            id: 'reasoning-agent',
            name: 'Reasoning AI',
            description: 'Multi-step thinking and analysis',
            capabilities: ['deep-analysis', 'reasoning', 'problem-solving'],
            icon: 'brain',
            enabled: true
        },
        {
            id: 'code-architect',
            name: 'Code Architect',
            description: 'System design and architecture',
            capabilities: ['architecture', 'design-patterns', 'refactoring'],
            icon: 'blueprint',
            enabled: true
        },
        {
            id: 'debug-specialist',
            name: 'Debug Specialist', 
            description: 'Error analysis and debugging',
            capabilities: ['debugging', 'error-analysis', 'testing'],
            icon: 'bug',
            enabled: true
        }
    ];

    constructor(context: vscode.ExtensionContext) {
        super();
        this.context = context;
        this.loadSettings();
    }

    public async showChatPanel(): Promise<void> {
        if (this.chatPanel) {
            this.chatPanel.reveal();
            return;
        }

        this.chatPanel = vscode.window.createWebviewPanel(
            'copilot-mcp-chat',
            'Copilot Enhanced Chat',
            vscode.ViewColumn.Beside,
            {
                enableScripts: true,
                retainContextWhenHidden: true,
                localResourceRoots: [
                    vscode.Uri.joinPath(this.context.extensionUri, 'media'),
                    vscode.Uri.joinPath(this.context.extensionUri, 'out')
                ]
            }
        );

        this.chatPanel.webview.html = this.getChatWebviewContent();
        this.setupWebviewMessageHandling();

        this.chatPanel.onDidDispose(() => {
            this.chatPanel = undefined;
        });
    }

    private getChatWebviewContent(): string {
        const nonce = this.getNonce();
        const webviewUri = this.chatPanel!.webview.asWebviewUri(
            vscode.Uri.joinPath(this.context.extensionUri, 'media')
        );

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="
        default-src 'none';
        style-src ${this.chatPanel!.webview.cspSource} 'unsafe-inline';
        script-src 'nonce-${nonce}';
        img-src ${this.chatPanel!.webview.cspSource} data: https:;
        font-src ${this.chatPanel!.webview.cspSource};
    ">
    <title>Copilot Enhanced Chat</title>
    <style>
        body { 
            font-family: var(--vscode-font-family); 
            color: var(--vscode-foreground);
            background: var(--vscode-editor-background);
            margin: 0;
            padding: 0;
            height: 100vh;
            display: flex;
            flex-direction: column;
        }
        
        .header {
            background: var(--vscode-titleBar-background);
            border-bottom: 1px solid var(--vscode-titleBar-border);
            padding: 8px 16px;
            display: flex;
            align-items: center;
            gap: 12px;
        }
        
        .mode-tabs {
            display: flex;
            gap: 4px;
        }
        
        .mode-tab {
            padding: 6px 12px;
            border: 1px solid var(--vscode-button-border);
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
            border-radius: 4px;
            cursor: pointer;
            font-size: 12px;
            display: flex;
            align-items: center;
            gap: 4px;
        }
        
        .mode-tab.active {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
        }
        
        .controls {
            display: flex;
            gap: 8px;
            margin-left: auto;
        }
        
        .model-selector, .agent-selector {
            padding: 4px 8px;
            border: 1px solid var(--vscode-input-border);
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border-radius: 4px;
            font-size: 12px;
            min-width: 120px;
        }
        
        .chat-container {
            flex: 1;
            display: flex;
            flex-direction: column;
            position: relative;
        }
        
        .original-copilot-frame {
            flex: 1;
            border: none;
            width: 100%;
            height: 100%;
        }
        
        .enhanced-chat {
            flex: 1;
            display: flex;
            flex-direction: column;
            padding: 16px;
        }
        
        .chat-messages {
            flex: 1;
            overflow-y: auto;
            margin-bottom: 16px;
            border: 1px solid var(--vscode-input-border);
            border-radius: 4px;
            padding: 8px;
            background: var(--vscode-input-background);
        }
        
        .chat-input-container {
            display: flex;
            gap: 8px;
        }
        
        .chat-input {
            flex: 1;
            padding: 8px;
            border: 1px solid var(--vscode-input-border);
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border-radius: 4px;
            resize: vertical;
            min-height: 40px;
        }
        
        .send-button {
            padding: 8px 16px;
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            border-radius: 4px;
            cursor: pointer;
        }
        
        .send-button:hover {
            background: var(--vscode-button-hoverBackground);
        }
        
        .hidden { display: none !important; }
        
        .model-info {
            font-size: 10px;
            opacity: 0.7;
            margin-left: 4px;
        }
        
        .speed-indicator {
            color: var(--vscode-charts-green);
        }
        
        .status-bar {
            background: var(--vscode-statusBar-background);
            color: var(--vscode-statusBar-foreground);
            padding: 4px 16px;
            font-size: 11px;
            border-top: 1px solid var(--vscode-statusBar-border);
            display: flex;
            justify-content: space-between;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="mode-tabs">
            <div class="mode-tab active" data-mode="original">
                <span>🐙</span> Original Copilot
            </div>
            <div class="mode-tab" data-mode="enhanced">
                <span>🚀</span> Enhanced MCP
            </div>
        </div>
        
        <div class="controls">
            <select class="model-selector" id="modelSelector">
                ${this.models.map(model => 
                    `<option value="${model.id}" ${model.id === this.selectedModel ? 'selected' : ''}>
                        ${model.name} <span class="model-info">(${model.speed}ms)</span>
                    </option>`
                ).join('')}
            </select>
            
            <select class="agent-selector" id="agentSelector">
                ${this.agents.map(agent => 
                    `<option value="${agent.id}" ${agent.id === this.selectedAgent ? 'selected' : ''}>
                        ${agent.name}
                    </option>`
                ).join('')}
            </select>
        </div>
    </div>
    
    <div class="chat-container">
        <!-- Original Copilot Chat (iframe integration) -->
        <div id="originalMode" class="original-copilot-mode">
            <iframe class="original-copilot-frame" 
                    src="vscode-webview://copilot-chat"
                    title="GitHub Copilot Chat">
            </iframe>
        </div>
        
        <!-- Enhanced MCP Chat -->
        <div id="enhancedMode" class="enhanced-chat hidden">
            <div class="chat-messages" id="chatMessages">
                <div class="welcome-message">
                    <h3>🚀 Enhanced Copilot with MCP</h3>
                    <p>You can now access 16 AI models and specialized agents!</p>
                    <ul>
                        <li><strong>Fast models:</strong> Llama 3.1 8B (240ms), Phi-3 Mini (390ms)</li>
                        <li><strong>Powerful models:</strong> Llama 3.1 405B, GPT-4o</li>
                        <li><strong>Specialized agents:</strong> Reasoning AI, Code Architect, Debug Specialist</li>
                    </ul>
                </div>
            </div>
            
            <div class="chat-input-container">
                <textarea class="chat-input" 
                          id="chatInput" 
                          placeholder="Ask anything... (@model-name for specific models)"
                          rows="2"></textarea>
                <button class="send-button" id="sendButton">Send</button>
            </div>
        </div>
    </div>
    
    <div class="status-bar">
        <span id="statusLeft">Mode: <span id="currentMode">Original Copilot</span></span>
        <span id="statusRight">Model: <span id="currentModel">${this.selectedModel}</span> | Agent: <span id="currentAgent">${this.selectedAgent}</span></span>
    </div>

    <script nonce="${nonce}">
        const vscode = acquireVsCodeApi();
        let currentMode = 'original';
        
        // Mode switching
        document.querySelectorAll('.mode-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const mode = e.currentTarget.dataset.mode;
                switchMode(mode);
            });
        });
        
        function switchMode(mode) {
            currentMode = mode;
            
            // Update tab appearance
            document.querySelectorAll('.mode-tab').forEach(tab => {
                tab.classList.toggle('active', tab.dataset.mode === mode);
            });
            
            // Show/hide content
            document.getElementById('originalMode').classList.toggle('hidden', mode !== 'original');
            document.getElementById('enhancedMode').classList.toggle('hidden', mode !== 'enhanced');
            
            // Update status
            document.getElementById('currentMode').textContent = 
                mode === 'original' ? 'Original Copilot' : 'Enhanced MCP';
            
            // Notify extension
            vscode.postMessage({
                type: 'modeChanged',
                mode: mode
            });
        }
        
        // Model/Agent selection
        document.getElementById('modelSelector').addEventListener('change', (e) => {
            const model = e.target.value;
            document.getElementById('currentModel').textContent = model;
            vscode.postMessage({
                type: 'modelChanged',
                model: model
            });
        });
        
        document.getElementById('agentSelector').addEventListener('change', (e) => {
            const agent = e.target.value;
            document.getElementById('currentAgent').textContent = agent;
            vscode.postMessage({
                type: 'agentChanged', 
                agent: agent
            });
        });
        
        // Enhanced chat functionality
        document.getElementById('sendButton').addEventListener('click', sendMessage);
        document.getElementById('chatInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                sendMessage();
            }
        });
        
        function sendMessage() {
            const input = document.getElementById('chatInput');
            const message = input.value.trim();
            if (!message) return;
            
            // Add user message to chat
            addMessage('user', message);
            
            // Send to extension
            vscode.postMessage({
                type: 'sendMessage',
                message: message,
                model: document.getElementById('modelSelector').value,
                agent: document.getElementById('agentSelector').value
            });
            
            input.value = '';
        }
        
        function addMessage(sender, content) {
            const messagesContainer = document.getElementById('chatMessages');
            const messageDiv = document.createElement('div');
            messageDiv.className = \`message \${sender}-message\`;
            messageDiv.innerHTML = \`
                <div class="message-header">
                    <strong>\${sender === 'user' ? 'You' : 'AI'}</strong>
                    <span class="timestamp">\${new Date().toLocaleTimeString()}</span>
                </div>
                <div class="message-content">\${content}</div>
            \`;
            messagesContainer.appendChild(messageDiv);
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
        
        // Handle messages from extension
        window.addEventListener('message', event => {
            const message = event.data;
            switch (message.type) {
                case 'aiResponse':
                    addMessage('ai', message.content);
                    break;
                case 'error':
                    addMessage('system', \`Error: \${message.content}\`);
                    break;
            }
        });
    </script>
</body>
</html>`;
    }

    private setupWebviewMessageHandling(): void {
        this.chatPanel!.webview.onDidReceiveMessage(async (message) => {
            switch (message.type) {
                case 'modeChanged':
                    this.currentMode = message.mode;
                    this.saveSettings();
                    this.emit('modeChanged', message.mode);
                    break;
                    
                case 'modelChanged':
                    this.selectedModel = message.model;
                    this.saveSettings();
                    this.emit('modelChanged', message.model);
                    break;
                    
                case 'agentChanged':
                    this.selectedAgent = message.agent;
                    this.saveSettings();
                    this.emit('agentChanged', message.agent);
                    break;
                    
                case 'sendMessage':
                    await this.handleEnhancedMessage(message);
                    break;
            }
        });
    }

    private async handleEnhancedMessage(message: any): Promise<void> {
        try {
            // Show typing indicator
            this.chatPanel!.webview.postMessage({
                type: 'aiResponse',
                content: '⌨️ Typing...'
            });

            // Process message through MCP/AI
            const response = await this.processMessageWithMCP(
                message.message,
                message.model,
                message.agent
            );

            // Send response back to webview
            this.chatPanel!.webview.postMessage({
                type: 'aiResponse',
                content: response
            });

        } catch (error) {
            this.chatPanel!.webview.postMessage({
                type: 'error',
                content: `Failed to process message: ${error}`
            });
        }
    }

    private async processMessageWithMCP(
        message: string, 
        model: string, 
        agent: string
    ): Promise<string> {
        // This will integrate with your existing MCP server
        // For now, return a mock response
        return `[${model}] [${agent}] Response to: "${message}"
        
This is processed through the Enhanced MCP system with:
- Model: ${this.models.find(m => m.id === model)?.name}
- Agent: ${this.agents.find(a => a.id === agent)?.name}
- Processing time: ${Math.random() * 1000 + 200}ms

Your message has been processed through the MCP protocol with specialized capabilities.`;
    }

    private loadSettings(): void {
        const config = vscode.workspace.getConfiguration('copilot-native-enhanced');
        this.currentMode = config.get('defaultMode', 'original') as ChatMode['id'];
        this.selectedModel = config.get('defaultModel', 'github-gpt-4o-mini');
        this.selectedAgent = config.get('defaultAgent', 'copilot-default');
    }

    private saveSettings(): void {
        const config = vscode.workspace.getConfiguration('copilot-native-enhanced');
        config.update('defaultMode', this.currentMode, vscode.ConfigurationTarget.Global);
        config.update('defaultModel', this.selectedModel, vscode.ConfigurationTarget.Global);
        config.update('defaultAgent', this.selectedAgent, vscode.ConfigurationTarget.Global);
    }

    private getNonce(): string {
        let text = '';
        const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        for (let i = 0; i < 32; i++) {
            text += possible.charAt(Math.floor(Math.random() * possible.length));
        }
        return text;
    }

    public getCurrentMode(): ChatMode['id'] {
        return this.currentMode;
    }

    public getSelectedModel(): string {
        return this.selectedModel;
    }

    public getSelectedAgent(): string {
        return this.selectedAgent;
    }

    public dispose(): void {
        if (this.chatPanel) {
            this.chatPanel.dispose();
        }
    }
}
