import * as vscode from 'vscode';
import { AIModelManager } from './core/AIModelManager';
import { AgentManager } from './core/AgentManager';
import { BehaviorModelEngine } from './core/BehaviorModelEngine';
import { CopilotInterceptor } from './core/CopilotInterceptor';
import { MCPManager } from './core/MCPManager';
import { AIModelsProvider } from './providers/AIModelsProvider';
import { AgentsProvider } from './providers/AgentsProvider';
import { CompletionProvider } from './providers/CompletionProvider';
import { MCPServersProvider } from './providers/MCPServersProvider';
import { SimpleChatProvider } from './providers/SimpleChatProvider';

let extensionContext: vscode.ExtensionContext;
let mcpManager: MCPManager;
let aiModelManager: AIModelManager;
let agentManager: AgentManager;
let behaviorEngine: BehaviorModelEngine;
let copilotInterceptor: CopilotInterceptor;

export async function activate(context: vscode.ExtensionContext) {
    extensionContext = context;

    console.log('🚀 Activating Copilot MCP Enhanced...');

    try {
        // Initialize core managers
        await initializeManagers();

        // Setup providers
        await setupProviders();

        // Setup interceptors
        await setupInterceptors();

        // Register commands
        registerCommands();

        // Start default MCP servers
        await startDefaultServers();

        console.log('✅ Copilot MCP Enhanced activated successfully!');

        // Show welcome message
        vscode.window.showInformationMessage(
            'Copilot MCP Enhanced is now active! 🚀',
            'Open Settings',
            'Select Model'
        ).then(selection => {
            if (selection === 'Open Settings') {
                vscode.commands.executeCommand('copilot-mcp.openSettings');
            } else if (selection === 'Select Model') {
                vscode.commands.executeCommand('copilot-mcp.selectModel');
            }
        });

    } catch (error) {
        console.error('❌ Failed to activate Copilot MCP Enhanced:', error);
        vscode.window.showErrorMessage(`Failed to activate Copilot MCP Enhanced: ${error}`);
    }
}

async function initializeManagers() {
    // Initialize MCP Manager
    mcpManager = new MCPManager(extensionContext);

    // Initialize AI Model Manager
    aiModelManager = new AIModelManager(extensionContext);

    // Initialize Agent Manager
    agentManager = new AgentManager(extensionContext, aiModelManager);

    // Initialize Behavior Model Engine
    behaviorEngine = new BehaviorModelEngine(extensionContext, agentManager, aiModelManager);

    // Initialize Copilot Interceptor
    copilotInterceptor = new CopilotInterceptor(
        extensionContext,
        mcpManager,
        aiModelManager,
        agentManager,
        behaviorEngine
    );
}

async function setupProviders() {
    // Register tree data providers
    const mcpServersProvider = new MCPServersProvider(mcpManager);
    vscode.window.registerTreeDataProvider('copilot-mcp-servers', mcpServersProvider);

    const aiModelsProvider = new AIModelsProvider(aiModelManager);
    vscode.window.registerTreeDataProvider('copilot-mcp-models', aiModelsProvider);

    const agentsProvider = new AgentsProvider(agentManager);
    vscode.window.registerTreeDataProvider('copilot-mcp-agents', agentsProvider);

    // Register completion provider
    const completionProvider = new CompletionProvider(
        mcpManager,
        aiModelManager,
        agentManager,
        behaviorEngine
    );

    // Register for all languages with high priority
    const completionDisposable = vscode.languages.registerInlineCompletionItemProvider(
        { pattern: '**' },
        completionProvider
    );
    extensionContext.subscriptions.push(completionDisposable);

    // Register simple chat provider for testing
    const chatProvider = new SimpleChatProvider(aiModelManager);

    // Create chat participant
    console.log('🗨️ Creating chat participant with ID: copilot-mcp-enhanced');
    const participant = vscode.chat.createChatParticipant(
        'copilot-mcp-enhanced',
        async (request, context, response, token) => {
            console.log('💬 Chat request received:', request.prompt);
            await chatProvider.handleChatRequest(request, context, response, token);
        }
    );

    participant.iconPath = vscode.Uri.file(
        extensionContext.asAbsolutePath('assets/icon.png')
    );

    extensionContext.subscriptions.push(participant);
}

async function setupInterceptors() {
    await copilotInterceptor.initialize();
}

