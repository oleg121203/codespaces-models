import * as vscode from 'vscode';
import { EventEmitter } from 'events';
import { AgentManager, Agent, AgentSelection } from './AgentManager';
import { AIModelManager } from './AIModelManager';

export interface BehaviorPattern {
    id: string;
    name: string;
    triggers: string[];
    conditions: Record<string, any>;
    actions: BehaviorAction[];
    priority: number;
    enabled: boolean;
    adaptiveWeight: number;
    successRate: number;
    usageCount: number;
}

export interface BehaviorAction {
    type: 'selectAgent' | 'switchModel' | 'adjustTemperature' | 'customPrompt';
    parameters: Record<string, any>;
}

export interface ContextAnalysis {
    fileType: string;
    projectType: string;
    complexity: number;
    taskType: string;
    userIntent: string;
    codeQuality: number;
    errorPresent: boolean;
    testingContext: boolean;
}

export interface BehaviorDecision {
    selectedAgent?: Agent;
    selectedModel?: string;
    adjustedParameters: Record<string, any>;
    reasoning: string;
    confidence: number;
    pattern?: BehaviorPattern;
}

export class BehaviorModelEngine extends EventEmitter {
    private patterns: Map<string, BehaviorPattern> = new Map();
    private context: vscode.ExtensionContext;
    private agentManager: AgentManager;
    private aiModelManager: AIModelManager;
    private learningEnabled: boolean = true;
    private adaptiveMode: boolean = true;
    private learningRate: number = 0.1;
    private contextWindow: number = 10;
    private recentDecisions: BehaviorDecision[] = [];
    
    constructor(
        context: vscode.ExtensionContext,
        agentManager: AgentManager,
        aiModelManager: AIModelManager
    ) {
        super();
        this.context = context;
        this.agentManager = agentManager;
        this.aiModelManager = aiModelManager;
        this.loadConfiguration();
        this.initializeDefaultPatterns();
        this.setupConfigurationWatcher();
    }
    
    private loadConfiguration(): void {
        const config = vscode.workspace.getConfiguration('copilot-mcp');
        const behaviorConfig = config.get<any>('behaviorModel', {});
        
        this.learningEnabled = behaviorConfig.enabled ?? true;
        this.adaptiveMode = behaviorConfig.adaptiveMode ?? true;
        this.learningRate = behaviorConfig.learningRate ?? 0.1;
        this.contextWindow = behaviorConfig.contextWindow ?? 10;
        
        // Load saved patterns
        const savedPatterns = this.context.globalState.get<Record<string, BehaviorPattern>>('behaviorPatterns', {});
        this.patterns.clear();
        
        for (const [id, pattern] of Object.entries(savedPatterns)) {
            this.patterns.set(id, pattern);
        }
    }
    
    private setupConfigurationWatcher(): void {
        vscode.workspace.onDidChangeConfiguration((event: vscode.ConfigurationChangeEvent) => {
            if (event.affectsConfiguration('copilot-mcp.behaviorModel')) {
                this.loadConfiguration();
            }
        });
    }
    
