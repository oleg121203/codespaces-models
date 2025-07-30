import * as vscode from 'vscode';
import { MCPManager, MCPServer } from '../core/MCPManager';
import { AIModelManager } from '../core/AIModelManager';
import { AgentManager } from '../core/AgentManager';
import { BehaviorModelEngine } from '../core/BehaviorModelEngine';

export class CompletionProvider implements vscode.InlineCompletionItemProvider {
    private mcpManager: MCPManager;
    private aiModelManager: AIModelManager;
    private agentManager: AgentManager;
    private behaviorEngine: BehaviorModelEngine;
    
    constructor(
        mcpManager: MCPManager,
        aiModelManager: AIModelManager,
        agentManager: AgentManager,
        behaviorEngine: BehaviorModelEngine
    ) {
        this.mcpManager = mcpManager;
        this.aiModelManager = aiModelManager;
        this.agentManager = agentManager;
        this.behaviorEngine = behaviorEngine;
    }
    
    async provideInlineCompletionItems(
        document: vscode.TextDocument,
        position: vscode.Position,
        context: vscode.InlineCompletionContext,
        token: vscode.CancellationToken
    ): Promise<vscode.InlineCompletionItem[] | vscode.InlineCompletionList | null | undefined> {
        
        if (token.isCancellationRequested) {
            return null;
        }
        
        try {
            const startTime = Date.now();
            
            // Build context for the request
            const requestContext = this.buildRequestContext(document, position, context);
            
            // Analyze context using behavior engine
            const contextAnalysis = await this.behaviorEngine.analyzeContext(requestContext);
            
            // Make behavioral decision
            const decision = await this.behaviorEngine.makeDecision(requestContext, contextAnalysis);
            
            // Generate completion
            const completion = await this.generateCompletion(
                document, 
                position, 
                decision, 
                token
            );
            
            if (!completion || token.isCancellationRequested) {
                return null;
            }
            
            const processingTime = Date.now() - startTime;
            
            // Create completion items
            const items: vscode.InlineCompletionItem[] = [{
                insertText: completion.text,
                range: completion.range,
                filterText: completion.text,
                command: {
                    command: 'copilot-mcp.logCompletion',
                    title: 'Log Completion',
                    arguments: [{
                        completion,
                        decision,
                        processingTime,
                        context: contextAnalysis
                    }]
                }
            }];
            
            // Add additional completions if available
            if (completion.alternatives) {
                for (const alt of completion.alternatives) {
                    items.push({
                        insertText: alt.text,
                        range: alt.range || completion.range,
                        filterText: alt.text
                    });
                }
            }
            
            return items;
            
        } catch (error) {
            console.error('Completion generation failed:', error);
            return null;
        }
    }
    
    private buildRequestContext(
        document: vscode.TextDocument,
        position: vscode.Position,
        context: vscode.InlineCompletionContext
    ): any {
        // Get text before and after cursor
        const line = document.lineAt(position.line);
        const textBeforeCursor = line.text.substring(0, position.character);
        const textAfterCursor = line.text.substring(position.character);
        
        // Get surrounding context (10 lines before, 5 after)
        const startLine = Math.max(0, position.line - 10);
        const endLine = Math.min(document.lineCount - 1, position.line + 5);
        
        const beforeRange = new vscode.Range(startLine, 0, position.line, 0);
        const afterRange = new vscode.Range(position.line + 1, 0, endLine, 0);
        
        const beforeContext = document.getText(beforeRange);
        const afterContext = document.getText(afterRange);
        
        // Build prompt
        const prompt = this.buildCompletionPrompt(
            document.languageId,
            beforeContext,
            textBeforeCursor,
            textAfterCursor,
            afterContext
        );
        
        return {
            prompt,
            document,
            position,
            context,
            language: document.languageId,
            filename: document.fileName,
            beforeCursor: textBeforeCursor,
            afterCursor: textAfterCursor,
            surroundingCode: {
                before: beforeContext,
                after: afterContext
            }
        };
    }
    
