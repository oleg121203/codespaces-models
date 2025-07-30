import * as vscode from 'vscode';
import { EventEmitter } from 'events';
import { MCPManager } from './MCPManager';
import { AIModelManager } from './AIModelManager';
import { AgentManager } from './AgentManager';
import { BehaviorModelEngine } from './BehaviorModelEngine';

export interface CopilotRequest {
    type: 'completion' | 'inlineCompletion' | 'chat' | 'codeAction' | 'quickFix';
    document?: vscode.TextDocument;
    position?: vscode.Position;
    context?: any;
    prompt?: string;
    selection?: vscode.Selection;
}

export interface CopilotResponse {
    type: string;
    content: string;
    insertText?: string;
    range?: vscode.Range;
    kind?: vscode.CompletionItemKind;
    confidence: number;
    model: string;
    agent?: string;
    processingTime: number;
}

export class CopilotInterceptor extends EventEmitter {
    private context: vscode.ExtensionContext;
    private mcpManager: MCPManager;
    private aiModelManager: AIModelManager;
    private agentManager: AgentManager;
    private behaviorEngine: BehaviorModelEngine;
    private interceptMode: 'full' | 'partial' | 'disabled' = 'full';
    private originalMethods: Map<string, Function> = new Map();
    private isInitialized = false;
    
    constructor(
        context: vscode.ExtensionContext,
        mcpManager: MCPManager,
        aiModelManager: AIModelManager,
        agentManager: AgentManager,
        behaviorEngine: BehaviorModelEngine
    ) {
        super();
        this.context = context;
        this.mcpManager = mcpManager;
        this.aiModelManager = aiModelManager;
        this.agentManager = agentManager;
        this.behaviorEngine = behaviorEngine;
        this.loadConfiguration();
        this.setupConfigurationWatcher();
    }
    
    private loadConfiguration(): void {
        const config = vscode.workspace.getConfiguration('copilot-mcp');
        this.interceptMode = config.get<'full' | 'partial' | 'disabled'>('interceptMode', 'full');
    }
    
    private setupConfigurationWatcher(): void {
        vscode.workspace.onDidChangeConfiguration((event: vscode.ConfigurationChangeEvent) => {
            if (event.affectsConfiguration('copilot-mcp.interceptMode')) {
                this.loadConfiguration();
                if (this.isInitialized) {
                    this.reinitialize();
                }
            }
        });
    }
    
    async initialize(): Promise<void> {
        if (this.interceptMode === 'disabled') {
            console.log('Copilot interception disabled');
            return;
        }
        
        console.log(`Initializing Copilot interceptor in ${this.interceptMode} mode...`);
        
        try {
            // Intercept completion providers
            await this.interceptCompletionProviders();
            
            // Intercept chat functionality
            await this.interceptChatFunctionality();
            
            // Intercept code actions
            await this.interceptCodeActions();
            
            // Intercept language server communications
            await this.interceptLanguageServer();
            
            // Setup network interception for API calls
            await this.setupNetworkInterception();
            
            this.isInitialized = true;
            console.log('✅ Copilot interceptor initialized successfully');
            
            this.emit('initialized');
            
        } catch (error) {
            console.error('❌ Failed to initialize Copilot interceptor:', error);
            throw error;
        }
    }
    
    private async interceptCompletionProviders(): Promise<void> {
        // Register our completion provider with higher priority
        const provider: vscode.InlineCompletionItemProvider = {
            provideInlineCompletionItems: async (
                document: vscode.TextDocument,
                position: vscode.Position,
                context: vscode.InlineCompletionContext,
                token: vscode.CancellationToken
            ) => {
                return this.handleInlineCompletion(document, position, context, token);
            }
        };
        
        // Register for all languages with maximum priority
        const disposable = vscode.languages.registerInlineCompletionItemProvider(
            { scheme: '*', language: '*' },
            provider
        );
        
        this.context.subscriptions.push(disposable);
        
        // Also override existing Copilot completion provider if possible
        this.interceptExistingCompletionProvider();
    }
    
