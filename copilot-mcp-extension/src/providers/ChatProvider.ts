import * as vscode from 'vscode';
import { AIModelManager } from '../core/AIModelManager';
import { AgentManager } from '../core/AgentManager';
import { BehaviorModelEngine } from '../core/BehaviorModelEngine';
import { MCPManager } from '../core/MCPManager';

export class ChatProvider implements vscode.ChatParticipant {
    public readonly id = 'copilot-mcp-enhanced';
    public readonly requestHandler: (request: vscode.ChatRequest, context: vscode.ChatContext, response: vscode.ChatResponseStream, token: vscode.CancellationToken) => Promise<void>;
    public readonly onDidReceiveFeedback = new vscode.EventEmitter<vscode.ChatResultFeedback>().event;

    private context: vscode.ExtensionContext;
    private mcpManager: MCPManager;
    private aiModelManager: AIModelManager;
    private agentManager: AgentManager;
    private behaviorEngine: BehaviorModelEngine;
    private conversationHistory: Map<string, any[]> = new Map();
    private disposables: vscode.Disposable[] = [];

    constructor(
        context: vscode.ExtensionContext,
        mcpManager: MCPManager,
        aiModelManager: AIModelManager,
        agentManager: AgentManager,
        behaviorEngine: BehaviorModelEngine
    ) {
        this.context = context;
        this.mcpManager = mcpManager;
        this.aiModelManager = aiModelManager;
        this.agentManager = agentManager;
        this.behaviorEngine = behaviorEngine;

        // Bind the request handler
        this.requestHandler = this.handleChatRequest.bind(this);
    }

    dispose(): void {
        this.disposables.forEach(d => d.dispose());
        this.disposables = [];
    }

    private async handleSpecialCommand(
        command: string,
        request: vscode.ChatRequest,
        response: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        switch (command) {
            case 'model':
                await this.handleModelCommand(request, response, token);
                break;
            case 'agent':
                await this.handleAgentCommand(request, response, token);
                break;
            case 'compare':
                await this.handleCompareCommand(request, response, token);
                break;
            case 'search':
                await this.handleSearchCommand(request, response, token);
                break;
            case 'analyze':
                await this.handleAnalyzeCommand(request, response, token);
                break;
            default:
                response.markdown(`❌ Unknown command: \`/${command}\``);
        }
    }

    async handleChatRequest(
        request: vscode.ChatRequest,
        context: vscode.ChatContext,
        response: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        const startTime = Date.now();

        try {
            // Handle special commands first
            const command = request.command;
            if (command) {
                await this.handleSpecialCommand(command, request, response, token);
                return;
            }

            // Extract user message
            const userMessage = request.prompt;
            const conversationId = this.getConversationId(context);

            // Get conversation history
            const history = this.getConversationHistory(conversationId);

            // Build enhanced context
            const enhancedContext = await this.buildEnhancedContext(request, context, history);

            // Analyze context using behavior engine
            const contextAnalysis = await this.behaviorEngine.analyzeContext({
                prompt: userMessage,
                context: enhancedContext,
                history: history
            });

            // Make behavioral decision
            const decision = await this.behaviorEngine.makeDecision({
                prompt: userMessage,
                type: 'chat'
            }, contextAnalysis);

            // Show thinking process
            await this.showThinkingProcess(response, decision, contextAnalysis);

            // Generate response
            const chatResponse = await this.generateChatResponse(
                userMessage,
                enhancedContext,
                decision,
                token
            );

            if (token.isCancellationRequested) {
                return;
            }

            // Stream the response
            await this.streamResponse(response, chatResponse, decision);

            // Add follow-up actions
            await this.addFollowUpActions(response, chatResponse, decision);

            // Record conversation
            this.recordConversation(conversationId, userMessage, chatResponse, decision);

            const processingTime = Date.now() - startTime;
            console.log(`Chat response generated in ${processingTime}ms`);

        } catch (error) {
            console.error('Chat request failed:', error);
            response.markdown(`❌ **Error**: ${error}\n\nTrying fallback response...`);

            // Try fallback response
            await this.generateFallbackResponse(response, request.prompt);
        }
    }

    private async buildEnhancedContext(
        request: vscode.ChatRequest,
        context: vscode.ChatContext,
        history: any[]
    ): Promise<any> {
        const workspaceContext = await this.getWorkspaceContext();
        const activeEditorContext = this.getActiveEditorContext();
        const gitContext = await this.getGitContext();

        return {
            workspace: workspaceContext,
            activeEditor: activeEditorContext,
            git: gitContext,
            history: history.slice(-5), // Last 5 messages
            selectedText: this.getSelectedText(),
            openFiles: this.getOpenFiles(),
            diagnostics: await this.getDiagnostics(),
            timestamp: new Date().toISOString()
        };
    }

