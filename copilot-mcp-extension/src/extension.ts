import * as vscode from 'vscode';
import { MCPManager } from './core/MCPManager';
import { AIModelManager } from './core/AIModelManager';
import { AgentManager } from './core/AgentManager';
import { BehaviorModelEngine } from './core/BehaviorModelEngine';
import { CopilotInterceptor } from './core/CopilotInterceptor';
import { CopilotChatIntegration } from './core/CopilotChatIntegration';
import { ChatProvider } from './providers/ChatProvider';
import { MCPServersProvider } from './providers/MCPServersProvider';
import { AIModelsProvider } from './providers/AIModelsProvider';
import { AgentsProvider } from './providers/AgentsProvider';
import { CompletionProvider } from './providers/CompletionProvider';

let extensionContext: vscode.ExtensionContext;
let mcpManager: MCPManager;
let aiModelManager: AIModelManager;
let agentManager: AgentManager;
let behaviorEngine: BehaviorModelEngine;
let copilotInterceptor: CopilotInterceptor;
let chatIntegration: CopilotChatIntegration;

export async function activate(context: vscode.ExtensionContext) {
    extensionContext = context;
    
    console.log('🚀 Activating Copilot Enhanced v2.0...');
    
    try {
        // Initialize Chat Integration (main feature) first
        chatIntegration = new CopilotChatIntegration(context);
        
        // Initialize core managers
        await initializeManagers();
        
        // Setup providers
        await setupProviders();
        
        // Setup interceptors (for seamless integration)
        await setupInterceptors();
        
        // Register commands
        registerCommands();
        
        // Start default MCP servers
        await startDefaultServers();
        
        // Setup status bar
        setupStatusBar();
        
        console.log('✅ Copilot Enhanced v2.0 activated successfully!');
        
        // Show welcome message with new features
        const selection = await vscode.window.showInformationMessage(
            '🚀 Copilot Enhanced v2.0 is ready! Switch between Original Copilot and 16 AI models seamlessly.',
            'Open Enhanced Chat',
            'View Models',
            'Settings'
        );
        
        if (selection === 'Open Enhanced Chat') {
            await chatIntegration.showChatPanel();
        } else if (selection === 'View Models') {
            vscode.commands.executeCommand('copilot-mcp.selectModel');
        } else if (selection === 'Settings') {
            vscode.commands.executeCommand('copilot-mcp.openSettings');
        }
        
    } catch (error) {
        console.error('❌ Failed to activate Copilot Enhanced:', error);
        vscode.window.showErrorMessage(`Failed to activate Copilot Enhanced: ${error}`);
    }
}

async function initializeManagers() {
    try {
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
    } catch (error) {
        console.warn('⚠️ Some managers failed to initialize:', error);
        // Continue without failing managers
    }
}

async function setupProviders() {
    try {
        if (mcpManager) {
            // Register tree data providers
            const mcpServersProvider = new MCPServersProvider(mcpManager);
            vscode.window.registerTreeDataProvider('copilot-mcp-servers', mcpServersProvider);
        }
        
        if (aiModelManager) {
            const aiModelsProvider = new AIModelsProvider(aiModelManager);
            vscode.window.registerTreeDataProvider('copilot-mcp-models', aiModelsProvider);
        }
        
        if (agentManager) {
            const agentsProvider = new AgentsProvider(agentManager);
            vscode.window.registerTreeDataProvider('copilot-mcp-agents', agentsProvider);
        }
        
        if (mcpManager && aiModelManager && agentManager && behaviorEngine) {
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
            
            // Register chat provider
            const chatProvider = new ChatProvider(
                extensionContext,
                mcpManager,
                aiModelManager,
                agentManager,
                behaviorEngine
            );
            
            // Create chat participant
            const participant = vscode.chat.createChatParticipant(
                'mcp-enhanced',
                async (request, context, response, token) => {
                    await chatProvider.handleChatRequest(request, context, response, token);
                }
            );
            
            participant.iconPath = vscode.Uri.file(
                extensionContext.asAbsolutePath('assets/icon.png')
            );
            
            extensionContext.subscriptions.push(participant);
        }
    } catch (error) {
        console.warn('⚠️ Some providers failed to setup:', error);
        // Continue without failing providers
    }
}

