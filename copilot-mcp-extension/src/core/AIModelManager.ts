import * as vscode from 'vscode';
import { EventEmitter } from 'events';

export interface AIModel {
    id: string;
    name: string;
    provider: 'github' | 'openai' | 'anthropic' | 'custom';
    model: string;
    apiKey?: string;
    endpoint?: string;
    maxTokens: number;
    temperature: number;
    enabled: boolean;
    capabilities?: string[];
    pricing?: {
        input: number;
        output: number;
    };
}

export interface ModelConfig {
    name: string;
    provider: 'github' | 'openai' | 'anthropic' | 'custom';
    model: string;
    apiKey?: string;
    endpoint?: string;
    maxTokens?: number;
    temperature?: number;
    enabled?: boolean;
}

export interface GenerationOptions {
    temperature?: number;
    maxTokens?: number;
    stopSequences?: string[];
    systemPrompt?: string;
    stream?: boolean;
}

export class AIModelManager extends EventEmitter {
    private models: Map<string, AIModel> = new Map();
    private activeModelId?: string;
    private context: vscode.ExtensionContext;
    
    constructor(context: vscode.ExtensionContext) {
        super();
        this.context = context;
        this.loadConfiguration();
        this.setupConfigurationWatcher();
    }
    
    private loadConfiguration(): void {
        const config = vscode.workspace.getConfiguration('copilot-mcp');
        const modelsConfig = config.get<Record<string, any>>('aiModels', {});
        
        // Clear existing models
        this.models.clear();
        
        // Load models from configuration
        for (const [id, modelConfig] of Object.entries(modelsConfig)) {
            const model: AIModel = {
                id,
                name: modelConfig.name,
                provider: modelConfig.provider,
                model: modelConfig.model,
                apiKey: this.resolveSecret(modelConfig.apiKey),
                endpoint: modelConfig.endpoint,
                maxTokens: modelConfig.maxTokens || 4096,
                temperature: modelConfig.temperature || 0.7,
                enabled: modelConfig.enabled ?? true,
                capabilities: modelConfig.capabilities || ['completion', 'chat'],
                pricing: modelConfig.pricing
            };
            
            this.models.set(id, model);
        }
        
        // Set default active model if none set
        if (!this.activeModelId && this.models.size > 0) {
            const enabledModels = Array.from(this.models.values()).filter(m => m.enabled);
            if (enabledModels.length > 0) {
                this.activeModelId = enabledModels[0].id;
            }
        }
        
        this.emit('modelsChanged');
    }
    
    private setupConfigurationWatcher(): void {
        vscode.workspace.onDidChangeConfiguration((event: vscode.ConfigurationChangeEvent) => {
            if (event.affectsConfiguration('copilot-mcp.aiModels')) {
                this.loadConfiguration();
            }
        });
    }
    