    private async showThinkingProcess(
        response: vscode.ChatResponseStream,
        decision: any,
        contextAnalysis: any
    ): Promise<void> {
        response.markdown(`🤔 **Thinking Process:**\n`);

        if (decision.selectedAgent) {
            response.markdown(`- 🤖 Selected Agent: **${decision.selectedAgent.name}**\n`);
        }

        if (decision.selectedModel) {
            response.markdown(`- 🧠 Using Model: **${decision.selectedModel}**\n`);
        }

        if (decision.pattern) {
            response.markdown(`- 📋 Applied Pattern: **${decision.pattern.name}**\n`);
        }

        response.markdown(`- 🎯 Confidence: **${Math.round(decision.confidence * 100)}%**\n`);
        response.markdown(`- 📊 Context: ${contextAnalysis.taskType} | ${contextAnalysis.fileType}\n\n`);
    }

    private async generateChatResponse(
        message: string,
        context: any,
        decision: any,
        token: vscode.CancellationToken
    ): Promise<string> {
        // Try MCP servers first
        const mcpResponse = await this.tryMCPChatResponse(message, context, decision, token);
        if (mcpResponse) {
            return mcpResponse;
        }

        // Fallback to AI models
        return this.tryAIModelChatResponse(message, context, decision, token);
    }

    private async tryMCPChatResponse(
        message: string,
        context: any,
        decision: any,
        token: vscode.CancellationToken
    ): Promise<string | null> {
        const runningServers = this.mcpManager.getRunningServers();

        for (const server of runningServers) {
            if (token.isCancellationRequested) break;

            try {
                if (server.client) {
                    const response = await server.client.processRequest({
                        type: 'chat',
                        params: {
                            message: message,
                            context: context,
                            agent: decision.selectedAgent?.name,
                            model: decision.selectedModel
                        }
                    });

                    if (response && response.result) {
                        return response.result.content || response.result;
                    }
                }
            } catch (error) {
                console.warn(`MCP server ${server.id} chat failed:`, error);
            }
        }

        return null;
    }

    private async tryAIModelChatResponse(
        message: string,
        context: any,
        decision: any,
        token: vscode.CancellationToken
    ): Promise<string> {
        const agent = decision.selectedAgent || this.agentManager.getActiveAgent();
        const model = decision.selectedModel || agent?.model || this.aiModelManager.getActiveModel()?.id;

        if (!model) {
            throw new Error('No model available for chat');
        }

        // Build enhanced system prompt
        const systemPrompt = this.buildEnhancedSystemPrompt(agent, context);

        // Build enhanced user prompt
        const enhancedPrompt = this.buildEnhancedUserPrompt(message, context);

        try {
            const response = await this.aiModelManager.generateResponse(
                model,
                enhancedPrompt,
                {
                    systemPrompt,
                    temperature: decision.adjustedParameters?.temperature || agent?.temperature || 0.7,
                    maxTokens: decision.adjustedParameters?.maxTokens || 2000
                },
                token
            );

            return response;

        } catch (error) {
            console.error('AI model chat failed:', error);
            throw error;
        }
    }

    private buildEnhancedSystemPrompt(agent: any, context: any): string {
        const basePrompt = agent?.systemPrompt || `You are a helpful AI assistant specialized in software development.`;

        let enhancedPrompt = basePrompt + '\n\n';

        // Add context-specific instructions
        if (context.activeEditor) {
            enhancedPrompt += `Current file: ${context.activeEditor.fileName} (${context.activeEditor.language})\n`;
        }

        if (context.workspace) {
            enhancedPrompt += `Workspace: ${context.workspace.name} (${context.workspace.type})\n`;
        }

        if (context.selectedText) {
            enhancedPrompt += `User has selected text in the editor.\n`;
        }

        if (context.diagnostics && context.diagnostics.length > 0) {
            enhancedPrompt += `There are ${context.diagnostics.length} diagnostic issues in the current file.\n`;
        }

        enhancedPrompt += `\nInstructions:
- Provide helpful, accurate, and contextual responses
- When discussing code, use appropriate syntax highlighting
- If suggesting code changes, explain the reasoning
- Be concise but thorough
- Ask clarifying questions when needed
- Use emojis sparingly but effectively for better UX`;

        return enhancedPrompt;
    }