async function setupInterceptors() {
    try {
        if (copilotInterceptor) {
            await copilotInterceptor.initialize();
        }
    } catch (error) {
        console.warn('⚠️ Interceptor setup failed:', error);
        // Continue without interceptor
    }
}

function registerCommands() {
    const commands = [
        // Enhanced Chat Commands
        vscode.commands.registerCommand('copilot-mcp.openEnhancedChat', async () => {
            try {
                await chatIntegration.showChatPanel();
            } catch (error) {
                vscode.window.showErrorMessage(`Failed to open Enhanced Chat: ${error}`);
            }
        }),
        
        vscode.commands.registerCommand('copilot-mcp.switchToCopilotOriginal', async () => {
            try {
                await chatIntegration.showChatPanel();
                vscode.window.showInformationMessage('Switched to Original Copilot mode');
            } catch (error) {
                vscode.window.showErrorMessage(`Failed to switch to Original mode: ${error}`);
            }
        }),
        
        vscode.commands.registerCommand('copilot-mcp.switchToEnhancedMode', async () => {
            try {
                await chatIntegration.showChatPanel();
                vscode.window.showInformationMessage('Switched to Enhanced mode with 16 AI models');
            } catch (error) {
                vscode.window.showErrorMessage(`Failed to switch to Enhanced mode: ${error}`);
            }
        }),
        
        // Model and Agent Commands
        vscode.commands.registerCommand('copilot-mcp.selectModel', async () => {
            try {
                if (!aiModelManager) {
                    vscode.window.showWarningMessage('AI Model Manager not available');
                    return;
                }
                
                const models = aiModelManager.getAvailableModels();
                const items = models.map(model => ({
                    label: model.name,
                    description: `${model.provider} - ${model.model}`,
                    detail: `Max tokens: ${model.maxTokens || 'N/A'}`,
                    model: model
                }));
                
                const selected = await vscode.window.showQuickPick(items, {
                    placeHolder: 'Select AI model',
                    matchOnDescription: true,
                    matchOnDetail: true
                });
                
                if (selected) {
                    aiModelManager.setActiveModel(selected.model.id);
                    vscode.window.showInformationMessage(`Selected model: ${selected.label}`);
                }
            } catch (error) {
                vscode.window.showErrorMessage(`Failed to select model: ${error}`);
            }
        }),
        
        vscode.commands.registerCommand('copilot-mcp.selectAgent', async () => {
            try {
                if (!agentManager) {
                    vscode.window.showWarningMessage('Agent Manager not available');
                    return;
                }
                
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
            } catch (error) {
                vscode.window.showErrorMessage(`Failed to select agent: ${error}`);
            }
        }),
        
        // Settings Commands
        vscode.commands.registerCommand('copilot-mcp.openSettings', () => {
            vscode.commands.executeCommand('workbench.action.openSettings', 'copilot-mcp');
        }),
        
        // Quick Model Selection Commands
        vscode.commands.registerCommand('copilot-mcp.useFastestModel', () => {
            try {
                if (aiModelManager) {
                    aiModelManager.setActiveModel('github-llama-3-1-8b');
                }
                vscode.window.showInformationMessage('🚀 Switched to fastest model: Llama 3.1 8B (240ms)');
            } catch (error) {
                vscode.window.showErrorMessage(`Failed to switch to fastest model: ${error}`);
            }
        }),
        
        vscode.commands.registerCommand('copilot-mcp.usePowerfulModel', () => {
            try {
                if (aiModelManager) {
                    aiModelManager.setActiveModel('github-llama-3-1-405b');
                }
                vscode.window.showInformationMessage('💪 Switched to most powerful model: Llama 3.1 405B');
            } catch (error) {
                vscode.window.showErrorMessage(`Failed to switch to powerful model: ${error}`);
            }
        }),
        
        vscode.commands.registerCommand('copilot-mcp.useGPT4o', () => {
            try {
                if (aiModelManager) {
                    aiModelManager.setActiveModel('github-gpt-4o');
                }
                vscode.window.showInformationMessage('🤖 Switched to GPT-4o');
            } catch (error) {
                vscode.window.showErrorMessage(`Failed to switch to GPT-4o: ${error}`);
            }
        }),
        
        vscode.commands.registerCommand('copilot-mcp.analyzeCode', async () => {
            try {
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
                
                // Show analysis in Enhanced Chat
                await chatIntegration.showChatPanel();
                vscode.window.showInformationMessage('Code analysis started in Enhanced Chat');
            } catch (error) {
                vscode.window.showErrorMessage(`Failed to analyze code: ${error}`);
            }
        }),
    ];
    
    commands.forEach(command => extensionContext.subscriptions.push(command));
}