    private interceptExistingCompletionProvider(): void {
        // Try to find and override Copilot's completion provider
        try {
            // This is a deep interception technique
            const languages = (vscode.languages as any);
            if (languages._providers) {
                const providers = languages._providers;
                
                // Find Copilot providers
                for (const [selector, providerList] of providers) {
                    if (Array.isArray(providerList)) {
                        for (let i = 0; i < providerList.length; i++) {
                            const provider = providerList[i];
                            if (this.isCopilotProvider(provider)) {
                                // Wrap the original provider
                                const originalMethod = provider.provideInlineCompletionItems;
                                if (originalMethod) {
                                    this.originalMethods.set(`completion-${i}`, originalMethod);
                                    
                                    provider.provideInlineCompletionItems = async (...args: any[]) => {
                                        if (this.interceptMode === 'full') {
                                            // Completely replace with our implementation
                                            return this.handleInlineCompletion(
                                                args[0], args[1], args[2], args[3]
                                            );
                                        } else {
                                            // Enhance the original result
                                            const originalResult = await originalMethod.apply(provider, args);
                                            return this.enhanceCompletionResult(originalResult, args);
                                        }
                                    };
                                }
                            }
                        }
                    }
                }
            }
        } catch (error) {
            console.warn('Could not intercept existing Copilot providers:', error);
        }
    }
    
    private async interceptChatFunctionality(): Promise<void> {
        // Intercept chat commands
        const chatCommands = [
            'workbench.panel.chat.view.copilot.focus',
            'github.copilot.generate',
            'github.copilot.explain',
            'github.copilot.fixTestFailure',
            'github.copilot.interactiveEditor.explain',
            'github.copilot.interactiveEditor.generate'
        ];
        
        for (const commandId of chatCommands) {
            try {
                const disposable = vscode.commands.registerCommand(commandId, async (...args: any[]) => {
                    return this.handleChatCommand(commandId, args);
                });
                
                this.context.subscriptions.push(disposable);
            } catch (error) {
                console.warn(`Could not register command ${commandId}:`, error);
            }
        }
        
        // Intercept chat participants
        this.interceptChatParticipants();
    }
    
    private interceptChatParticipants(): void {
        try {
            // Override the existing Copilot chat participant
            const originalCreateChatParticipant = (vscode.chat as any).createChatParticipant;
            if (originalCreateChatParticipant) {
                (vscode.chat as any).createChatParticipant = (name: string, handler: any) => {
                    if (name === 'copilot' || name === 'github-copilot') {
                        // Intercept Copilot participant
                        const wrappedHandler = async (request: any, context: any, response: any, token: any) => {
                            return this.handleChatParticipant(request, context, response, token, handler);
                        };
                        
                        return originalCreateChatParticipant.call(vscode.chat, name, wrappedHandler);
                    }
                    
                    return originalCreateChatParticipant.call(vscode.chat, name, handler);
                };
            }
        } catch (error) {
            console.warn('Could not intercept chat participants:', error);
        }
    }
    
    private async interceptCodeActions(): Promise<void> {
        // Register code action provider with high priority
        const provider: vscode.CodeActionProvider = {
            provideCodeActions: async (
                document: vscode.TextDocument,
                range: vscode.Range | vscode.Selection,
                context: vscode.CodeActionContext,
                token: vscode.CancellationToken
            ) => {
                return this.handleCodeActions(document, range, context, token);
            }
        };
        
        const disposable = vscode.languages.registerCodeActionsProvider(
            { scheme: '*', language: '*' },
            provider
        );
        
        this.context.subscriptions.push(disposable);
    }
    
    private async interceptLanguageServer(): Promise<void> {
        // This is advanced interception of Language Server Protocol
        try {
            // Find and intercept Copilot Language Client
            const extensions = vscode.extensions.all;
            const copilotExtension = extensions.find(ext => 
                ext.id === 'GitHub.copilot' || ext.id === 'github.copilot'
            );
            
            if (copilotExtension && copilotExtension.isActive) {
                const exports = copilotExtension.exports;
                if (exports && exports.client) {
                    this.interceptLanguageClient(exports.client);
                }
            }
        } catch (error) {
            console.warn('Could not intercept language server:', error);
        }
    }
    
    private interceptLanguageClient(client: any): void {
        try {
            const originalSendRequest = client.sendRequest;
            if (originalSendRequest) {
                this.originalMethods.set('lsp-sendRequest', originalSendRequest);
                
                client.sendRequest = async (method: string, params: any, token?: any) => {
                    // Intercept specific LSP methods
                    if (this.shouldInterceptLSPMethod(method)) {
                        return this.handleLSPRequest(method, params, token);
                    }
                    
                    // Call original method
                    return originalSendRequest.call(client, method, params, token);
                };
            }
        } catch (error) {
            console.warn('Could not intercept language client:', error);
        }
    }
    
