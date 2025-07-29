import * as vscode from 'vscode';
import { MCPClient, ModelInfo, ModelSelectionRequest } from '../mcp/client';
import { Logger } from '../utils/logging';

export interface ChatCommand {
    name: string;
    description: string;
    handler: (request: vscode.ChatRequest, context: vscode.ChatContext, stream: vscode.ChatResponseStream, token: vscode.CancellationToken) => Promise<void>;
}

export class ModelsChatParticipant {
    private commands: Map<string, ChatCommand> = new Map();

    constructor(
        private mcpClient: MCPClient,
        private logger: Logger
    ) {
        this.registerCommands();
    }

    private registerCommands(): void {
        this.commands.set('inference', {
            name: 'inference',
            description: 'Run inference with a selected model',
            handler: this.handleInference.bind(this)
        });

        this.commands.set('compare', {
            name: 'compare',
            description: 'Compare responses from multiple models',
            handler: this.handleCompare.bind(this)
        });

        this.commands.set('rate', {
            name: 'rate',
            description: 'Rate a model based on your experience',
            handler: this.handleRate.bind(this)
        });

        this.commands.set('configure', {
            name: 'configure',
            description: 'Configure multimodal systems and pipelines',
            handler: this.handleConfigure.bind(this)
        });

        this.commands.set('analyze-image', {
            name: 'analyze-image',
            description: 'Analyze images using vision-capable models',
            handler: this.handleAnalyzeImage.bind(this)
        });

        this.commands.set('help', {
            name: 'help',
            description: 'Show available commands and help',
            handler: this.handleHelp.bind(this)
        });
    }

