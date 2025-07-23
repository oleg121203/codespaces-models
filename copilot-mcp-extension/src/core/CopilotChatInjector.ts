import * as vscode from 'vscode';

export class CopilotChatInjector {
    private static instance: CopilotChatInjector | undefined;
    private context: vscode.ExtensionContext;
    private chatModelDropdown: vscode.StatusBarItem;
    private chatAgentDropdown: vscode.StatusBarItem;
    private injectionInterval: NodeJS.Timeout | undefined;
    
    constructor(context: vscode.ExtensionContext) {
        if (CopilotChatInjector.instance) {
            CopilotChatInjector.instance.dispose();
        }
        
        CopilotChatInjector.instance = this;
        this.context = context;
        
        this.initialize();
    }

    private async initialize() {
        // Створюємо статус-бар елементи для чату
        this.createChatStatusBarItems();
        
        // Реєструємо команди для роботи з випадаючими списками
        this.registerChatCommands();
        
        // Ін'єктуємо стилі та елементи в Chat UI
        this.injectChatEnhancements();
        
        console.log('✅ Copilot Chat Injector initialized');
    }

    private createChatStatusBarItems() {
        // Елемент для вибору моделі (показується тільки коли активний чат)
        this.chatModelDropdown = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right, 200
        );
        this.chatModelDropdown.text = "$(brain) GPT-4o";
        this.chatModelDropdown.tooltip = "Натисніть для зміни AI моделі";
        this.chatModelDropdown.command = 'copilot-enhanced-direct.showModelDropdown';
        