    private initializeDefaultPatterns(): void {
        const defaultPatterns: BehaviorPattern[] = [
            {
                id: 'code-review-pattern',
                name: 'Code Review Detection',
                triggers: ['review', 'check', 'analyze', 'audit'],
                conditions: {
                    hasSelection: true,
                    fileType: ['typescript', 'javascript', 'python', 'java', 'csharp']
                },
                actions: [
                    {
                        type: 'selectAgent',
                        parameters: { agentId: 'code-reviewer' }
                    },
                    {
                        type: 'adjustTemperature',
                        parameters: { temperature: 0.3 }
                    }
                ],
                priority: 10,
                enabled: true,
                adaptiveWeight: 1.0,
                successRate: 0.85,
                usageCount: 0
            },
            {
                id: 'debugging-pattern',
                name: 'Debug Context Detection',
                triggers: ['bug', 'error', 'fix', 'debug', 'issue', 'problem'],
                conditions: {
                    errorPresent: true,
                    complexity: { min: 0, max: 10 }
                },
                actions: [
                    {
                        type: 'selectAgent',
                        parameters: { agentId: 'debugger' }
                    },
                    {
                        type: 'adjustTemperature',
                        parameters: { temperature: 0.2 }
                    }
                ],
                priority: 15,
                enabled: true,
                adaptiveWeight: 1.0,
                successRate: 0.9,
                usageCount: 0
            },
            {
                id: 'architecture-pattern',
                name: 'Architecture Discussion',
                triggers: ['design', 'architecture', 'structure', 'pattern', 'scalability'],
                conditions: {
                    taskType: ['design', 'planning', 'architecture'],
                    complexity: { min: 5, max: 10 }
                },
                actions: [
                    {
                        type: 'selectAgent',
                        parameters: { agentId: 'architect' }
                    },
                    {
                        type: 'switchModel',
                        parameters: { modelId: 'github-claude-3-5-sonnet' }
                    },
                    {
                        type: 'adjustTemperature',
                        parameters: { temperature: 0.5 }
                    }
                ],
                priority: 12,
                enabled: true,
                adaptiveWeight: 1.0,
                successRate: 0.8,
                usageCount: 0
            },
            {
                id: 'performance-pattern',
                name: 'Performance Optimization',
                triggers: ['optimize', 'performance', 'speed', 'memory', 'efficiency'],
                conditions: {
                    fileType: ['typescript', 'javascript', 'python', 'go', 'rust'],
                    taskType: ['optimization', 'refactoring']
                },
                actions: [
                    {
                        type: 'selectAgent',
                        parameters: { agentId: 'optimizer' }
                    },
                    {
                        type: 'adjustTemperature',
                        parameters: { temperature: 0.4 }
                    }
                ],
                priority: 11,
                enabled: true,
                adaptiveWeight: 1.0,
                successRate: 0.75,
                usageCount: 0
            },
            {
                id: 'test-context-pattern',
                name: 'Testing Context',
                triggers: ['test', 'testing', 'unit test', 'integration', 'mock'],
                conditions: {
                    testingContext: true,
                    fileType: ['typescript', 'javascript', 'python', 'java']
                },
                actions: [
                    {
                        type: 'selectAgent',
                        parameters: { agentId: 'code-reviewer' }
                    },
                    {
                        type: 'customPrompt',
                        parameters: { 
                            additionalContext: 'Focus on testing best practices and comprehensive test coverage.' 
                        }
                    }
                ],
                priority: 8,
                enabled: true,
                adaptiveWeight: 1.0,
                successRate: 0.82,
                usageCount: 0
            }
        ];
        
        // Add default patterns if they don't exist
        for (const pattern of defaultPatterns) {
            if (!this.patterns.has(pattern.id)) {
                this.patterns.set(pattern.id, pattern);
            }
        }
    }
    
    async analyzeContext(request: any): Promise<ContextAnalysis> {
        const editor = vscode.window.activeTextEditor;
        const workspace = vscode.workspace.workspaceFolders?.[0];
        
        // Analyze file context
        const fileType = editor?.document.languageId || 'unknown';
        const fileName = editor?.document.fileName || '';
        const selection = editor?.selection;
        const selectedText = selection ? editor.document.getText(selection) : '';
        
        // Analyze project context
        const projectType = await this.detectProjectType(workspace);
        
        // Analyze complexity
        const complexity = this.calculateComplexity(selectedText || editor?.document.getText() || '');
        
        // Analyze task type from prompt
        const taskType = this.detectTaskType(request.prompt || request.message || '');
        
        // Analyze user intent
        const userIntent = this.detectUserIntent(request.prompt || request.message || '');
        
        // Check for errors
        const errorPresent = await this.detectErrors(editor?.document.uri);
        
        // Check testing context
        const testingContext = this.isTestingContext(fileName, selectedText);
        
        // Analyze code quality
        const codeQuality = this.assessCodeQuality(selectedText || editor?.document.getText() || '');
        
        return {
            fileType,
            projectType,
            complexity,
            taskType,
            userIntent,
            codeQuality,
            errorPresent,
            testingContext
        };
    }
    
