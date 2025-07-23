import * as vscode from 'vscode';

export class CopilotChatUIEnhancer {
    private static instance: CopilotChatUIEnhancer | undefined;
    private context: vscode.ExtensionContext;
    private webviewPanel: vscode.WebviewPanel | undefined;
    private chatModelSelector: vscode.StatusBarItem;
    
    constructor(context: vscode.ExtensionContext) {
        if (CopilotChatUIEnhancer.instance) {
            CopilotChatUIEnhancer.instance.dispose();
        }
        
        CopilotChatUIEnhancer.instance = this;
        this.context = context;
        
        // Створюємо селектор моделі в статус-барі чату
        this.chatModelSelector = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right, 100
        );
        
        this.initialize();
    }

    private async initialize() {
        try {
            // Додаємо кастомну панель в існуючий Chat view
            await this.enhanceChatView();
            
            // Реєструємо команди для інтеграції
            this.registerChatCommands();
            
            // Додаємо елементи в UI
            this.addChatUIElements();
            
            console.log('✅ Copilot Chat UI Enhanced successfully');
        } catch (error) {
            console.error('❌ Failed to enhance Chat UI:', error);
        }
    }

    private async enhanceChatView() {
        // Створюємо webview панель яка буде інтегрована в chat view
        this.webviewPanel = vscode.window.createWebviewPanel(
            'copilotEnhancedModels',
            'AI Models',
            { viewColumn: vscode.ViewColumn.Two, preserveFocus: true },
            {
                enableScripts: true,
                localResourceRoots: [
                    vscode.Uri.joinPath(this.context.extensionUri, 'media')
                ]
            }
        );

        this.webviewPanel.webview.html = this.getChatEnhancementHTML();
        
        // Обробка повідомлень від webview
        this.webviewPanel.webview.onDidReceiveMessage(
            async (message) => {
                switch (message.command) {
                    case 'selectModel':
                        await this.handleModelSelection(message.modelId);
                        break;
                    case 'selectAgent':
                        await this.handleAgentSelection(message.agentId);
                        break;
                    case 'updateSettings':
                        await this.handleSettingsUpdate(message.settings);
                        break;
                }
            }
        );
    }

    private registerChatCommands() {
        // Команда для відкриття enhanced chat панелі
        const openEnhancedChatCmd = vscode.commands.registerCommand(
            'copilot-enhanced-direct.openChatEnhancer',
            () => {
                // Відкриваємо chat view і нашу панель
                vscode.commands.executeCommand('workbench.panel.chat.view.copilot.focus');
                if (this.webviewPanel) {
                    this.webviewPanel.reveal();
                }
            }
        );

        // Команда для вставки швидких промптів
        const insertQuickPromptCmd = vscode.commands.registerCommand(
            'copilot-enhanced-direct.insertQuickPrompt',
            async (promptTemplate: string) => {
                await this.insertTextToChatInput(promptTemplate);
            }
        );

        // Команда для переключення моделі прямо з чату
        const quickModelSwitchCmd = vscode.commands.registerCommand(
            'copilot-enhanced-direct.quickModelSwitch',
            async () => {
                await this.showQuickModelPicker();
            }
        );

        this.context.subscriptions.push(openEnhancedChatCmd, insertQuickPromptCmd, quickModelSwitchCmd);
    }

    private addChatUIElements() {
        // Додаємо селектор моделі в статус-бар
        this.chatModelSelector.text = "$(brain) GPT-4o";
        this.chatModelSelector.tooltip = "Клікніть для зміни AI моделі";
        this.chatModelSelector.command = 'copilot-enhanced-direct.quickModelSwitch';
        this.chatModelSelector.show();
        
        this.context.subscriptions.push(this.chatModelSelector);
    }

    private async showQuickModelPicker() {
        const models = [
            { label: '⚡ Llama 3.1 8B', detail: 'Швидка модель (240ms)', id: 'llama-3-1-8b' },
            { label: '🔥 GPT-4o Mini', detail: 'Збалансована (800ms)', id: 'gpt-4o-mini' },
            { label: '🧠 GPT-4o', detail: 'Найпотужніша (1200ms)', id: 'gpt-4o' },
            { label: '🦙 Llama 3.1 70B', detail: 'Великий контекст (1500ms)', id: 'llama-3-1-70b' },
            { label: '🔮 Claude 3.5 Sonnet', detail: 'Просунуте мислення', id: 'claude-3-5-sonnet' },
            { label: '🎯 Mistral Nemo', detail: 'Швидкий і точний (330ms)', id: 'mistral-nemo' }
        ];

        const selected = await vscode.window.showQuickPick(models, {
            placeHolder: 'Оберіть AI модель для чату',
            title: '🤖 Швидкий вибір моделі'
        });

        if (selected) {
            await this.handleModelSelection(selected.id);
            this.chatModelSelector.text = `$(brain) ${selected.label.substring(2)}`;
            
            // Показуємо повідомлення в чаті
            await this.insertTextToChatInput(`[Переключено на ${selected.label}] `);
        }
    }

    private async insertTextToChatInput(text: string) {
        // Намагаємося вставити текст в активне поле чату
        try {
            // Фокус на панель чату
            await vscode.commands.executeCommand('workbench.panel.chat.view.copilot.focus');
            
            // Вставляємо текст (це потребує більш складної інтеграції з Chat API)
            // Поки що показуємо повідомлення
            vscode.window.showInformationMessage(`Готово до використання: ${text}`);
        } catch (error) {
            console.error('Failed to insert text to chat:', error);
        }
    }

    private getChatEnhancementHTML(): string {
        return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>AI Models Enhancement</title>
            <style>
                body {
                    font-family: var(--vscode-font-family);
                    font-size: var(--vscode-font-size);
                    color: var(--vscode-foreground);
                    background: var(--vscode-editor-background);
                    margin: 0;
                    padding: 12px;
                }
                
                .enhancement-panel {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                
                .model-selector {
                    background: var(--vscode-input-background);
                    border: 1px solid var(--vscode-input-border);
                    border-radius: 4px;
                    padding: 8px;
                }
                
                .model-option {
                    display: flex;
                    align-items: center;
                    padding: 8px;
                    border-radius: 3px;
                    cursor: pointer;
                    margin: 2px 0;
                }
                
                .model-option:hover {
                    background: var(--vscode-list-hoverBackground);
                }
                
                .model-option.active {
                    background: var(--vscode-list-activeSelectionBackground);
                    color: var(--vscode-list-activeSelectionForeground);
                }
                
                .quick-prompts {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 6px;
                }
                
                .prompt-button {
                    background: var(--vscode-button-secondaryBackground);
                    border: 1px solid var(--vscode-button-border);
                    color: var(--vscode-button-secondaryForeground);
                    padding: 6px 12px;
                    border-radius: 3px;
                    cursor: pointer;
                    font-size: 11px;
                    text-align: center;
                }
                
                .prompt-button:hover {
                    background: var(--vscode-button-secondaryHoverBackground);
                }
                
                .section-title {
                    font-weight: 600;
                    font-size: 12px;
                    color: var(--vscode-descriptionForeground);
                    margin-bottom: 6px;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                
                .agent-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr 1fr;
                    gap: 4px;
                }
                
                .agent-chip {
                    background: var(--vscode-badge-background);
                    color: var(--vscode-badge-foreground);
                    padding: 4px 8px;
                    border-radius: 12px;
                    font-size: 10px;
                    text-align: center;
                    cursor: pointer;
                    border: 1px solid transparent;
                }
                
                .agent-chip:hover {
                    border-color: var(--vscode-focusBorder);
                }
                
                .agent-chip.active {
                    background: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                }
            </style>
        </head>
        <body>
            <div class="enhancement-panel">
                <div class="section-title">🤖 AI Models</div>
                <div class="model-selector">
                    <div class="model-option active" data-model="gpt-4o">
                        🧠 GPT-4o <span style="opacity: 0.7; font-size: 10px;">Smart</span>
                    </div>
                    <div class="model-option" data-model="gpt-4o-mini">
                        🔥 GPT-4o Mini <span style="opacity: 0.7; font-size: 10px;">Fast</span>
                    </div>
                    <div class="model-option" data-model="llama-3-1-8b">
                        ⚡ Llama 3.1 8B <span style="opacity: 0.7; font-size: 10px;">240ms</span>
                    </div>
                    <div class="model-option" data-model="claude-3-5-sonnet">
                        🔮 Claude 3.5 <span style="opacity: 0.7; font-size: 10px;">Reasoning</span>
                    </div>
                </div>
                
                <div class="section-title">👤 AI Agents</div>
                <div class="agent-grid">
                    <div class="agent-chip active" data-agent="default">🤖 Default</div>
                    <div class="agent-chip" data-agent="reviewer">🔍 Reviewer</div>
                    <div class="agent-chip" data-agent="architect">🏗️ Architect</div>
                    <div class="agent-chip" data-agent="debugger">🐛 Debugger</div>
                    <div class="agent-chip" data-agent="optimizer">⚡ Optimizer</div>
                    <div class="agent-chip" data-agent="docs">📝 Docs</div>
                </div>
                
                <div class="section-title">⚡ Quick Prompts</div>
                <div class="quick-prompts">
                    <div class="prompt-button" data-prompt="Поясни цей код">📖 Explain</div>
                    <div class="prompt-button" data-prompt="Оптимізуй цей код">⚡ Optimize</div>
                    <div class="prompt-button" data-prompt="Знайди баги">🐛 Debug</div>
                    <div class="prompt-button" data-prompt="Додай коментарі">💬 Comment</div>
                    <div class="prompt-button" data-prompt="Напиши тести">🧪 Test</div>
                    <div class="prompt-button" data-prompt="Рефактори код">🔧 Refactor</div>
                </div>
            </div>
            
            <script>
                const vscode = acquireVsCodeApi();
                
                // Model selection
                document.querySelectorAll('.model-option').forEach(option => {
                    option.addEventListener('click', () => {
                        document.querySelectorAll('.model-option').forEach(o => o.classList.remove('active'));
                        option.classList.add('active');
                        
                        vscode.postMessage({
                            command: 'selectModel',
                            modelId: option.dataset.model
                        });
                    });
                });
                
                // Agent selection
                document.querySelectorAll('.agent-chip').forEach(chip => {
                    chip.addEventListener('click', () => {
                        document.querySelectorAll('.agent-chip').forEach(c => c.classList.remove('active'));
                        chip.classList.add('active');
                        
                        vscode.postMessage({
                            command: 'selectAgent',
                            agentId: chip.dataset.agent
                        });
                    });
                });
                
                // Quick prompts
                document.querySelectorAll('.prompt-button').forEach(button => {
                    button.addEventListener('click', () => {
                        vscode.postMessage({
                            command: 'insertPrompt',
                            prompt: button.dataset.prompt
                        });
                    });
                });
            </script>
        </body>
        </html>`;
    }

    private async handleModelSelection(modelId: string) {
        // Інтеграція з існуючим AI Model Manager
        console.log(`Selected model: ${modelId}`);
        
        // Тут буде логіка переключення моделі
        // this.aiModelManager.setActiveModel(modelId);
        
        vscode.window.showInformationMessage(`🤖 Switched to model: ${modelId}`);
    }

    private async handleAgentSelection(agentId: string) {
        console.log(`Selected agent: ${agentId}`);
        
        // Тут буде логіка переключення агента
        vscode.window.showInformationMessage(`👤 Switched to agent: ${agentId}`);
    }

    private async handleSettingsUpdate(settings: any) {
        console.log('Settings updated:', settings);
    }

    public dispose() {
        if (this.webviewPanel) {
            this.webviewPanel.dispose();
        }
        
        if (this.chatModelSelector) {
            this.chatModelSelector.dispose();
        }
        
        CopilotChatUIEnhancer.instance = undefined;
        console.log('🧹 Chat UI Enhancer disposed');
    }
}