    private buildEnhancedUserPrompt(message: string, context: any): string {
        let prompt = message;

        // Add relevant context
        if (context.selectedText) {
            prompt += `\n\nSelected code:\n\`\`\`${context.activeEditor?.language || ''}\n${context.selectedText}\n\`\`\``;
        }

        if (context.activeEditor && !context.selectedText) {
            // Add current file context
            const currentLine = context.activeEditor.currentLine;
            if (currentLine) {
                prompt += `\n\nCurrent line: \`${currentLine}\``;
            }
        }

        if (context.diagnostics && context.diagnostics.length > 0) {
            prompt += `\n\nCurrent issues:\n`;
            context.diagnostics.slice(0, 3).forEach((diag: any, index: number) => {
                prompt += `${index + 1}. ${diag.message} (Line ${diag.line})\n`;
            });

            if (context.diagnostics.length > 3) {
                prompt += `... and ${context.diagnostics.length - 3} more issues\n`;
            }
        }

        return prompt;
    }

    private async streamResponse(
        response: vscode.ChatResponseStream,
        content: string,
        decision: any
    ): Promise<void> {
        // Add response header
        response.markdown(`💬 **Response** (${decision.selectedAgent?.name || 'Default Agent'}):\n\n`);

        // Stream the content
        const words = content.split(' ');
        const chunkSize = 5; // Words per chunk

        for (let i = 0; i < words.length; i += chunkSize) {
            const chunk = words.slice(i, i + chunkSize).join(' ');
            response.markdown(chunk + ' ');

            // Small delay for streaming effect
            await new Promise(resolve => setTimeout(resolve, 50));
        }

        response.markdown('\n\n');
    }

    private async addFollowUpActions(
        response: vscode.ChatResponseStream,
        content: string,
        decision: any
    ): Promise<void> {
        response.markdown(`---\n\n**Quick Actions:**\n\n`);

        // Add agent selection button
        response.button({
            command: 'copilot-mcp.selectAgent',
            title: `🤖 Switch Agent (Current: ${decision.selectedAgent?.name || 'Default'})`,
            arguments: []
        });

        // Add model selection button
        response.button({
            command: 'copilot-mcp.selectModel',
            title: `🧠 Switch Model (Current: ${decision.selectedModel || 'Default'})`,
            arguments: []
        });

        // Add feedback buttons
        response.button({
            command: 'copilot-mcp.provideFeedback',
            title: `👍 Good Response`,
            arguments: [decision, true]
        });

        response.button({
            command: 'copilot-mcp.provideFeedback',
            title: `👎 Poor Response`,
            arguments: [decision, false]
        });

        // Context-specific actions
        if (content.includes('```')) {
            response.button({
                command: 'copilot-mcp.applyCodeSuggestion',
                title: `📝 Apply Code Changes`,
                arguments: [content]
            });
        }

        if (decision.selectedAgent?.id === 'code-reviewer') {
            response.button({
                command: 'copilot-mcp.createIssue',
                title: `🐛 Create Issue`,
                arguments: [content]
            });
        }
    }

    private async generateFallbackResponse(
        response: vscode.ChatResponseStream,
        message: string
    ): Promise<void> {
        const fallbackResponses = [
            "I understand you're asking about code. Let me try a different approach...",
            "Let me help you with that. Could you provide more context?",
            "I'm having trouble with my enhanced features. Let me give you a basic response...",
            "While my advanced features are temporarily unavailable, I can still help..."
        ];

        const fallback = fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
        response.markdown(`🔄 ${fallback}\n\n`);

        // Basic analysis of the message
        if (message.toLowerCase().includes('error') || message.toLowerCase().includes('bug')) {
            response.markdown(`It looks like you're dealing with an error. Here are some general debugging steps:
1. Check the error message carefully
2. Look for typos in variable names
3. Verify all imports and dependencies
4. Check the console for additional details
5. Try adding console.log statements to trace execution`);
        } else if (message.toLowerCase().includes('how to') || message.toLowerCase().includes('how do')) {
            response.markdown(`For "how to" questions, I'd recommend:
1. Breaking down the problem into smaller steps
2. Checking the official documentation
3. Looking for code examples online
4. Starting with a minimal working example`);
        } else {
            response.markdown(`I'd be happy to help! Could you provide more details about what you're trying to accomplish?`);
        }
    }

    private getConversationId(context: vscode.ChatContext): string {
        // Generate a stable conversation ID
        return `chat-${Date.now()}`;
    }

    private getConversationHistory(conversationId: string): any[] {
        return this.conversationHistory.get(conversationId) || [];
    }