    async makeDecision(request: any, context: ContextAnalysis): Promise<BehaviorDecision> {
        const prompt = request.prompt || request.message || '';
        const matchingPatterns = this.findMatchingPatterns(prompt, context);
        
        let selectedPattern: BehaviorPattern | undefined;
        let selectedAgent: Agent | undefined;
        let selectedModel: string | undefined;
        let adjustedParameters: Record<string, any> = {};
        let reasoning = 'Default behavior';
        let confidence = 0.5;
        
        if (matchingPatterns.length > 0) {
            // Select best pattern based on priority and adaptive weights
            selectedPattern = this.selectBestPattern(matchingPatterns);
            
            // Execute pattern actions
            for (const action of selectedPattern.actions) {
                switch (action.type) {
                    case 'selectAgent':
                        const agentId = action.parameters.agentId;
                        selectedAgent = this.agentManager.getAgent(agentId);
                        break;
                    case 'switchModel':
                        selectedModel = action.parameters.modelId;
                        break;
                    case 'adjustTemperature':
                        adjustedParameters.temperature = action.parameters.temperature;
                        break;
                    case 'customPrompt':
                        adjustedParameters.additionalContext = action.parameters.additionalContext;
                        break;
                }
            }
            
            reasoning = `Applied pattern: ${selectedPattern.name}`;
            confidence = Math.min(selectedPattern.successRate * selectedPattern.adaptiveWeight, 1.0);
        }
        
        // Fallback to agent selection if no pattern matched
        if (!selectedAgent) {
            const agentSelection = await this.agentManager.selectBestAgent(
                JSON.stringify(context),
                prompt
            );
            
            if (agentSelection) {
                selectedAgent = agentSelection.agent;
                reasoning += ` | Agent selection: ${agentSelection.reason}`;
                confidence = Math.max(confidence, agentSelection.confidence);
            }
        }
        
        // Apply adaptive adjustments
        if (this.adaptiveMode) {
            adjustedParameters = await this.applyAdaptiveAdjustments(
                adjustedParameters,
                context,
                selectedAgent
            );
        }
        
        const decision: BehaviorDecision = {
            selectedAgent,
            selectedModel,
            adjustedParameters,
            reasoning,
            confidence,
            pattern: selectedPattern
        };
        
        // Record decision for learning
        this.recordDecision(decision, context, request);
        
        return decision;
    }
    
    private findMatchingPatterns(prompt: string, context: ContextAnalysis): BehaviorPattern[] {
        const matches: BehaviorPattern[] = [];
        const promptLower = prompt.toLowerCase();
        
        for (const pattern of this.patterns.values()) {
            if (!pattern.enabled) continue;
            
            // Check trigger words
            const triggerMatch = pattern.triggers.some(trigger => 
                promptLower.includes(trigger.toLowerCase())
            );
            
            if (!triggerMatch) continue;
            
            // Check conditions
            let conditionsMatch = true;
            
            for (const [key, value] of Object.entries(pattern.conditions)) {
                const contextValue = (context as any)[key];
                
                if (Array.isArray(value)) {
                    if (!value.includes(contextValue)) {
                        conditionsMatch = false;
                        break;
                    }
                } else if (typeof value === 'object' && value.min !== undefined) {
                    if (contextValue < value.min || contextValue > value.max) {
                        conditionsMatch = false;
                        break;
                    }
                } else if (value !== contextValue) {
                    conditionsMatch = false;
                    break;
                }
            }
            
            if (conditionsMatch) {
                matches.push(pattern);
            }
        }
        
        return matches.sort((a, b) => 
            (b.priority * b.adaptiveWeight) - (a.priority * a.adaptiveWeight)
        );
    }
    
    private selectBestPattern(patterns: BehaviorPattern[]): BehaviorPattern {
        // Select based on weighted score
        let bestPattern = patterns[0];
        let bestScore = bestPattern.priority * bestPattern.adaptiveWeight * bestPattern.successRate;
        
        for (const pattern of patterns.slice(1)) {
            const score = pattern.priority * pattern.adaptiveWeight * pattern.successRate;
            if (score > bestScore) {
                bestPattern = pattern;
                bestScore = score;
            }
        }
        
        return bestPattern;
    }
    