function registerCommands() {
    const commands = [
        vscode.commands.registerCommand('copilot-mcp.openSettings', () => {
            vscode.commands.executeCommand('workbench.action.openSettings', 'copilot-mcp');
        }),

        vscode.commands.registerCommand('copilot-mcp.selectModel', async () => {
            try {
                console.log('🔍 Starting model selection...');

                const models = aiModelManager.getAvailableModels();
                console.log('🔍 Available models:', models.map(m => ({ id: m.id, name: m.name, provider: m.provider })));

                if (models.length === 0) {
                    // Создаём демо-модели если их нет
                    console.log('📝 Creating demo models...');

                    await aiModelManager.addModel({
                        name: 'GPT-4o Mini (GitHub)',
                        provider: 'github',
                        model: 'gpt-4o-mini',
                        apiKey: '${env:GITHUB_TOKEN}',
                        enabled: true
                    });

                    await aiModelManager.addModel({
                        name: 'Claude 3.5 Sonnet (GitHub)',
                        provider: 'github',
                        model: 'claude-3-5-sonnet',
                        apiKey: '${env:GITHUB_TOKEN}',
                        enabled: true
                    });

                    console.log('✅ Demo models created');
                }

                const finalModels = aiModelManager.getAvailableModels();
                const currentActive = aiModelManager.getActiveModel();

                const items = finalModels.map(model => ({
                    label: model.name,
                    description: `${model.provider} - ${model.model}`,
                    detail: `ID: ${model.id}${currentActive?.id === model.id ? ' (активна)' : ''}`,
                    model: model,
                    picked: currentActive?.id === model.id
                }));

                const selected = await vscode.window.showQuickPick(items, {
                    placeHolder: 'Оберіть модель ШІ',
                    matchOnDescription: true,
                    matchOnDetail: true,
                    canPickMany: false
                });

                if (selected) {
                    console.log('🎯 User selected model:', selected.model);

                    try {
                        await aiModelManager.setActiveModel(selected.model.id);

                        // Тестуємо модель
                        vscode.window.setStatusBarMessage('🧪 Тестування моделі...', 2000);

                        const testResult = await aiModelManager.testModel(selected.model.id);

                        if (testResult) {
                            vscode.window.setStatusBarMessage(
                                `✅ Активна модель: ${selected.label}`,
                                5000
                            );

                            const action = await vscode.window.showInformationMessage(
                                `✅ Модель обрана: ${selected.label}`,
                                'Відкрити чат',
                                'Тест генерації'
                            );

                            if (action === 'Відкрити чат') {
                                vscode.commands.executeCommand('workbench.panel.chat.view.copilot.focus');
                            } else if (action === 'Тест генерації') {
                                await testModelGeneration(selected.model.id);
                            }
                        } else {
                            vscode.window.showWarningMessage(
                                `⚠️ Модель обрана, але тест не пройшов: ${selected.label}`
                            );
                        }

                        console.log(`🔄 Active model changed to: ${selected.model.id}`);
                    } catch (error) {
                        console.error('❌ Error setting active model:', error);
                        vscode.window.showErrorMessage(`Помилка встановлення моделі: ${error}`);
                    }
                } else {
                    console.log('❌ Model selection cancelled');
                }
            } catch (error) {
                console.error('❌ Error in selectModel command:', error);
                vscode.window.showErrorMessage(`Помилка вибору моделі: ${error}`);
            }
        }), vscode.commands.registerCommand('copilot-mcp.selectAgent', async () => {
            const agents = agentManager.getAvailableAgents();
            const items = agents.map(agent => ({
                label: agent.name,
                description: agent.description || `Model: ${agent.model}`,
                agent: agent
            }));

            const selected = await vscode.window.showQuickPick(items, {
                placeHolder: 'Select agent'
            });

            if (selected) {
                agentManager.setActiveAgent(selected.agent.id);
                vscode.window.showInformationMessage(`Selected agent: ${selected.label}`);
            }
        }),

        vscode.commands.registerCommand('copilot-mcp.createAgent', async () => {
            const name = await vscode.window.showInputBox({
                prompt: 'Enter agent name',
                placeHolder: 'My Custom Agent'
            });

            if (!name) return;

            const models = aiModelManager.getAvailableModels();
            const modelItems = models.map(model => ({
                label: model.name,
                description: model.provider,
                model: model
            }));

            const selectedModel = await vscode.window.showQuickPick(modelItems, {
                placeHolder: 'Select model for this agent'
            });

            if (!selectedModel) return;

            const systemPrompt = await vscode.window.showInputBox({
                prompt: 'Enter system prompt for the agent',
                placeHolder: 'You are a helpful assistant...',
                value: 'You are a helpful AI assistant specialized in software development.'
            });

            if (!systemPrompt) return;

            const agent = await agentManager.createAgent({
                name,
                model: selectedModel.model.id,
                systemPrompt,
                temperature: 0.7,
                enabled: true
            });

            vscode.window.showInformationMessage(`Created agent: ${agent.name}`);
        }),

        vscode.commands.registerCommand('copilot-mcp.analyzeCode', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage('No active editor');
                return;
            }

            const selection = editor.selection;
            const text = editor.document.getText(selection.isEmpty ? undefined : selection);

            if (!text.trim()) {
                vscode.window.showWarningMessage('No code to analyze');
                return;
            }

            const agent = agentManager.getActiveAgent() || agentManager.getAgent('code-reviewer');
            if (!agent) {
                vscode.window.showWarningMessage('No suitable agent available');
                return;
            }

            try {
                vscode.window.withProgress({
                    location: vscode.ProgressLocation.Notification,
                    title: 'Analyzing code...',
                    cancellable: true
                }, async (progress, token) => {
                    const response = await aiModelManager.generateResponse(
                        agent.model,
                        `${agent.systemPrompt}\n\nAnalyze this code:\n\`\`\`\n${text}\n\`\`\``,
                        {
                            temperature: agent.temperature
                        },
                        token
                    );

                    // Show analysis in new document
                    const doc = await vscode.workspace.openTextDocument({
                        content: `# Code Analysis\n\n${response}`,
                        language: 'markdown'
                    });

                    await vscode.window.showTextDocument(doc);
                });
            } catch (error) {
                vscode.window.showErrorMessage(`Analysis failed: ${error}`);
            }
        }),

        vscode.commands.registerCommand('copilot-mcp.chatWithAgent', async () => {
            const agents = agentManager.getAvailableAgents();
            const items = agents.map(agent => ({
                label: agent.name,
                description: agent.description || `Model: ${agent.model}`,
                agent: agent
            }));

            const selected = await vscode.window.showQuickPick(items, {
                placeHolder: 'Select agent to chat with'
            });

            if (selected) {
                // Open chat with specific agent
                vscode.commands.executeCommand('workbench.panel.chat.view.copilot.focus');
                vscode.window.showInformationMessage(
                    `Now chatting with ${selected.label}. Use @mcp-enhanced in chat.`
                );
            }
        })
    ];

    commands.forEach(command => extensionContext.subscriptions.push(command));
}