    async handleChatRequest(
        request: vscode.ChatRequest,
        context: vscode.ChatContext,
        stream: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        try {
            // Parse the command from the request
            const command = request.command || 'inference';
            const handler = this.commands.get(command);

            if (!handler) {
                stream.markdown(`❌ Unknown command: \`${command}\`. Use \`@models help\` to see available commands.`);
                return;
            }

            this.logger.info(`Handling chat command: ${command}`, { prompt: request.prompt });
            await handler.handler(request, context, stream, token);

        } catch (error) {
            this.logger.error('Error handling chat request', error);
            stream.markdown(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private async handleInference(
        request: vscode.ChatRequest,
        context: vscode.ChatContext,
        stream: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        const prompt = request.prompt.trim();
        
        if (!prompt) {
            stream.markdown('Please provide a prompt for inference. Example: `@models inference "Explain quantum computing"`');
            return;
        }

        stream.progress('Selecting optimal model...');

        // Select the best model for this task
        const selectionRequest: ModelSelectionRequest = {
            task: 'text_generation',
            context: prompt
        };

        try {
            const selection = await this.mcpClient.selectModel(selectionRequest);
            
            if (selection.recommended.length === 0) {
                stream.markdown('❌ No suitable models found for this task.');
                return;
            }

            const model = selection.recommended[0];
            stream.progress(`Using ${model.name}...`);

            // Run inference
            const inferenceRequest = {
                modelId: model.id,
                messages: [
                    { role: 'user' as const, content: prompt }
                ]
            };

            const response = await this.mcpClient.inference(inferenceRequest);

            // Display results
            stream.markdown(`## 🤖 Model: ${model.name}\n\n`);
            stream.markdown(`**Provider:** ${model.provider}\n`);
            stream.markdown(`**Selection Reasoning:** ${selection.reasoning}\n\n`);
            stream.markdown(`### Response:\n\n${response.content}\n\n`);
            
            if (response.usage) {
                stream.markdown(`**Usage:** ${response.usage.totalTokens} tokens (${response.usage.promptTokens} prompt + ${response.usage.completionTokens} completion)\n`);
            }

        } catch (error) {
            stream.markdown(`❌ Inference failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private async handleCompare(
        request: vscode.ChatRequest,
        context: vscode.ChatContext,
        stream: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        const prompt = request.prompt.trim();
        
        if (!prompt) {
            stream.markdown('Please provide a prompt for comparison. Example: `@models compare "Explain machine learning"`');
            return;
        }

        stream.progress('Selecting models for comparison...');

        try {
            // Get multiple model recommendations
            const selectionRequest: ModelSelectionRequest = {
                task: 'text_generation',
                context: prompt
            };

            const selection = await this.mcpClient.selectModel(selectionRequest);
            const modelsToCompare = [...selection.recommended.slice(0, 3), ...selection.alternatives.slice(0, 2)];

            if (modelsToCompare.length < 2) {
                stream.markdown('❌ Need at least 2 models for comparison.');
                return;
            }

            stream.progress(`Comparing ${modelsToCompare.length} models...`);

            const results = await this.mcpClient.compareModels(
                'text_generation',
                modelsToCompare.map(m => m.id),
                prompt
            );

            // Display comparison results
            stream.markdown(`## 🔍 Model Comparison Results\n\n`);
            stream.markdown(`**Prompt:** "${prompt}"\n\n`);

            for (const result of results.comparisons) {
                const model = modelsToCompare.find(m => m.id === result.modelId);
                stream.markdown(`### ${model?.name || result.modelId}\n`);
                stream.markdown(`**Provider:** ${model?.provider}\n`);
                stream.markdown(`**Response:** ${result.response}\n`);
                stream.markdown(`**Performance:** ${result.latency}ms, ${result.tokens} tokens\n\n`);
            }

            if (results.recommendation) {
                stream.markdown(`### 🏆 Recommended: ${results.recommendation.model}\n`);
                stream.markdown(`**Reason:** ${results.recommendation.reason}\n`);
            }

        } catch (error) {
            stream.markdown(`❌ Comparison failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private async handleRate(
        request: vscode.ChatRequest,
        context: vscode.ChatContext,
        stream: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        // Parse rating command: "rate gpt-4o 5 Great for coding tasks"
        const parts = request.prompt.trim().split(' ');
        
        if (parts.length < 2) {
            stream.markdown('Usage: `@models rate <model-id> <rating-1-5> [feedback]`\n\nExample: `@models rate gpt-4o 5 Excellent for code generation`');
            return;
        }

        const modelId = parts[0];
        const rating = parseInt(parts[1]);
        const feedback = parts.slice(2).join(' ');

        if (isNaN(rating) || rating < 1 || rating > 5) {
            stream.markdown('❌ Rating must be a number between 1 and 5.');
            return;
        }

        try {
            await this.mcpClient.rateModel(modelId, rating, feedback);
            stream.markdown(`✅ Successfully rated ${modelId} with ${rating} stars!`);
            
            if (feedback) {
                stream.markdown(`**Feedback:** "${feedback}"`);
            }

            // Show current ratings for this model
            const ratings = await this.mcpClient.getModelRatings(modelId);
            if (ratings) {
                stream.markdown(`\n**Current Rating:** ${ratings.averageRating?.toFixed(1)}/5 (${ratings.totalRatings} ratings)`);
            }

        } catch (error) {
            stream.markdown(`❌ Failed to rate model: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private async handleConfigure(
        request: vscode.ChatRequest,
        context: vscode.ChatContext,
        stream: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        stream.markdown('## 🔧 Configuration Management\n\n');
        stream.markdown('Configuration features are coming soon! This will include:\n\n');
        stream.markdown('- **Pipeline Builder**: Create custom AI workflows\n');
        stream.markdown('- **System Configuration**: Set up multimodal systems\n');
        stream.markdown('- **Template Management**: Save and share configurations\n');
        stream.markdown('- **Validation Tools**: Test your configurations\n\n');
        stream.markdown('For now, use the command palette (`Ctrl+Shift+P`) and search for "Models MCP" to configure the extension.');
    }

    private async handleAnalyzeImage(
        request: vscode.ChatRequest,
        context: vscode.ChatContext,
        stream: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        // For now, just show instructions since image upload is complex
        stream.markdown('## 📸 Image Analysis\n\n');
        stream.markdown('Image analysis features are coming soon! This will include:\n\n');
        stream.markdown('- **Upload & Analyze**: Drag and drop images for analysis\n');
        stream.markdown('- **Multi-Model Vision**: Compare vision models\n');
        stream.markdown('- **OCR & Text Extraction**: Extract text from images\n');
        stream.markdown('- **Object Detection**: Identify objects and people\n');
        stream.markdown('- **Code Generation**: Generate code from UI mockups\n\n');
        stream.markdown('For now, you can use vision-capable models in the regular inference command by describing your image.');
    }

    private async handleHelp(
        request: vscode.ChatRequest,
        context: vscode.ChatContext,
        stream: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        stream.markdown('## 🤖 Models MCP Copilot Commands\n\n');
        
        for (const [name, command] of this.commands) {
            stream.markdown(`### \`@models ${name}\`\n`);
            stream.markdown(`${command.description}\n\n`);
        }

        stream.markdown('## 📖 Examples\n\n');
        stream.markdown('- `@models inference "Write a Python function to calculate fibonacci"`\n');
        stream.markdown('- `@models compare "Explain quantum computing in simple terms"`\n');
        stream.markdown('- `@models rate gpt-4o 5 Excellent for coding tasks`\n\n');
        
        stream.markdown('## ⚙️ Configuration\n\n');
        stream.markdown('Use `Ctrl+Shift+P` → "Models MCP: Configure" to set up the extension.\n');
    }

    async provideFollowups(
        result: vscode.ChatResult,
        context: vscode.ChatContext,
        token: vscode.CancellationToken
    ): Promise<vscode.ChatFollowup[]> {
        const followups: vscode.ChatFollowup[] = [];

        // Add relevant follow-ups based on the last command
        if (context.history.length > 0) {
            const lastMessage = context.history[context.history.length - 1];
            
            if (lastMessage instanceof vscode.ChatRequestTurn) {
                const command = lastMessage.command;
                
                switch (command) {
                    case 'inference':
                        followups.push(
                            { prompt: '@models compare with the same prompt', label: '🔍 Compare with other models' },
                            { prompt: '@models rate', label: '⭐ Rate this response' }
                        );
                        break;
                    case 'compare':
                        followups.push(
                            { prompt: '@models rate', label: '⭐ Rate the best model' }
                        );
                        break;
                    default:
                        followups.push(
                            { prompt: '@models help', label: '❓ Show all commands' }
                        );
                        break;
                }
            }
        }

        // Always add some general follow-ups
        followups.push(
            { prompt: '@models inference', label: '🤖 Run inference' },
            { prompt: '@models compare', label: '🔍 Compare models' }
        );

        return followups;
    }
}