    private async applyAdaptiveAdjustments(
        parameters: Record<string, any>,
        context: ContextAnalysis,
        agent?: Agent
    ): Promise<Record<string, any>> {
        const adjusted = { ...parameters };
        
        // Adjust temperature based on context
        if (!adjusted.temperature && agent) {
            let temperature = agent.temperature;
            
            // Lower temperature for debugging and code review
            if (context.errorPresent || context.taskType === 'debugging') {
                temperature = Math.max(temperature - 0.2, 0.1);
            }
            
            // Higher temperature for creative tasks
            if (context.taskType === 'brainstorming' || context.userIntent === 'creative') {
                temperature = Math.min(temperature + 0.3, 1.0);
            }
            
            // Adjust based on code quality
            if (context.codeQuality < 0.5) {
                temperature = Math.max(temperature - 0.1, 0.1);
            }
            
            adjusted.temperature = temperature;
        }
        
        // Adjust max tokens based on complexity
        if (!adjusted.maxTokens) {
            let maxTokens = 1000;
            
            if (context.complexity > 7) {
                maxTokens = 2000;
            } else if (context.complexity < 3) {
                maxTokens = 500;
            }
            
            adjusted.maxTokens = maxTokens;
        }
        
        return adjusted;
    }
    
    private recordDecision(decision: BehaviorDecision, context: ContextAnalysis, request: any): void {
        this.recentDecisions.push(decision);
        
        // Keep only recent decisions
        if (this.recentDecisions.length > this.contextWindow) {
            this.recentDecisions.shift();
        }
        
        // Update pattern usage
        if (decision.pattern) {
            decision.pattern.usageCount++;
        }
        
        this.emit('decisionMade', { decision, context, request });
    }
    
    async provideFeedback(decision: BehaviorDecision, successful: boolean, userRating?: number): Promise<void> {
        if (!this.learningEnabled) return;
        
        const pattern = decision.pattern;
        if (!pattern) return;
        
        // Update success rate
        const alpha = this.learningRate;
        const newSuccessRate = successful ? 1.0 : 0.0;
        pattern.successRate = (1 - alpha) * pattern.successRate + alpha * newSuccessRate;
        
        // Update adaptive weight
        if (userRating !== undefined) {
            const normalizedRating = userRating / 5.0; // Assuming 1-5 scale
            pattern.adaptiveWeight = (1 - alpha) * pattern.adaptiveWeight + alpha * normalizedRating;
        } else {
            const weight = successful ? 1.1 : 0.9;
            pattern.adaptiveWeight = Math.max(0.1, Math.min(2.0, pattern.adaptiveWeight * weight));
        }
        
        // Save updated patterns
        await this.savePatterns();
        
        this.emit('feedbackReceived', { decision, successful, userRating });
    }
    
    private async savePatterns(): Promise<void> {
        const patternsObj: Record<string, BehaviorPattern> = {};
        for (const [id, pattern] of this.patterns) {
            patternsObj[id] = pattern;
        }
        
        await this.context.globalState.update('behaviorPatterns', patternsObj);
    }
    
    private async detectProjectType(workspace?: vscode.WorkspaceFolder): Promise<string> {
        if (!workspace) return 'unknown';
        
        try {
            const files = await vscode.workspace.findFiles('**/package.json', '**/node_modules/**', 1);
            if (files.length > 0) return 'node';
            
            const pyFiles = await vscode.workspace.findFiles('**/requirements.txt', null, 1);
            if (pyFiles.length > 0) return 'python';
            
            const javaFiles = await vscode.workspace.findFiles('**/pom.xml', null, 1);
            if (javaFiles.length > 0) return 'java';
            
            const dotnetFiles = await vscode.workspace.findFiles('**/*.csproj', null, 1);
            if (dotnetFiles.length > 0) return 'dotnet';
            
            return 'unknown';
        } catch {
            return 'unknown';
        }
    }
    
    private calculateComplexity(code: string): number {
        if (!code) return 0;
        
        const lines = code.split('\n').length;
        const cyclomaticKeywords = ['if', 'else', 'while', 'for', 'switch', 'case', 'catch', 'try'];
        let complexity = 1; // Base complexity
        
        for (const keyword of cyclomaticKeywords) {
            const matches = code.match(new RegExp(`\\b${keyword}\\b`, 'g'));
            if (matches) {
                complexity += matches.length;
            }
        }
        
        // Normalize by lines of code
        const normalized = Math.min(10, (complexity / Math.max(lines / 10, 1)));
        return Math.round(normalized);
    }
    