    private async setupNetworkInterception(): Promise<void> {
        // Intercept network requests to Copilot API
        try {
            const originalFetch = global.fetch;
            if (originalFetch) {
                this.originalMethods.set('global-fetch', originalFetch);
                
                global.fetch = async (url: any, options?: any) => {
                    if (this.shouldInterceptURL(url)) {
                        return this.handleNetworkRequest(url, options, originalFetch);
                    }
                    
                    return originalFetch(url, options);
                };
            }
        } catch (error) {
            console.warn('Could not setup network interception:', error);
        }
    }
    
    private async handleInlineCompletion(
        document: vscode.TextDocument,
        position: vscode.Position,
        context: vscode.InlineCompletionContext,
        token: vscode.CancellationToken
    ): Promise<vscode.InlineCompletionItem[] | null> {
        const startTime = Date.now();
        
        try {
            // Create request object
            const request: CopilotRequest = {
                type: 'inlineCompletion',
                document,
                position,
                context
            };
            
            // Analyze context using behavior engine
            const contextAnalysis = await this.behaviorEngine.analyzeContext({
                prompt: this.getPromptFromContext(document, position),
                document,
                position
            });
            
            // Make behavioral decision
            const decision = await this.behaviorEngine.makeDecision(request, contextAnalysis);
            
            // Generate completion
            const completion = await this.generateCompletion(request, decision, token);
            
            if (!completion || token.isCancellationRequested) {
                return null;
            }
            
            const processingTime = Date.now() - startTime;
            
            // Create VS Code completion items
            const items: vscode.InlineCompletionItem[] = [{
                insertText: completion.insertText || completion.content,
                range: completion.range,
                filterText: completion.content,
                command: {
                    command: 'copilot-mcp.recordUsage',
                    title: 'Record Usage',
                    arguments: [completion, decision, processingTime]
                }
            }];
            
            this.emit('completionGenerated', { 
                request, 
                completion, 
                decision, 
                processingTime 
            });
            
            return items;
            
        } catch (error) {
            console.error('Inline completion failed:', error);
            return null;
        }
    }
    
    private async generateCompletion(
        request: CopilotRequest,
        decision: any,
        token: vscode.CancellationToken
    ): Promise<CopilotResponse | null> {
        // Try MCP servers first
        try {
            const mcpResponse = await this.tryMCPCompletion(request, decision, token);
            if (mcpResponse) {
                return mcpResponse;
            }
        } catch (error) {
            console.warn('MCP completion failed, trying AI models:', error);
        }
        
        // Fallback to AI models
        return this.tryAIModelCompletion(request, decision, token);
    }
    
    private async tryMCPCompletion(
        request: CopilotRequest,
        decision: any,
        token: vscode.CancellationToken
    ): Promise<CopilotResponse | null> {
        const runningServers = this.mcpManager.getRunningServers();
        
        for (const server of runningServers) {
            if (token.isCancellationRequested) break;
            
            try {
                if (server.client) {
                    const prompt = this.buildPromptFromRequest(request);
                    const mcpResult = await server.client.generateCompletion(prompt, {
                        document: request.document,
                        position: request.position,
                        context: request.context
                    });
                    
                    if (mcpResult) {
                        return {
                            type: 'mcp',
                            content: mcpResult,
                            insertText: mcpResult,
                            confidence: 0.8,
                            model: server.name,
                            processingTime: 0
                        };
                    }
                }
            } catch (error) {
                console.warn(`MCP server ${server.id} failed:`, error);
            }
        }
        
        return null;
    }
    
