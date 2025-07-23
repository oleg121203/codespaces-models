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

    private log(message: string): void {
        this.outputChannel.appendLine(`[${new Date().toISOString()}] ${message}`);
    }
}

export function activate(context: vscode.ExtensionContext) {
    console.log('🚀 Activating Copilot Native Enhanced...');

    const participant = new CopilotEnhancedParticipant(context);
    
    // Register the chat participant
    const provider = vscode.chat.createChatParticipant("copilot", participant.provideChatResponse.bind(participant));
    
    provider.iconPath = vscode.Uri.joinPath(context.extensionUri, 'media', 'icon.png');
    provider.followupProvider = {
        provideFollowups(result: ICopilotChatResult, context: vscode.ChatContext, token: vscode.CancellationToken) {
            return [
                {
                    prompt: '/model',
                    label: 'Switch AI Model',
                    command: 'model'
                },
                {
                    prompt: '/agent',
                    label: 'Switch Agent',
                    command: 'agent'
                }
            ];
        }
    };

    // Register commands
    context.subscriptions.push(
        vscode.commands.registerCommand('copilot-native-enhanced.selectModel', async () => {
            const selectedModel = await participant['modelManager'].showModelSelector();
            if (selectedModel) {
                vscode.window.showInformationMessage(`Switched to model: ${selectedModel.name}`);
            }
        }),
        vscode.commands.registerCommand('copilot-native-enhanced.selectAgent', async () => {
            const selectedAgent = await participant['agentManager'].showAgentSelector();
            if (selectedAgent) {
                vscode.window.showInformationMessage(`Switched to agent: ${selectedAgent.name}`);
            }
        }),
        vscode.commands.registerCommand('copilot-native-enhanced.toggleMode', () => {
            vscode.window.showInformationMessage("Toggle mode functionality to be implemented.");
        }),
        vscode.commands.registerCommand('copilot-native-enhanced.showStatus', () => {
            vscode.window.showInformationMessage("Copilot Native Enhanced is active.");
        }),
        vscode.commands.registerCommand('copilot-native-enhanced.fastModel', () => {
            vscode.window.showInformationMessage("Fast model selected.");
        }),
        vscode.commands.registerCommand('copilot-native-enhanced.smartModel', () => {
            vscode.window.showInformationMessage("Smart model selected.");
        })
    );

    context.subscriptions.push(provider);
    
    console.log('✅ Copilot Native Enhanced activated!');
}

export function deactivate() {
    console.log('⚫️ Deactivating Copilot Native Enhanced...');
}