    private buildCompletionPrompt(
        language: string,
        beforeContext: string,
        beforeCursor: string,
        afterCursor: string,
        afterContext: string
    ): string {
        return `Complete the following ${language} code:

Context before:
\`\`\`${language}
${beforeContext}
\`\`\`

Current line:
\`\`\`${language}
${beforeCursor}<CURSOR>${afterCursor}
\`\`\`

Context after:
\`\`\`${language}
${afterContext}
\`\`\`

Provide only the code completion for the <CURSOR> position. Do not include explanations or the full code block.`;
    }
    
    private async generateCompletion(
        document: vscode.TextDocument,
        position: vscode.Position,
        decision: any,
        token: vscode.CancellationToken
    ): Promise<any> {
        // Try MCP servers first
        const mcpCompletion = await this.tryMCPCompletion(document, position, decision, token);
        if (mcpCompletion) {
            return mcpCompletion;
        }
        
        // Fallback to AI models
        return this.tryAIModelCompletion(document, position, decision, token);
    }
    
    private async tryMCPCompletion(
        document: vscode.TextDocument,
        position: vscode.Position,
        decision: any,
        token: vscode.CancellationToken
    ): Promise<any> {
        const runningServers = this.mcpManager.getRunningServers();
        
        for (const server of runningServers) {
            if (token.isCancellationRequested) break;
            
            try {
                if (server.client) {
                    const prompt = this.buildRequestContext(document, position, {} as any).prompt;
                    const result = await server.client.generateCompletion(prompt, {
                        language: document.languageId,
                        filename: document.fileName,
                        position: {
                            line: position.line,
                            character: position.character
                        }
                    });
                    
                    if (result) {
                        return {
                            text: result.trim(),
                            range: new vscode.Range(position, position),
                            source: 'mcp',
                            server: server.name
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
        document: vscode.TextDocument,
        position: vscode.Position,
        decision: any,
        token: vscode.CancellationToken
    ): Promise<any> {
        const agent = decision.selectedAgent || this.agentManager.getActiveAgent();
        const model = decision.selectedModel || agent?.model || this.aiModelManager.getActiveModel()?.id;
        
        if (!model) {
            throw new Error('No model available for completion');
        }
        
        const requestContext = this.buildRequestContext(document, position, {} as any);
        const systemPrompt = this.buildSystemPrompt(agent, document.languageId);
        
        try {
            const response = await this.aiModelManager.generateResponse(
                model,
                requestContext.prompt,
                {
                    systemPrompt,
                    temperature: decision.adjustedParameters?.temperature || agent?.temperature || 0.3,
                    maxTokens: decision.adjustedParameters?.maxTokens || 200
                },
                token
            );
            
            if (!response) {
                return null;
            }
            
            // Extract and clean the completion
            const completion = this.extractCompletion(response);
            
            return {
                text: completion,
                range: new vscode.Range(position, position),
                source: 'ai-model',
                model: model,
                agent: agent?.name
            };
            
        } catch (error) {
            console.error('AI model completion failed:', error);
            return null;
        }
    }
    
    private buildSystemPrompt(agent: any, language: string): string {
        const basePrompt = agent?.systemPrompt || 'You are a helpful coding assistant.';
        
        return `${basePrompt}

You are providing code completions for ${language} code. Follow these guidelines:
- Provide only the code that should be inserted at the cursor position
- Do not include explanations, comments, or surrounding code
- Ensure the completion is syntactically correct and contextually appropriate
- If completing a function, provide the minimal implementation
- If completing a variable or property, provide appropriate type and value
- Keep completions concise but functional`;
    }
    
    private extractCompletion(response: string): string {
        // Remove markdown code blocks if present
        let completion = response.replace(/```[\w]*\n?/g, '').trim();
        
        // Remove any explanatory text after the code
        const lines = completion.split('\n');
        const codeLines: string[] = [];
        
        for (const line of lines) {
            // Stop at explanatory text
            if (line.trim().startsWith('//') && line.includes('explanation')) break;
            if (line.trim().startsWith('#') && line.includes('explanation')) break;
            if (line.trim().startsWith('/*') && line.includes('explanation')) break;
            
            codeLines.push(line);
        }
        
        completion = codeLines.join('\n').trim();
        
        // Handle single-line completions
        if (!completion.includes('\n')) {
            // Remove any trailing punctuation that might be explanation
            completion = completion.replace(/[.!?]+$/, '');
        }
        
        return completion;
    }
}
