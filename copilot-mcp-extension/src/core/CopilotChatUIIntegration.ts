import * as vscode from 'vscode';

export class CopilotChatUIIntegration {
    private context: vscode.ExtensionContext;
    private statusBarItem: vscode.StatusBarItem;
    private isEnhancedMode = false;
    private currentModel = 'GPT-4o (GitHub)';
    private currentAgent = 'Default Assistant';
    private static instance: CopilotChatUIIntegration | undefined;

    constructor(context: vscode.ExtensionContext) {
        // Перевірка на singleton для запобігання дублікатів
        if (CopilotChatUIIntegration.instance) {
            console.log('⚠️ CopilotChatUIIntegration already exists, disposing old instance');
            try {
                CopilotChatUIIntegration.instance.dispose();
            } catch (error) {
                console.error('Error disposing old instance:', error);
            }
        }
        
        CopilotChatUIIntegration.instance = this;
        this.context = context;
        
        // Додаємо обробку помилок при ініціалізації
        try {
            this.setupStatusBarIntegration();
            this.setupChatIntegration();
        } catch (error) {
            console.error('Error during initialization:', error);
            this.dispose();
            throw error;
        }
    }

    private setupStatusBarIntegration() {
        // Створюємо статус-бар елемент для переключення режимів
        this.statusBarItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right,
            1000
        );
        
