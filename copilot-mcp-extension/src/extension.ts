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
        this.agentManager = new AgentManager(context, this.modelManager);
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
            const model = this.modelManager.getActiveModel();
            const agent = this.agentManager.getActiveAgent();
            
            if (!model) {
                stream.markdown("⚠️ No AI model selected. Please use `/model` command to select one.");
                return {};
            }
            
            if (!agent) {
                stream.markdown("⚠️ No agent selected. Please use `/agent` command to select one.");
                return {};
            }
            
            this.log(`Using model: ${model.name}, agent: ${agent.name}`);

            stream.progress(`Thinking with ${model.name}...`);

            const systemPrompt = agent.systemPrompt || 'You are a helpful AI assistant.';
            
            // Generate response using the model manager
            const response = await this.modelManager.generateResponse(
                model.id,
                request.prompt,
                {
                    systemPrompt,
                    temperature: model.temperature,
                    maxTokens: model.maxTokens
                }
            );

            stream.markdown(response);
            
            this.log('Response generated successfully.');

        } catch (error: any) {
            this.log(`Error: ${error.message}`);
            stream.markdown(`Sorry, I encountered an error: ${error.message}`);
        }

        return {};
    }

    private async handleModelCommand(stream: vscode.ChatResponseStream): Promise<void> {
        const models = this.modelManager.getAvailableModels();
        if (models.length === 0) {
            stream.markdown("No AI models available. Please configure some models first.");
            return;
        }

        const items = models.map(model => ({
            label: model.name,
            description: `${model.provider} - ${model.model}`,
            detail: model.id
        }));

        const selected = await vscode.window.showQuickPick(items, {
            placeHolder: 'Select an AI model'
        });

        if (selected) {
            this.modelManager.setActiveModel(selected.detail);
            stream.markdown(`Switched to model: **${selected.label}**`);
        } else {
            stream.markdown("Model selection cancelled.");
        }
    }

    private async handleAgentCommand(stream: vscode.ChatResponseStream): Promise<void> {
        const agents = this.agentManager.getAvailableAgents();
        if (agents.length === 0) {
            stream.markdown("No agents available. Please configure some agents first.");
            return;
        }

        const items = agents.map(agent => ({
            label: agent.name,
            description: agent.description || '',
            detail: agent.id
        }));

        const selected = await vscode.window.showQuickPick(items, {
            placeHolder: 'Select an agent'
        });

        if (selected) {
            this.agentManager.setActiveAgent(selected.detail);
            stream.markdown(`Switched to agent: **${selected.label}**`);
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
            const models = participant['modelManager'].getAvailableModels();
            if (models.length === 0) {
                vscode.window.showWarningMessage("No AI models available. Please configure some models first.");
                return;
            }

            const items = models.map(model => ({
                label: model.name,
                description: `${model.provider} - ${model.model}`,
                detail: model.id
            }));

            const selected = await vscode.window.showQuickPick(items, {
                placeHolder: 'Select an AI model'
            });

            if (selected) {
                participant['modelManager'].setActiveModel(selected.detail);
                vscode.window.showInformationMessage(`Switched to model: ${selected.label}`);
            }
        }),
        vscode.commands.registerCommand('copilot-native-enhanced.selectAgent', async () => {
            const agents = participant['agentManager'].getAvailableAgents();
            if (agents.length === 0) {
                vscode.window.showWarningMessage("No agents available. Please configure some agents first.");
                return;
            }

            const items = agents.map(agent => ({
                label: agent.name,
                description: agent.description || '',
                detail: agent.id
            }));

            const selected = await vscode.window.showQuickPick(items, {
                placeHolder: 'Select an agent'
            });

            if (selected) {
                participant['agentManager'].setActiveAgent(selected.detail);
                vscode.window.showInformationMessage(`Switched to agent: ${selected.label}`);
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