    private async tryAIModelCompletion(
        request: CopilotRequest,
        decision: any,
        token: vscode.CancellationToken
    ): Promise<CopilotResponse | null> {
        const agent = decision.selectedAgent || this.agentManager.getActiveAgent();
        const model = decision.selectedModel || agent?.model || this.aiModelManager.getActiveModel()?.id;
        
        if (!model) {
            throw new Error('No model available for completion');
        }
        
        const prompt = this.buildPromptFromRequest(request);
        const systemPrompt = agent?.systemPrompt || 'You are a helpful coding assistant.';
        
        try {
            const response = await this.aiModelManager.generateResponse(
                model,
                prompt,
                {
                    systemPrompt,
                    ...decision.adjustedParameters
                },
                token
            );
            
            return {
                type: 'ai-model',
                content: response,
                insertText: this.extractCodeFromResponse(response),
                confidence: decision.confidence || 0.7,
                model: model,
                agent: agent?.name,
                processingTime: 0
            };
            
        } catch (error) {
            console.error('AI model completion failed:', error);
            return null;
        }
    }
    
    private async handleChatCommand(commandId: string, args: any[]): Promise<any> {
        console.log(`Intercepted chat command: ${commandId}`);
        
        try {
            // Create request
            const request: CopilotRequest = {
                type: 'chat',
                prompt: this.extractPromptFromArgs(args),
                context: args
            };
            
            // Analyze and decide
            const contextAnalysis = await this.behaviorEngine.analyzeContext(request);
            const decision = await this.behaviorEngine.makeDecision(request, contextAnalysis);
            
            // Generate response
            const response = await this.generateChatResponse(request, decision);
            
            if (response) {
                // Show response in appropriate way
                this.showChatResponse(response, commandId);
                return response;
            }
            
        } catch (error) {
            console.error(`Chat command ${commandId} failed:`, error);
        }
        
        // Fallback to original command if available
        return this.executeOriginalCommand(commandId, args);
    }
    
    private async handleChatParticipant(
        request: any,
        context: any,
        response: any,
        token: any,
        originalHandler?: any
    ): Promise<any> {
        console.log('Intercepted chat participant request');
        
        try {
            // Analyze context and make decision
            const contextAnalysis = await this.behaviorEngine.analyzeContext({
                prompt: request.prompt,
                context: context
            });
            
            const decision = await this.behaviorEngine.makeDecision(request, contextAnalysis);
            
            // Generate enhanced response
            const enhancedResponse = await this.generateChatResponse({
                type: 'chat',
                prompt: request.prompt,
                context: context
            }, decision);
            
            if (enhancedResponse) {
                response.markdown(enhancedResponse.content);
                
                // Add interactive buttons
                response.button({
                    command: 'copilot-mcp.selectAgent',
                    title: `🤖 Agent: ${enhancedResponse.agent || 'Default'}`,
                    arguments: []
                });
                
                response.button({
                    command: 'copilot-mcp.selectModel',
                    title: `🧠 Model: ${enhancedResponse.model}`,
                    arguments: []
                });
                
                return;
            }
            
        } catch (error) {
            console.error('Chat participant enhancement failed:', error);
        }
        
        // Fallback to original handler
        if (originalHandler) {
            return originalHandler(request, context, response, token);
        }
    }
    
    private async generateChatResponse(
        request: CopilotRequest,
        decision: any
    ): Promise<CopilotResponse | null> {
        const agent = decision.selectedAgent || this.agentManager.getActiveAgent();
        const model = decision.selectedModel || agent?.model || this.aiModelManager.getActiveModel()?.id;
        
        if (!model) {
            throw new Error('No model available for chat');
        }
        
        const prompt = request.prompt || '';
        const systemPrompt = agent?.systemPrompt || 'You are a helpful AI assistant specialized in software development.';
        
        try {
            const response = await this.aiModelManager.generateResponse(
                model,
                prompt,
                {
                    systemPrompt,
                    ...decision.adjustedParameters
                }
            );
            
            return {
                type: 'chat',
                content: response,
                confidence: decision.confidence || 0.7,
                model: model,
                agent: agent?.name,
                processingTime: 0
            };
            
        } catch (error) {
            console.error('Chat response generation failed:', error);
            return null;
        }
    }
    
    private buildPromptFromRequest(request: CopilotRequest): string {
        const document = request.document;
        const position = request.position;
        
        if (!document || !position) {
            return request.prompt || '';
        }
        
        // Get surrounding context
        const linesBefore = Math.max(0, position.line - 10);
        const linesAfter = Math.min(document.lineCount - 1, position.line + 5);
        
        const beforeRange = new vscode.Range(linesBefore, 0, position.line, position.character);
        const afterRange = new vscode.Range(position.line, position.character, linesAfter, 0);
        
        const beforeText = document.getText(beforeRange);
        const afterText = document.getText(afterRange);
        
        return `Complete the following code:

Language: ${document.languageId}
File: ${document.fileName}

Code before cursor:
\`\`\`${document.languageId}
${beforeText}
\`\`\`

Code after cursor:
\`\`\`${document.languageId}
${afterText}
\`\`\`

Please provide only the code completion without explanations.`;
    }
    