    private resolveSecret(value?: string): string | undefined {
        if (!value) return undefined;
        
        // Resolve ${env:VARIABLE_NAME} syntax
        return value.replace(/\$\{env:([^}]+)\}/g, (match, envVar) => {
            return process.env[envVar] || match;
        });
    }
    
    async addModel(config: ModelConfig): Promise<AIModel> {
        const id = `model-${Date.now()}`;
        
        const model: AIModel = {
            id,
            name: config.name,
            provider: config.provider,
            model: config.model,
            apiKey: config.apiKey,
            endpoint: config.endpoint,
            maxTokens: config.maxTokens || 4096,
            temperature: config.temperature || 0.7,
            enabled: config.enabled ?? true,
            capabilities: ['completion', 'chat']
        };
        
        this.models.set(id, model);
        
        // Update configuration
        await this.saveConfiguration();
        
        this.emit('modelAdded', model);
        this.emit('modelsChanged');
        
        return model;
    }
    
    async removeModel(modelId: string): Promise<void> {
        const model = this.models.get(modelId);
        if (!model) return;
        
        this.models.delete(modelId);
        
        // Update active model if needed
        if (this.activeModelId === modelId) {
            const enabledModels = this.getAvailableModels();
            this.activeModelId = enabledModels.length > 0 ? enabledModels[0].id : undefined;
        }
        
        // Update configuration
        await this.saveConfiguration();
        
        this.emit('modelRemoved', model);
        this.emit('modelsChanged');
    }
    
    async updateModel(modelId: string, config: Partial<ModelConfig>): Promise<void> {
        const model = this.models.get(modelId);
        if (!model) {
            throw new Error(`Model ${modelId} not found`);
        }
        
        // Update model properties
        if (config.name) model.name = config.name;
        if (config.provider) model.provider = config.provider;
        if (config.model) model.model = config.model;
        if (config.apiKey !== undefined) model.apiKey = config.apiKey;
        if (config.endpoint !== undefined) model.endpoint = config.endpoint;
        if (config.maxTokens) model.maxTokens = config.maxTokens;
        if (config.temperature !== undefined) model.temperature = config.temperature;
        if (config.enabled !== undefined) model.enabled = config.enabled;
        
        // Update configuration
        await this.saveConfiguration();
        
        this.emit('modelUpdated', model);
        this.emit('modelsChanged');
    }
    
    private async saveConfiguration(): Promise<void> {
        const config = vscode.workspace.getConfiguration('copilot-mcp');
        const modelsConfig: Record<string, any> = {};
        
        for (const [id, model] of this.models) {
            modelsConfig[id] = {
                name: model.name,
                provider: model.provider,
                model: model.model,
                apiKey: model.apiKey,
                endpoint: model.endpoint,
                maxTokens: model.maxTokens,
                temperature: model.temperature,
                enabled: model.enabled,
                capabilities: model.capabilities,
                pricing: model.pricing
            };
        }
        
        await config.update('aiModels', modelsConfig, vscode.ConfigurationTarget.Global);
    }
    
    getModels(): AIModel[] {
        return Array.from(this.models.values());
    }
    
    getModel(modelId: string): AIModel | undefined {
        return this.models.get(modelId);
    }
    
    getAvailableModels(): AIModel[] {
        return this.getModels().filter(model => model.enabled);
    }
    
    getActiveModel(): AIModel | undefined {
        return this.activeModelId ? this.models.get(this.activeModelId) : undefined;
    }
    
    setActiveModel(modelId: string): void {
        const model = this.models.get(modelId);
        if (!model || !model.enabled) {
            throw new Error(`Model ${modelId} not found or not enabled`);
        }
        
        this.activeModelId = modelId;
        this.emit('activeModelChanged', model);
    }
    
    async generateResponse(
        modelId: string, 
        prompt: string, 
        options: GenerationOptions = {},
        cancellationToken?: vscode.CancellationToken
    ): Promise<string> {
        const model = this.models.get(modelId);
        if (!model || !model.enabled) {
            throw new Error(`Model ${modelId} not found or not enabled`);
        }
        
        switch (model.provider) {
            case 'github':
                return this.generateWithGitHub(model, prompt, options, cancellationToken);
            case 'openai':
                return this.generateWithOpenAI(model, prompt, options, cancellationToken);
            case 'anthropic':
                return this.generateWithAnthropic(model, prompt, options, cancellationToken);
            case 'custom':
                return this.generateWithCustom(model, prompt, options, cancellationToken);
            default:
                throw new Error(`Unsupported provider: ${model.provider}`);
        }
    }
    
    private async generateWithGitHub(
        model: AIModel, 
        prompt: string, 
        options: GenerationOptions,
        cancellationToken?: vscode.CancellationToken
    ): Promise<string> {
        const token = process.env.GITHUB_TOKEN || model.apiKey;
        if (!token) {
            throw new Error('GitHub token not configured');
        }
        
        const response = await fetch('https://models.inference.ai.azure.com/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: model.model,
                messages: [
                    ...(options.systemPrompt ? [{ role: 'system', content: options.systemPrompt }] : []),
                    { role: 'user', content: prompt }
                ],
                max_tokens: options.maxTokens || model.maxTokens,
                temperature: options.temperature ?? model.temperature,
                stop: options.stopSequences
            }),
            signal: cancellationToken?.isCancellationRequested ? undefined : undefined
        });
        
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`GitHub API error: ${response.status} ${error}`);
        }
        
        const data = await response.json();
        return data.choices[0]?.message?.content || '';
    }
    
    private async generateWithOpenAI(
        model: AIModel, 
        prompt: string, 
        options: GenerationOptions,
        cancellationToken?: vscode.CancellationToken
    ): Promise<string> {
        if (!model.apiKey) {
            throw new Error('OpenAI API key not configured');
        }
        
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${model.apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: model.model,
                messages: [
                    ...(options.systemPrompt ? [{ role: 'system', content: options.systemPrompt }] : []),
                    { role: 'user', content: prompt }
                ],
                max_tokens: options.maxTokens || model.maxTokens,
                temperature: options.temperature ?? model.temperature,
                stop: options.stopSequences
            })
        });
        
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`OpenAI API error: ${response.status} ${error}`);
        }
        
        const data = await response.json();
        return data.choices[0]?.message?.content || '';
    }
    
    private async generateWithAnthropic(
        model: AIModel, 
        prompt: string, 
        options: GenerationOptions,
        cancellationToken?: vscode.CancellationToken
    ): Promise<string> {
        if (!model.apiKey) {
            throw new Error('Anthropic API key not configured');
        }
        
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': model.apiKey,
                'Content-Type': 'application/json',
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: model.model,
                messages: [{ role: 'user', content: prompt }],
                max_tokens: options.maxTokens || model.maxTokens,
                temperature: options.temperature ?? model.temperature,
                system: options.systemPrompt
            })
        });
        
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Anthropic API error: ${response.status} ${error}`);
        }
        
        const data = await response.json();
        return data.content[0]?.text || '';
    }
    
    private async generateWithCustom(
        model: AIModel, 
        prompt: string, 
        options: GenerationOptions,
        cancellationToken?: vscode.CancellationToken
    ): Promise<string> {
        if (!model.endpoint) {
            throw new Error('Custom model endpoint not configured');
        }
        
        const response = await fetch(`${model.endpoint}/v1/chat/completions`, {
            method: 'POST',
            headers: {
                'Authorization': model.apiKey ? `Bearer ${model.apiKey}` : '',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: model.model,
                messages: [
                    ...(options.systemPrompt ? [{ role: 'system', content: options.systemPrompt }] : []),
                    { role: 'user', content: prompt }
                ],
                max_tokens: options.maxTokens || model.maxTokens,
                temperature: options.temperature ?? model.temperature,
                stop: options.stopSequences
            })
        });
        
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Custom API error: ${response.status} ${error}`);
        }
        
        const data = await response.json();
        return data.choices[0]?.message?.content || '';
    }
    
    async testModel(modelId: string): Promise<boolean> {
        try {
            const response = await this.generateResponse(
                modelId, 
                'Hello, this is a test message. Please respond with "Test successful".',
                { maxTokens: 50, temperature: 0 }
            );
            
            return response.toLowerCase().includes('test successful');
        } catch (error) {
            console.error(`Model test failed for ${modelId}:`, error);
            return false;
        }
    }
    
    dispose(): void {
        this.removeAllListeners();
    }
}