        this.updateStatusBar();
        this.statusBarItem.show();
        this.context.subscriptions.push(this.statusBarItem);
    }

    private updateStatusBar() {
        const mode = this.isEnhancedMode ? '🚀 Enhanced' : '🐙 Original';
        const model = this.isEnhancedMode ? ` | ${this.currentModel}` : '';
        const agent = this.isEnhancedMode ? ` | ${this.currentAgent}` : '';
        
        this.statusBarItem.text = `${mode}${model}${agent}`;
        this.statusBarItem.tooltip = this.isEnhancedMode 
            ? 'Click to switch to Original Copilot'
            : 'Click to switch to Enhanced MCP mode';
        this.statusBarItem.command = 'copilot-enhanced-direct.toggleMode';
    }

    private setupChatIntegration() {
        // Перевіряємо та реєструємо команди
        this.registerCommand('copilot-enhanced-direct.toggleMode', () => {
            this.toggleMode();
        });
        
        this.registerCommand('copilot-enhanced-direct.selectModel', async () => {
            if (this.isEnhancedMode) {
                await this.showModelSelector();
            }
        });
        
        this.registerCommand('copilot-enhanced-direct.selectAgent', async () => {
            if (this.isEnhancedMode) {
                await this.showAgentSelector();
            }
        });

        // Додаємо кнопки до Command Palette
        this.registerChatCommands();
    }

    private async registerCommand(command: string, callback: (...args: any[]) => any) {
        try {
            // Перевіряємо чи команда вже зареєстрована
            const existingCommands = await vscode.commands.getCommands(true);
            if (existingCommands.includes(command)) {
                console.log(`⚠️ Command ${command} already exists, skipping registration`);
                return;
            }
            
            const disposable = vscode.commands.registerCommand(command, async (...args) => {
                try {
                    await callback(...args);
                } catch (error) {
                    console.error(`Error executing command ${command}:`, error);
                    vscode.window.showErrorMessage(`Command ${command} failed: ${error}`);
                }
            });
            this.context.subscriptions.push(disposable);
            console.log(`✅ Registered command: ${command}`);
        } catch (error) {
            console.log(`⚠️ Command ${command} registration failed:`, error);
        }
    }

    private async toggleMode() {
        this.isEnhancedMode = !this.isEnhancedMode;
        this.updateStatusBar();
        
        const mode = this.isEnhancedMode ? 'Enhanced MCP' : 'Original Copilot';
        
        // Показуємо повідомлення з можливостями
        if (this.isEnhancedMode) {
            const selection = await vscode.window.showInformationMessage(
                `🚀 Switched to Enhanced Mode with ${this.currentModel}`,
                'Select Model',
                'Select Agent',
                'Chat Settings'
            );
            
            if (selection === 'Select Model') {
                await this.showModelSelector();
            } else if (selection === 'Select Agent') {
                await this.showAgentSelector();
            } else if (selection === 'Chat Settings') {
                vscode.commands.executeCommand('workbench.action.openSettings', 'copilot-mcp');
            }
        } else {
            vscode.window.showInformationMessage(`🐙 Switched to Original Copilot mode`);
        }
    }

    private async showModelSelector() {
        const models = [
            { label: '⚡ Llama 3.1 8B (240ms)', detail: 'Fastest model', id: 'github-llama-3-1-8b' },
            { label: '🔥 GPT-4o Mini (800ms)', detail: 'Balanced performance', id: 'github-gpt-4o-mini' },
            { label: '🧠 GPT-4o (1200ms)', detail: 'Most powerful', id: 'github-gpt-4o' },
            { label: '🦙 Llama 3.1 70B (1500ms)', detail: 'Large context', id: 'github-llama-3-1-70b' },
            { label: '🔮 Claude 3.5 Sonnet', detail: 'Advanced reasoning', id: 'anthropic-claude-3-5-sonnet' },
            { label: '🎯 Mistral Nemo (330ms)', detail: 'Fast & accurate', id: 'github-mistral-nemo' }
        ];

        const selected = await vscode.window.showQuickPick(models, {
            placeHolder: 'Select AI Model for Enhanced Chat',
            title: '🤖 Choose Your AI Model'
        });

        if (selected) {
            this.currentModel = selected.label.split(' ')[1] + ' ' + selected.label.split(' ')[2];
            this.updateStatusBar();
            vscode.window.showInformationMessage(`🤖 Model switched to ${this.currentModel}`);
        }
    }

    private async showAgentSelector() {
        const agents = [
            { label: '🤖 Default Assistant', detail: 'General purpose AI assistant', id: 'default' },
            { label: '🔍 Code Reviewer', detail: 'Expert at finding bugs and improvements', id: 'code-reviewer' },
            { label: '🏗️ Software Architect', detail: 'System design and architecture guidance', id: 'architect' },
            { label: '🐛 Debug Specialist', detail: 'Advanced troubleshooting expert', id: 'debugger' },
            { label: '⚡ Performance Optimizer', detail: 'Code and system optimization', id: 'optimizer' },
            { label: '📝 Documentation Expert', detail: 'Clear technical documentation', id: 'docs' }
        ];

        const selected = await vscode.window.showQuickPick(agents, {
            placeHolder: 'Select AI Agent for Enhanced Chat',
            title: '👤 Choose Your AI Agent'
        });

        if (selected) {
            this.currentAgent = selected.label.substring(2); // Remove emoji
            this.updateStatusBar();
            vscode.window.showInformationMessage(`👤 Agent switched to ${this.currentAgent}`);
        }
    }

    private registerChatCommands() {
        // Команди для швидкого доступу
        this.registerCommand('copilot-enhanced-direct.enhancedChat', () => {
            if (!this.isEnhancedMode) {
                this.toggleMode();
            }
            vscode.commands.executeCommand('workbench.panel.chat.view.copilot.focus');
        });

        this.registerCommand('copilot-enhanced-direct.originalChat', () => {
            if (this.isEnhancedMode) {
                this.toggleMode();
            }
            vscode.commands.executeCommand('workbench.panel.chat.view.copilot.focus');
        });

        this.registerCommand('copilot-enhanced-direct.fastModel', () => {
            this.currentModel = 'Llama 3.1 8B';
            this.isEnhancedMode = true;
            this.updateStatusBar();
            vscode.window.showInformationMessage('⚡ Switched to fastest model (240ms)');
        });

        this.registerCommand('copilot-enhanced-direct.smartModel', () => {
            this.currentModel = 'GPT-4o';
            this.isEnhancedMode = true;
            this.updateStatusBar();
            vscode.window.showInformationMessage('🧠 Switched to smartest model');
        });
    }

    public getStatus() {
        return {
            isEnhanced: this.isEnhancedMode,
            model: this.currentModel,
            agent: this.currentAgent
        };
    }

    public dispose() {
        try {
            if (this.statusBarItem) {
                this.statusBarItem.dispose();
            }
            
            // Очищаємо всі підписки
            if (this.context && this.context.subscriptions) {
                this.context.subscriptions.forEach(subscription => {
                    try {
                        subscription.dispose();
                    } catch (error) {
                        console.error('Error disposing subscription:', error);
                    }
                });
            }
            
            CopilotChatUIIntegration.instance = undefined;
            console.log('🧹 CopilotChatUIIntegration disposed');
        } catch (error) {
            console.error('Error during dispose:', error);
        }
    }
}