async function startDefaultServers() {
    try {
        const config = vscode.workspace.getConfiguration('copilot-mcp');
        const servers = config.get<any>('mcpServers', {});

        for (const [id, serverConfig] of Object.entries(servers)) {
            if ((serverConfig as any).enabled) {
                try {
                    await mcpManager.startServer(id);
                    console.log(`✅ Started MCP server: ${id}`);
                } catch (error) {
                    console.error(`❌ Failed to start MCP server ${id}:`, error);
                }
            }
        }
    } catch (error) {
        console.error('❌ Failed to start default servers:', error);
    }
}

export function deactivate() {
    console.log('🛑 Deactivating Copilot MCP Enhanced...');

    if (mcpManager) {
        mcpManager.dispose();
    }

    if (copilotInterceptor) {
        copilotInterceptor.dispose();
    }

    console.log('✅ Copilot MCP Enhanced deactivated');
}

async function testModelGeneration(modelId: string) {
    try {
        vscode.window.setStatusBarMessage('🧪 Тестування генерації...', 3000);

        const response = await aiModelManager.generateResponse(
            modelId,
            'Привіт! Як справи? Відповідай українською мовою.',
            { maxTokens: 100, temperature: 0.7 }
        );

        if (response && response.trim()) {
            const panel = vscode.window.createWebviewPanel(
                'testResult',
                'Результат тесту моделі',
                vscode.ViewColumn.One,
                {}
            );

            panel.webview.html = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <style>
                        body { font-family: sans-serif; padding: 20px; background: #1e1e1e; color: #d4d4d4; }
                        .response { 
                            background: #2d2d30; 
                            padding: 15px; 
                            border-radius: 5px; 
                            margin: 10px 0;
                            border-left: 4px solid #007acc;
                        }
                        .model-info {
                            color: #cccccc;
                            font-size: 0.9em;
                            margin-bottom: 10px;
                        }
                        h2, h3 { color: #ffffff; }
                    </style>
                </head>
                <body>
                    <h2>🧪 Тест моделі</h2>
                    <div class="model-info">Модель: ${modelId}</div>
                    <h3>Запит:</h3>
                    <div class="response">Привіт! Як справи? Відповідай українською мовою.</div>
                    <h3>Відповідь:</h3>
                    <div class="response">${response}</div>
                </body>
                </html>
            `;

            vscode.window.showInformationMessage('✅ Тест генерації успішний!');
        } else {
            vscode.window.showWarningMessage('⚠️ Модель не згенерувала відповідь');
        }
    } catch (error) {
        console.error('❌ Test generation failed:', error);
        vscode.window.showErrorMessage(`Помилка тестування: ${error}`);
    }
}