    private recordConversation(
        conversationId: string,
        userMessage: string,
        response: string,
        decision: any
    ): void {
        if (!this.conversationHistory.has(conversationId)) {
            this.conversationHistory.set(conversationId, []);
        }

        const history = this.conversationHistory.get(conversationId)!;
        history.push({
            timestamp: new Date().toISOString(),
            user: userMessage,
            assistant: response,
            agent: decision.selectedAgent?.name,
            model: decision.selectedModel,
            confidence: decision.confidence
        });

        // Keep only last 20 messages
        if (history.length > 20) {
            history.splice(0, history.length - 20);
        }
    }

    private async getWorkspaceContext(): Promise<any> {
        const workspaces = vscode.workspace.workspaceFolders;
        if (!workspaces || workspaces.length === 0) {
            return null;
        }

        const workspace = workspaces[0];

        try {
            // Detect project type
            const packageJson = await vscode.workspace.findFiles('**/package.json', '**/node_modules/**', 1);
            const requirementsTxt = await vscode.workspace.findFiles('**/requirements.txt', null, 1);
            const pomXml = await vscode.workspace.findFiles('**/pom.xml', null, 1);

            let type = 'unknown';
            if (packageJson.length > 0) type = 'node';
            else if (requirementsTxt.length > 0) type = 'python';
            else if (pomXml.length > 0) type = 'java';

            return {
                name: workspace.name,
                path: workspace.uri.fsPath,
                type: type
            };
        } catch {
            return {
                name: workspace.name,
                path: workspace.uri.fsPath,
                type: 'unknown'
            };
        }
    }

    private getActiveEditorContext(): any {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return null;

        const position = editor.selection.active;
        const line = editor.document.lineAt(position.line);

        return {
            fileName: editor.document.fileName,
            language: editor.document.languageId,
            currentLine: line.text,
            lineNumber: position.line + 1,
            character: position.character,
            hasSelection: !editor.selection.isEmpty
        };
    }

    // Special command handlers
    private async handleModelCommand(
        request: vscode.ChatRequest,
        response: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        const models = this.aiModelManager.getAvailableModels();
        const activeModel = this.aiModelManager.getActiveModel();

        if (request.prompt.trim()) {
            // Try to switch to specified model
            const modelName = request.prompt.trim().toLowerCase();
            const targetModel = models.find(m =>
                m.name.toLowerCase().includes(modelName) ||
                m.id.toLowerCase().includes(modelName)
            );

            if (targetModel) {
                this.aiModelManager.setActiveModel(targetModel.id);
                response.markdown(`✅ Switched to model: **${targetModel.name}**`);
            } else {
                response.markdown(`❌ Model "${modelName}" not found. Available models:\n${models.map(m => `- ${m.name}`).join('\n')}`);
            }
        } else {
            // List available models
            response.markdown(`🤖 **Available Models:**\n\n${models.map(m =>
                `${m.id === activeModel?.id ? '✅' : '○'} **${m.name}** (${m.provider})`
            ).join('\n')}\n\n💡 Use \`@mcp /model <name>\` to switch models.`);
        }
    }

    private async handleAgentCommand(
        request: vscode.ChatRequest,
        response: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        const agents = this.agentManager.getAvailableAgents();
        const activeAgent = this.agentManager.getActiveAgent();

        if (request.prompt.trim()) {
            // Try to switch to specified agent
            const agentName = request.prompt.trim().toLowerCase();
            const targetAgent = agents.find(a =>
                a.name.toLowerCase().includes(agentName) ||
                a.id.toLowerCase().includes(agentName)
            );

            if (targetAgent) {
                this.agentManager.setActiveAgent(targetAgent.id);
                response.markdown(`✅ Switched to agent: **${targetAgent.name}**\n\n📝 ${targetAgent.description}`);
            } else {
                response.markdown(`❌ Agent "${agentName}" not found. Available agents:\n${agents.map(a => `- ${a.name}`).join('\n')}`);
            }
        } else {
            // List available agents
            response.markdown(`👥 **Available Agents:**\n\n${agents.map(a =>
                `${a.id === activeAgent?.id ? '✅' : '○'} **${a.name}**\n   ${a.description || 'No description'}`
            ).join('\n\n')}\n\n💡 Use \`@mcp /agent <name>\` to switch agents.`);
        }
    }

    private async handleCompareCommand(
        request: vscode.ChatRequest,
        response: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        const prompt = request.prompt.trim();
        if (!prompt) {
            response.markdown('❌ Please provide a prompt to compare models. Example: `@mcp /compare Explain quantum computing`');
            return;
        }

        response.markdown('🔄 Comparing responses from multiple models...\n\n');

        const models = this.aiModelManager.getAvailableModels().slice(0, 3); // Compare top 3 models
        const comparisons = [];

        for (const model of models) {
            try {
                response.markdown(`**${model.name}:**\n`);
                const modelResponse = await this.generateResponse(prompt, model.id);
                response.markdown(`${modelResponse}\n\n---\n\n`);
                comparisons.push({ model: model.name, response: modelResponse });
            } catch (error) {
                response.markdown(`❌ Error with ${model.name}: ${error}\n\n---\n\n`);
            }
        }
    }

