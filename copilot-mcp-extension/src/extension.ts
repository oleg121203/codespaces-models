import * as vscode from 'vscode';
import { AIModelManager } from './core/AIModelManager';
import { AgentManager } from './core/AgentManager';
import { MCPManager } from './core/MCPManager';

interface ICopilotChatResult extends vscode.ChatResult {
    // Custom properties can be added if needed
}

class CopilotEnhancedParticipant {
    private modelManager: AIModelManager;
    private agentManager: AgentManager;
    private mcpManager: MCPManager;
    private outputChannel: vscode.OutputChannel;

    constructor(context: vscode.ExtensionContext) {
        this.modelManager = new AIModelManager(context);
        this.agentManager = new AgentManager(context);
        this.mcpManager = new MCPManager(context);
        this.outputChannel = vscode.window.createOutputChannel('Copilot Enhanced');
        
        context.subscriptions.push(this.outputChannel);
    }

    async provideChatResponse(
        request: vscode.ChatRequest,
        context: vscode.ChatContext,
        stream: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<ICopilotChatResult> {
        
        this.log(`Request received: ${request.prompt}`);

        // Handle slash commands for model and agent selection
        if (request.command === 'model') {
            await this.handleModelCommand(stream);
            return {};
        }
        if (request.command === 'agent') {
            await this.handleAgentCommand(stream);
            return {};
        }

        try {
            const model = this.modelManager.getCurrentModel();
            const agent = this.agentManager.getCurrentAgent();
            
            this.log(`Using model: ${model.name}, agent: ${agent.name}`);

            stream.progress(`Thinking with ${model.name}...`);

            const systemPrompt = agent.systemPrompt || 'You are a helpful AI assistant.';
            
            // This is a simplified representation. In a real scenario,
            // you would build a full message history and send it to the MCP server.
            const messages = [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: request.prompt }
            ];

            const mcpClient = this.mcpManager.getActiveClient();
            if (!mcpClient) {
                stream.markdown("Error: No active MCP server. Please configure one in the settings.");
                return {};
            }

            const response = await mcpClient.streamCompletion(
                model,
                messages,
                token
            );

            for await (const chunk of response) {
                stream.markdown(chunk);
            }
            
            this.log('Response streamed successfully.');

        } catch (error: any) {
            this.log(`Error: ${error.message}`);
            stream.markdown(`Sorry, I encountered an error: ${error.message}`);
        }

        return {};
    }

    private async handleModelCommand(stream: vscode.ChatResponseStream): Promise<void> {
        const selectedModel = await this.modelManager.showModelSelector();
        if (selectedModel) {
            stream.markdown(`Switched to model: **${selectedModel.name}**`);
        } else {
            stream.markdown("Model selection cancelled.");
        }
    }

    private async handleAgentCommand(stream: vscode.ChatResponseStream): Promise<void> {
        const selectedAgent = await this.agentManager.showAgentSelector();
        if (selectedAgent) {
            stream.markdown(`Switched to agent: **${selectedAgent.name}**`);
        } else {
            stream.markdown("Agent selection cancelled.");
        }
    }
    
    private log(message: string) {
        this.outputChannel.appendLine(`[${new Date().toISOString()}] ${message}`);
    }
}

export function activate(context: vscode.ExtensionContext) {
    console.log('🚀 Activating Copilot Native Enhanced...');

    const participant = new CopilotEnhancedParticipant(context);

    const provider = vscode.chat.createChatParticipant(
        'copilot',
        participant.provideChatResponse.bind(participant)
    );

    provider.isDefault = true;
    provider.description = 'The primary, enhanced Copilot chat experience.';
    
    // Register commands
    context.subscriptions.push(
        vscode.commands.registerCommand('copilot-native-enhanced.selectModel', () => {
            // This could open a quick pick, but for now, we'll use the slash command
            vscode.window.showInformationMessage("Use the /model slash command in the chat window to select a model.");
        }),
        vscode.commands.registerCommand('copilot-native-enhanced.selectAgent', () => {
            vscode.window.showInformationMessage("Use the /agent slash command in the chat window to select an agent.");
        }),
        vscode.commands.registerCommand('copilot-native-enhanced.showStatus', () => {
            // Implement a status view or message
            vscode.window.showInformationMessage("Copilot Native Enhanced is active.");
        })
    );

    context.subscriptions.push(provider);
    
    console.log('✅ Copilot Native Enhanced activated!');
}