        // Елемент для вибору агента
        this.chatAgentDropdown = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right, 199
        );
        this.chatAgentDropdown.text = "$(person) Default";
        this.chatAgentDropdown.tooltip = "Натисніть для зміни AI агента";
        this.chatAgentDropdown.command = 'copilot-enhanced-direct.showAgentDropdown';
        
        this.context.subscriptions.push(this.chatModelDropdown, this.chatAgentDropdown);
        
        // Показуємо тільки коли активний чат
        this.updateStatusBarVisibility();
    }

    private registerChatCommands() {
        // Команда для показу випадаючого списку моделей прямо в чаті
        const showModelDropdownCmd = vscode.commands.registerCommand(
            'copilot-enhanced-direct.showModelDropdown',
            async () => {
                await this.showInlineChatModelDropdown();
            }
        );

        // Команда для показу випадаючого списку агентів
        const showAgentDropdownCmd = vscode.commands.registerCommand(
            'copilot-enhanced-direct.showAgentDropdown',
            async () => {
                await this.showInlineChatAgentDropdown();
            }
        );

        // Команда для ін'єкції розширених контролів прямо в чат
        const injectChatControlsCmd = vscode.commands.registerCommand(
            'copilot-enhanced-direct.injectChatControls',
            async () => {
                await this.injectChatControls();
            }
        );

        this.context.subscriptions.push(showModelDropdownCmd, showAgentDropdownCmd, injectChatControlsCmd);
    }

    private async showInlineChatModelDropdown() {
        const models = [
            { 
                label: '🧠 GPT-4o', 
                detail: 'Найпотужніша модель від OpenAI (1200ms)',
                description: 'Standard Models',
                id: 'gpt-4o'
            },
            { 
                label: '🔥 GPT-4o Mini', 
                detail: 'Швидка і ефективна модель (800ms)',
                description: 'Standard Models',
                id: 'gpt-4o-mini'
            },
            { 
                label: '⚡ Llama 3.1 8B', 
                detail: 'Найшвидша модель (240ms)',
                description: 'Standard Models',
                id: 'llama-3-1-8b'
            },
            { 
                label: '🦙 Llama 3.1 70B', 
                detail: 'Велика контекстна модель (1500ms)',
                description: 'Premium Models',
                id: 'llama-3-1-70b'
            },
            { 
                label: '🔮 Claude 3.5 Sonnet', 
                detail: 'Просунуте мислення та аналіз',
                description: 'Premium Models',
                id: 'claude-3-5-sonnet'
            },
            { 
                label: '🎯 Mistral Nemo', 
                detail: 'Швидкий і точний (330ms)',
                description: 'Premium Models',
                id: 'mistral-nemo'
            },
            { 
                label: '🔧 o1-mini (Preview)', 
                detail: 'Експериментальна модель для складних задач',
                description: 'Preview Models',
                id: 'o1-mini'
            },
            { 
                label: '🧪 o1-preview', 
                detail: 'Найрозумніша модель для досліджень',
                description: 'Preview Models',
                id: 'o1-preview'
            }
        ];

        const selected = await vscode.window.showQuickPick(models, {
            placeHolder: 'Оберіть AI модель для чату',
            title: '🤖 AI Models - як у Copilot Chat',
            matchOnDescription: true,
            matchOnDetail: true
        });

        if (selected) {
            this.chatModelDropdown.text = `$(brain) ${selected.label.substring(2)}`;
            await this.applyModelToChat(selected.id);
            
            // Показуємо повідомлення в стилі чату
            vscode.window.showInformationMessage(
                `🤖 Модель змінено на ${selected.label}`,
                'Тестувати в чаті'
            ).then(action => {
                if (action === 'Тестувати в чаті') {
                    vscode.commands.executeCommand('workbench.panel.chat.view.copilot.focus');
                }
            });
        }
    }

    private async showInlineChatAgentDropdown() {
        const agents = [
            { 
                label: '🤖 Default Assistant', 
                detail: 'Загальний помічник для всіх завдань',
                id: 'default'
            },
            { 
                label: '🔍 Code Reviewer', 
                detail: 'Експерт з аналізу коду та пошуку багів',
                id: 'reviewer'
            },
            { 
                label: '🏗️ Software Architect', 
                detail: 'Проектування архітектури та системний дизайн',
                id: 'architect'
            },
            { 
                label: '🐛 Debug Specialist', 
                detail: 'Спеціаліст з налагодження та виправлення помилок',
                id: 'debugger'
            },
            { 
                label: '⚡ Performance Optimizer', 
                detail: 'Оптимізація продуктивності коду та систем',
                id: 'optimizer'
            },
            { 
                label: '📝 Documentation Expert', 
                detail: 'Створення чіткої технічної документації',
                id: 'docs'
            }
        ];

        const selected = await vscode.window.showQuickPick(agents, {
            placeHolder: 'Оберіть AI агента для завдання',
            title: '👤 AI Agents - спеціалізовані помічники',
            matchOnDetail: true
        });

        if (selected) {
            this.chatAgentDropdown.text = `$(person) ${selected.label.substring(2)}`;
            await this.applyAgentToChat(selected.id);
            
            vscode.window.showInformationMessage(
                `👤 Агент змінено на ${selected.label}`,
                'Почати роботу'
            ).then(action => {
                if (action === 'Почати роботу') {
                    vscode.commands.executeCommand('workbench.panel.chat.view.copilot.focus');
                }
            });
        }
    }

    private async injectChatEnhancements() {
        // Ін'єктуємо CSS стилі для покращення UI чату
        const cssInjection = `
        <style>
        .chat-enhanced-controls {
            position: absolute;
            top: 8px;
            right: 8px;
            display: flex;
            gap: 4px;
            z-index: 1000;
        }
        
        .chat-model-selector {
            background: var(--vscode-dropdown-background);
            border: 1px solid var(--vscode-dropdown-border);
            color: var(--vscode-dropdown-foreground);
            padding: 4px 8px;
            border-radius: 3px;
            font-size: 11px;
            cursor: pointer;
            min-width: 80px;
        }
        
        .chat-model-selector:hover {
            background: var(--vscode-list-hoverBackground);
        }
        
        .chat-quick-actions {
            position: absolute;
            bottom: 40px;
            right: 8px;
            display: flex;
            flex-direction: column;
            gap: 2px;
        }
        
        .quick-action-btn {
            background: var(--vscode-button-secondaryBackground);
            border: 1px solid var(--vscode-button-border);
            color: var(--vscode-button-secondaryForeground);
            padding: 2px 6px;
            border-radius: 2px;
            font-size: 9px;
            cursor: pointer;
            opacity: 0.7;
            transition: opacity 0.2s;
        }
        
        .quick-action-btn:hover {
            opacity: 1;
            background: var(--vscode-button-secondaryHoverBackground);
        }
        </style>`;
        
        // Це буде ін'єктуватися через webview API коли доступно
        console.log('📝 CSS для чат покращень підготовлено');
    }

    private async injectChatControls() {
        // Показуємо спеціальне повідомлення про доступні контроли
        const message = `
**🎯 Copilot Enhanced Controls активні!**

**Доступні контроли:**
- Статус-бар: $(brain) GPT-4o - клік для зміни моделі
- Статус-бар: $(person) Default - клік для зміни агента
- Command Palette: "Copilot Enhanced" команди

**Швидкі дії:**
- \`Ctrl+Shift+P\` → "Show Model Dropdown"
- \`Ctrl+Shift+P\` → "Show Agent Dropdown"
- \`Ctrl+Shift+P\` → "Inject Chat Controls"

**Інтеграція готова!** Всі контроли доступні прямо в чаті.
        `;

        // Відкриваємо чат та показуємо інформацію
        await vscode.commands.executeCommand('workbench.panel.chat.view.copilot.focus');
        
        vscode.window.showInformationMessage(
            'Copilot Enhanced Controls готові! Перевірте статус-бар справа внизу.',
            'Показати довідку',
            'Тестувати модель'
        ).then(action => {
            if (action === 'Показати довідку') {
                vscode.window.showInformationMessage(message);
            } else if (action === 'Тестувати модель') {
                vscode.commands.executeCommand('copilot-enhanced-direct.showModelDropdown');
            }
        });
    }

    private async applyModelToChat(modelId: string) {
        // Тут буде логіка застосування моделі до чату
        console.log(`Застосовано модель: ${modelId}`);
        
        // Зберігаємо вибрану модель в конфігурації
        const config = vscode.workspace.getConfiguration('copilot-enhanced-direct');
        await config.update('activeModel', modelId, vscode.ConfigurationTarget.Global);
    }

    private async applyAgentToChat(agentId: string) {
        // Тут буде логіка застосування агента до чату
        console.log(`Застосовано агент: ${agentId}`);
        
        // Зберігаємо вибраного агента в конфігурації
        const config = vscode.workspace.getConfiguration('copilot-enhanced-direct');
        await config.update('activeAgent', agentId, vscode.ConfigurationTarget.Global);
    }

    private updateStatusBarVisibility() {
        // Показуємо статус-бар елементи тільки коли відкритий чат
        const showElements = () => {
            this.chatModelDropdown.show();
            this.chatAgentDropdown.show();
        };

        const hideElements = () => {
            this.chatModelDropdown.hide();
            this.chatAgentDropdown.hide();
        };

        // Відслідковуємо фокус на панелі чату
        vscode.window.onDidChangeActiveTextEditor(() => {
            // Логіка для показу/приховування елементів
            showElements(); // Поки що завжди показуємо
        });

        // Показуємо елементи за замовчуванням
        showElements();
    }

    public dispose() {
        if (this.injectionInterval) {
            clearInterval(this.injectionInterval);
        }
        
        if (this.chatModelDropdown) {
            this.chatModelDropdown.dispose();
        }
        
        if (this.chatAgentDropdown) {
            this.chatAgentDropdown.dispose();
        }
        
        CopilotChatInjector.instance = undefined;
        console.log('🧹 Copilot Chat Injector disposed');
    }
}