    private async handleSearchCommand(
        request: vscode.ChatRequest,
        response: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        const query = request.prompt.trim();
        if (!query) {
            response.markdown('❌ Please provide a search query. Example: `@mcp /search authentication patterns`');
            return;
        }

        response.markdown(`🔍 Performing semantic search for: "${query}"\n\n`);

        try {
            // This would integrate with your semantic search functionality
            response.markdown('🚧 Semantic search functionality coming soon...');
        } catch (error) {
            response.markdown(`❌ Search error: ${error}`);
        }
    }

    private async handleAnalyzeCommand(
        request: vscode.ChatRequest,
        response: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        response.markdown('🔬 Performing deep code analysis...\n\n');

        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            response.markdown('❌ No active editor found. Please open a file to analyze.');
            return;
        }

        const document = editor.document;
        const selectedText = document.getText(editor.selection);
        const codeToAnalyze = selectedText || document.getText();

        if (!codeToAnalyze.trim()) {
            response.markdown('❌ No code found to analyze.');
            return;
        }

        try {
            const analysis = await this.generateResponse(
                `Perform a comprehensive code analysis of the following ${document.languageId} code. Include:\n1. Code quality assessment\n2. Potential issues or bugs\n3. Performance considerations\n4. Security vulnerabilities\n5. Suggestions for improvement\n\nCode:\n\`\`\`${document.languageId}\n${codeToAnalyze}\n\`\`\``,
                this.aiModelManager.getActiveModel()?.id || 'github-gpt-4o'
            );

            response.markdown(analysis);
        } catch (error) {
            response.markdown(`❌ Analysis error: ${error}`);
        }
    }

    private async generateResponse(prompt: string, modelId: string): Promise<string> {
        // This should integrate with your existing response generation logic
        // For now, return a placeholder
        return `Response from ${modelId}: ${prompt} (placeholder - integrate with existing logic)`;
    }

    private async handleGeneralRequest(
        request: vscode.ChatRequest,
        response: vscode.ChatResponseStream,
        token: vscode.CancellationToken
    ): Promise<void> {
        const activeModel = this.aiModelManager.getActiveModel();
        const activeAgent = this.agentManager.getActiveAgent();

        if (!activeModel) {
            response.markdown('❌ No model selected. Use `@mcp /model` to see available models.');
            return;
        }

        try {
            response.markdown(`🤖 **${activeModel.name}** ${activeAgent ? `(${activeAgent.name})` : ''}\n\n`);

            let enhancedPrompt = request.prompt;

            // Add agent context if available
            if (activeAgent && activeAgent.systemPrompt) {
                enhancedPrompt = `${activeAgent.systemPrompt}\n\nUser: ${request.prompt}`;
            }

            // Add context from variables
            if (request.references && request.references.length > 0) {
                response.markdown('📎 Using context from references...\n\n');
            }

            const aiResponse = await this.generateResponse(enhancedPrompt, activeModel.id);
            response.markdown(aiResponse);

        } catch (error) {
            response.markdown(`❌ Error generating response: ${error}`);
        }
    }

    private async getGitContext(): Promise<any> {
        try {
            const gitExtension = vscode.extensions.getExtension('vscode.git')?.exports;
            if (!gitExtension) return null;

            const repo = gitExtension.getRepository(vscode.workspace.workspaceFolders?.[0]?.uri);
            if (!repo) return null;

            return {
                branch: repo.state.HEAD?.name,
                hasChanges: repo.state.workingTreeChanges.length > 0,
                changedFiles: repo.state.workingTreeChanges.length
            };
        } catch {
            return null;
        }
    }

    private getSelectedText(): string | null {
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.selection.isEmpty) return null;

        return editor.document.getText(editor.selection);
    }

    private getOpenFiles(): string[] {
        return vscode.workspace.textDocuments
            .filter(doc => !doc.isUntitled)
            .map(doc => doc.fileName);
    }

    private async getDiagnostics(): Promise<any[]> {
        const editor = vscode.window.activeTextEditor;
        if (!editor) return [];

        const diagnostics = vscode.languages.getDiagnostics(editor.document.uri);
        return diagnostics.map(diag => ({
            message: diag.message,
            severity: diag.severity,
            line: diag.range.start.line + 1,
            character: diag.range.start.character
        }));
    }
}