    private detectTaskType(prompt: string): string {
        const promptLower = prompt.toLowerCase();
        
        if (/(review|check|analyze|audit)/i.test(prompt)) return 'review';
        if (/(debug|fix|error|bug)/i.test(prompt)) return 'debugging';
        if (/(optimize|performance|speed)/i.test(prompt)) return 'optimization';
        if (/(design|architecture|structure)/i.test(prompt)) return 'design';
        if (/(test|testing|unit)/i.test(prompt)) return 'testing';
        if (/(refactor|improve|clean)/i.test(prompt)) return 'refactoring';
        if (/(explain|understand|document)/i.test(prompt)) return 'explanation';
        if (/(create|generate|write)/i.test(prompt)) return 'generation';
        
        return 'general';
    }
    
    private detectUserIntent(prompt: string): string {
        const promptLower = prompt.toLowerCase();
        
        if (/(learn|understand|explain|how)/i.test(prompt)) return 'learning';
        if (/(fix|solve|resolve)/i.test(prompt)) return 'problem-solving';
        if (/(improve|better|optimize)/i.test(prompt)) return 'improvement';
        if (/(create|build|make|generate)/i.test(prompt)) return 'creative';
        if (/(review|check|validate)/i.test(prompt)) return 'validation';
        
        return 'general';
    }
    
    private async detectErrors(uri?: vscode.Uri): Promise<boolean> {
        if (!uri) return false;
        
        try {
            const diagnostics = vscode.languages.getDiagnostics(uri);
            return diagnostics.some(diag => diag.severity === vscode.DiagnosticSeverity.Error);
        } catch {
            return false;
        }
    }
    
    private isTestingContext(fileName: string, code: string): boolean {
        const testPatterns = [
            /\.test\./,
            /\.spec\./,
            /_test\./,
            /test_.*\.py$/,
            /.*_test\.py$/
        ];
        
        const hasTestFile = testPatterns.some(pattern => pattern.test(fileName));
        const hasTestCode = /\b(test|describe|it|expect|assert|mock)\b/i.test(code);
        
        return hasTestFile || hasTestCode;
    }
    
    private assessCodeQuality(code: string): number {
        if (!code) return 0.5;
        
        let score = 0.5; // Base score
        
        // Check for comments
        const commentRatio = (code.match(/\/\*[\s\S]*?\*\/|\/\/.*$/gm) || []).length / code.split('\n').length;
        score += Math.min(commentRatio * 2, 0.2);
        
        // Check for proper naming (camelCase, snake_case)
        const goodNaming = /\b[a-z][a-zA-Z0-9]*\b|\b[a-z][a-z0-9_]*\b/.test(code);
        if (goodNaming) score += 0.1;
        
        // Check for error handling
        const hasErrorHandling = /\b(try|catch|finally|except|Error)\b/.test(code);
        if (hasErrorHandling) score += 0.1;
        
        // Check for type annotations (TypeScript/Python)
        const hasTypes = /:\s*\w+|<\w+>/.test(code);
        if (hasTypes) score += 0.1;
        
        return Math.min(1.0, score);
    }
    
    getPatterns(): BehaviorPattern[] {
        return Array.from(this.patterns.values());
    }
    
    getRecentDecisions(): BehaviorDecision[] {
        return [...this.recentDecisions];
    }
    
    async createPattern(pattern: Omit<BehaviorPattern, 'id' | 'usageCount' | 'successRate' | 'adaptiveWeight'>): Promise<BehaviorPattern> {
        const id = `pattern-${Date.now()}`;
        const newPattern: BehaviorPattern = {
            id,
            usageCount: 0,
            successRate: 0.5,
            adaptiveWeight: 1.0,
            ...pattern
        };
        
        this.patterns.set(id, newPattern);
        await this.savePatterns();
        
        this.emit('patternCreated', newPattern);
        return newPattern;
    }
    
    async removePattern(patternId: string): Promise<void> {
        const pattern = this.patterns.get(patternId);
        if (!pattern) return;
        
        this.patterns.delete(patternId);
        await this.savePatterns();
        
        this.emit('patternRemoved', pattern);
    }
    
    dispose(): void {
        this.removeAllListeners();
    }
}