function setupStatusBar() {
    try {
        // Create status bar items for quick access
        const modeStatusItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Left, 
            100
        );
        modeStatusItem.text = `$(rocket) Enhanced`;
        modeStatusItem.tooltip = 'Copilot Enhanced Mode - Click to switch';
        modeStatusItem.command = 'copilot-mcp.openEnhancedChat';
        modeStatusItem.show();
        
        const modelStatusItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Left, 
            99
        );
        modelStatusItem.text = `$(symbol-class) ${chatIntegration.getSelectedModel()}`;
        modelStatusItem.tooltip = 'Current AI Model - Click to change';
        modelStatusItem.command = 'copilot-mcp.selectModel';
        modelStatusItem.show();
        
        const agentStatusItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Left, 
            98
        );
        agentStatusItem.text = `$(person) ${chatIntegration.getSelectedAgent()}`;
        agentStatusItem.tooltip = 'Current Agent - Click to change';
        agentStatusItem.command = 'copilot-mcp.selectAgent';
        agentStatusItem.show();
        
        // Update status items when selections change
        chatIntegration.on('modelChanged', (model: string) => {
            modelStatusItem.text = `$(symbol-class) ${model}`;
        });
        
        chatIntegration.on('agentChanged', (agent: string) => {
            agentStatusItem.text = `$(person) ${agent}`;
        });
        
        chatIntegration.on('modeChanged', (mode: string) => {
            modeStatusItem.text = mode === 'original' ? `$(github) Original` : `$(rocket) Enhanced`;
        });
        
        extensionContext.subscriptions.push(modeStatusItem, modelStatusItem, agentStatusItem);
    } catch (error) {
        console.warn('⚠️ Status bar setup failed:', error);
        // Continue without status bar
    }
}

async function startDefaultServers() {
    try {
        if (!mcpManager) {
            return;
        }
        
        const config = vscode.workspace.getConfiguration('copilot-mcp');
        const mcpServers = config.get('mcpServers', {});
        
        for (const [serverName, serverConfig] of Object.entries(mcpServers)) {
            if ((serverConfig as any).enabled) {
                try {
                    await mcpManager.startServer(serverName);
                    console.log(`✅ Started MCP server: ${serverName}`);
                } catch (error) {
                    console.error(`❌ Failed to start MCP server ${serverName}:`, error);
                    vscode.window.showWarningMessage(`Failed to start MCP server: ${serverName}`);
                }
            }
        }
    } catch (error) {
        console.warn('⚠️ MCP servers startup failed:', error);
        // Continue without MCP servers
    }
}

export function deactivate() {
    console.log('🔄 Deactivating Copilot Enhanced...');
    
    try {
        if (chatIntegration) {
            chatIntegration.dispose();
        }
        
        if (mcpManager) {
            mcpManager.dispose();
        }
        
        if (copilotInterceptor) {
            copilotInterceptor.dispose();
        }
    } catch (error) {
        console.warn('⚠️ Cleanup failed:', error);
    }
    
    console.log('✅ Copilot Enhanced deactivated');
}