export function deactivate() {
    console.log('⚫️ Deactivating Copilot Native Enhanced...');
}

            vscode.commands.executeCommand('copilot-enhanced-direct.openChatEnhancer');
        } else if (selection === 'Тестувати зараз') {
            vscode.commands.executeCommand('copilot-enhanced-direct.injectInChatUI');
        }
        
    } catch (error) {
        const errorMsg = `Enhanced activation failed: ${error}`;
        console.error('❌', errorMsg);
        outputChannel.appendLine(`❌ ${errorMsg}`);
        vscode.window.showErrorMessage(errorMsg);
        
        // Reset activation flag on error
        isActivating = false;
        
        // Clean up on error
        if (chatUIIntegration) {
            try {
                chatUIIntegration.dispose();
            } catch (disposeError) {
                console.error('Error during cleanup:', disposeError);
            }
            chatUIIntegration = undefined;
        }
        
        if (chatUIEnhancer) {
            try {
                chatUIEnhancer.dispose();
            } catch (disposeError) {
                console.error('Error during enhancer cleanup:', disposeError);
            }
            chatUIEnhancer = undefined;
        }
        
        if (chatViewIntegration) {
            try {
                // ChatViewIntegration doesn't need explicit dispose as it's handled by context subscriptions
            } catch (disposeError) {
                console.error('Error during chat view cleanup:', disposeError);
            }
            chatViewIntegration = undefined;
        }
    }
}

function registerEnhancedCommands(context: vscode.ExtensionContext, outputChannel: vscode.OutputChannel) {
    // Quick access commands
    const commands = [
        {
            command: 'copilot-enhanced-direct.openEnhancedChat',
            callback: () => {
                outputChannel.appendLine('🚀 Opening Enhanced Chat...');
                vscode.commands.executeCommand('copilot-enhanced-direct.enhancedChat');
            }
        },
        {
            command: 'copilot-enhanced-direct.openOriginalChat', 
            callback: () => {
                outputChannel.appendLine('🐙 Opening Original Chat...');
                vscode.commands.executeCommand('copilot-enhanced-direct.originalChat');
            }
        },
        {
            command: 'copilot-enhanced-direct.showStatus',
            callback: () => {
                if (!chatUIIntegration) {
                    vscode.window.showWarningMessage('Extension not properly initialized');
                    return;
                }
                const status = chatUIIntegration.getStatus();
                const message = `Mode: ${status.isEnhanced ? 'Enhanced' : 'Original'} | Model: ${status.model} | Agent: ${status.agent}`;
                vscode.window.showInformationMessage(message);
                outputChannel.appendLine(`📊 Status: ${message}`);
            }
        },
        {
            command: 'copilot-enhanced-direct.openChatEnhancer',
            callback: () => {
                outputChannel.appendLine('🎯 Opening Chat UI Enhancer...');
                // Цю команду обробляє CopilotChatUIEnhancer
            }
        },
        {
            command: 'copilot-enhanced-direct.quickModelSwitch',
            callback: () => {
                outputChannel.appendLine('⚡ Quick model switch activated...');
                // Цю команду обробляє CopilotChatUIEnhancer
            }
        },
        {
            command: 'copilot-enhanced-direct.insertQuickPrompt',
            callback: (promptTemplate: string) => {
                outputChannel.appendLine(`📝 Inserting prompt: ${promptTemplate}`);
                // Цю команду обробляє CopilotChatUIEnhancer
            }
        },
        {
            command: 'copilot-enhanced-direct.showModelDropdown',
            callback: () => {
                outputChannel.appendLine('🎯 Showing inline model dropdown...');
                // Цю команду обробляє CopilotChatInjector
            }
        },
        {
            command: 'copilot-enhanced-direct.showAgentDropdown',
            callback: () => {
                outputChannel.appendLine('👤 Showing inline agent dropdown...');
                // Цю команду обробляє CopilotChatInjector
            }
        },
        {
            command: 'copilot-enhanced-direct.showNativeLikeDropdown',
            callback: () => {
                outputChannel.appendLine('📋 Showing native-like dropdown...');
                // Цю команду обробляє DeepChatIntegration
            }
        },
        {
            command: 'copilot-enhanced-direct.injectInChatUI',
            callback: () => {
                outputChannel.appendLine('🔧 Injecting controls in chat UI...');
                // Цю команду обробляє DeepChatIntegration
            }
        }
    ];

    // Register commands with duplicate check
    commands.forEach(({ command, callback }) => {
        try {
            const disposable = vscode.commands.registerCommand(command, callback);
            context.subscriptions.push(disposable);
            outputChannel.appendLine(`✅ Registered: ${command}`);
        } catch (error) {
            outputChannel.appendLine(`⚠️ Command ${command} already exists, skipping`);
        }
    });

    outputChannel.appendLine(`✅ Processed ${commands.length} enhanced commands`);
}

export function deactivate() {
    console.log('🛑 Copilot Enhanced deactivating...');
    
    try {
        if (chatUIIntegration) {
            chatUIIntegration.dispose();
            chatUIIntegration = undefined;
        }
        
        if (chatUIEnhancer) {
            chatUIEnhancer.dispose();
            chatUIEnhancer = undefined;
        }
        
        // Reset flags
        isActivating = false;
        
        console.log('✅ Copilot Enhanced deactivated successfully');
    } catch (error) {
        console.error('Error during deactivation:', error);
    }
}