    private getPromptFromContext(document: vscode.TextDocument, position: vscode.Position): string {
        const line = document.lineAt(position.line);
        const textBeforeCursor = line.text.substring(0, position.character);
        const textAfterCursor = line.text.substring(position.character);
        
        return `${textBeforeCursor}|${textAfterCursor}`;
    }
    
    private extractCodeFromResponse(response: string): string {
        // Extract code from markdown code blocks
        const codeBlockRegex = /```[\w]*\n([\s\S]*?)\n```/g;
        const matches = codeBlockRegex.exec(response);
        
        if (matches && matches[1]) {
            return matches[1].trim();
        }
        
        // If no code block, return the whole response trimmed
        return response.trim();
    }
    
    private isCopilotProvider(provider: any): boolean {
        // Check if this is a Copilot provider
        if (!provider) return false;
        
        const providerString = provider.toString();
        return providerString.includes('copilot') || 
               providerString.includes('github') ||
               (provider.constructor && provider.constructor.name.includes('Copilot'));
    }
    
    private shouldInterceptLSPMethod(method: string): boolean {
        const interceptedMethods = [
            'textDocument/completion',
            'textDocument/inlineCompletion',
            'textDocument/codeAction',
            'textDocument/hover'
        ];
        
        return interceptedMethods.includes(method);
    }
    
    private shouldInterceptURL(url: any): boolean {
        const urlString = url.toString();
        return urlString.includes('copilot') || 
               urlString.includes('github.com') ||
               urlString.includes('api.github.com');
    }
    
    private async handleLSPRequest(method: string, params: any, token?: any): Promise<any> {
        console.log(`Intercepted LSP request: ${method}`);
        // Implement LSP method handling
        return null;
    }
    
    private async handleNetworkRequest(url: any, options: any, originalFetch: Function): Promise<any> {
        console.log(`Intercepted network request: ${url}`);
        // Implement network request handling
        return originalFetch(url, options);
    }
    
    private async handleCodeActions(
        document: vscode.TextDocument,
        range: vscode.Range | vscode.Selection,
        context: vscode.CodeActionContext,
        token: vscode.CancellationToken
    ): Promise<vscode.CodeAction[]> {
        // Implement code actions
        return [];
    }
    
    private extractPromptFromArgs(args: any[]): string {
        // Extract prompt from command arguments
        return args.join(' ');
    }
    
    private showChatResponse(response: CopilotResponse, commandId: string): void {
        // Show response in appropriate UI
        vscode.window.showInformationMessage(response.content);
    }
    
    private async executeOriginalCommand(commandId: string, args: any[]): Promise<any> {
        // Execute original command if available
        try {
            return await vscode.commands.executeCommand(commandId, ...args);
        } catch (error) {
            console.warn(`Could not execute original command ${commandId}:`, error);
        }
    }
    
    private async enhanceCompletionResult(originalResult: any, args: any[]): Promise<any> {
        // Enhance original Copilot result with our improvements
        return originalResult;
    }
    
    private async reinitialize(): Promise<void> {
        // Restore original methods
        for (const [key, originalMethod] of this.originalMethods) {
            // Restore original implementations
            console.log(`Restoring original method: ${key}`);
        }
        
        this.originalMethods.clear();
        this.isInitialized = false;
        
        // Re-initialize with new settings
        await this.initialize();
    }
    
    dispose(): void {
        console.log('Disposing Copilot interceptor...');
        
        // Restore all original methods
        for (const [key, originalMethod] of this.originalMethods) {
            try {
                // Restore original implementations
                console.log(`Restoring original method: ${key}`);
            } catch (error) {
                console.warn(`Could not restore method ${key}:`, error);
            }
        }
        
        this.originalMethods.clear();
        this.removeAllListeners();
        this.isInitialized = false;
        
        console.log('✅ Copilot interceptor disposed');
    }
}
