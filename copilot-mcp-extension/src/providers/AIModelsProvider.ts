import * as vscode from 'vscode';
import { AIModelManager, AIModel } from '../core/AIModelManager';

export class AIModelsProvider implements vscode.TreeDataProvider<AIModelItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<AIModelItem | undefined | null | void> = new vscode.EventEmitter<AIModelItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<AIModelItem | undefined | null | void> = this._onDidChangeTreeData.event;
    
    constructor(private aiModelManager: AIModelManager) {
        // Listen to AI model manager events
        this.aiModelManager.on('modelsChanged', () => this.refresh());
        this.aiModelManager.on('activeModelChanged', () => this.refresh());
        this.aiModelManager.on('modelAdded', () => this.refresh());
        this.aiModelManager.on('modelRemoved', () => this.refresh());
        this.aiModelManager.on('modelUpdated', () => this.refresh());
    }
    
    refresh(): void {
        this._onDidChangeTreeData.fire();
    }
    
    getTreeItem(element: AIModelItem): vscode.TreeItem {
        return element;
    }
    
    getChildren(element?: AIModelItem): Promise<AIModelItem[]> {
        if (!element) {
            // Root level - show all models
            return Promise.resolve(this.getAIModelItems());
        } else if (element.type === 'model') {
            // Model level - show model details
            return Promise.resolve(this.getModelDetails(element.model!));
        } else {
            // Detail level - no children
            return Promise.resolve([]);
        }
    }
    
    private getAIModelItems(): AIModelItem[] {
        const models = this.aiModelManager.getModels();
        const activeModel = this.aiModelManager.getActiveModel();
        
        if (models.length === 0) {
            return [new AIModelItem('No AI models configured', vscode.TreeItemCollapsibleState.None, 'empty')];
        }
        
        return models.map(model => {
            const isActive = activeModel?.id === model.id;
            const label = isActive ? `⭐ ${model.name}` : model.name;
            
            return new AIModelItem(
                label,
                vscode.TreeItemCollapsibleState.Collapsed,
                'model',
                model,
                isActive
            );
        });
    }
    
    private getModelDetails(model: AIModel): AIModelItem[] {
        const items: AIModelItem[] = [];
        
        // Provider
        items.push(new AIModelItem(
            `Provider: ${this.getProviderIcon(model.provider)} ${model.provider}`,
            vscode.TreeItemCollapsibleState.None,
            'provider'
        ));
        
        // Model name
        items.push(new AIModelItem(
            `Model: ${model.model}`,
            vscode.TreeItemCollapsibleState.None,
            'modelName'
        ));
        
        // Max tokens
        items.push(new AIModelItem(
            `Max Tokens: ${model.maxTokens.toLocaleString()}`,
            vscode.TreeItemCollapsibleState.None,
            'maxTokens'
        ));
        
        // Temperature
        items.push(new AIModelItem(
            `Temperature: ${model.temperature}`,
            vscode.TreeItemCollapsibleState.None,
            'temperature'
        ));
        
        // Enabled status
        items.push(new AIModelItem(
            `Enabled: ${model.enabled ? '✅' : '❌'}`,
            vscode.TreeItemCollapsibleState.None,
            'enabled'
        ));
        
        // Capabilities
        if (model.capabilities && model.capabilities.length > 0) {
            items.push(new AIModelItem(
                `Capabilities: ${model.capabilities.join(', ')}`,
                vscode.TreeItemCollapsibleState.None,
                'capabilities'
            ));
        }
        
        // API Key status
        const hasApiKey = model.apiKey ? '✅ Configured' : '❌ Not configured';
        items.push(new AIModelItem(
            `API Key: ${hasApiKey}`,
            vscode.TreeItemCollapsibleState.None,
            'apiKey'
        ));
        
        // Endpoint
        if (model.endpoint) {
            items.push(new AIModelItem(
                `Endpoint: ${model.endpoint}`,
                vscode.TreeItemCollapsibleState.None,
                'endpoint'
            ));
        }
        
        // Pricing
        if (model.pricing) {
            items.push(new AIModelItem(
                `Pricing: $${model.pricing.input}/1K input, $${model.pricing.output}/1K output`,
                vscode.TreeItemCollapsibleState.None,
                'pricing'
            ));
        }
        
        return items;
    }
    
    private getProviderIcon(provider: string): string {
        switch (provider) {
            case 'github': return '🐙';
            case 'openai': return '🤖';
            case 'anthropic': return '🧠';
            case 'custom': return '⚙️';
            default: return '🔗';
        }
    }
}

export class AIModelItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly type: 'model' | 'provider' | 'modelName' | 'maxTokens' | 'temperature' | 'enabled' | 'capabilities' | 'apiKey' | 'endpoint' | 'pricing' | 'empty',
        public readonly model?: AIModel,
        public readonly isActive?: boolean
    ) {
        super(label, collapsibleState);
        
        this.setupItem();
    }
    
    private setupItem(): void {
        // Set tooltip
        if (this.type === 'model' && this.model) {
            this.tooltip = this.getModelTooltip();
        } else {
            this.tooltip = this.label;
        }
        
        // Set icon
        this.iconPath = this.getIcon();
        
        // Set context value
        this.contextValue = this.getContextValue();
        
        // Set command
        if (this.type === 'model' && this.model) {
            this.command = {
                command: 'copilot-mcp.selectModel',
                title: 'Select Model',
                arguments: [this.model.id]
            };
        }
        
        // Set description for active model
        if (this.isActive) {
            this.description = 'Active';
        }
    }
    
    private getModelTooltip(): string {
        if (!this.model) return this.label;
        
        return `${this.model.name}
Provider: ${this.model.provider}
Model: ${this.model.model}
Temperature: ${this.model.temperature}
Max Tokens: ${this.model.maxTokens.toLocaleString()}
Enabled: ${this.model.enabled ? 'Yes' : 'No'}
${this.isActive ? '\n⭐ Currently Active' : ''}`;
    }
    
    private getIcon(): vscode.ThemeIcon | undefined {
        switch (this.type) {
            case 'model':
                if (this.isActive) {
                    return new vscode.ThemeIcon('star-full', new vscode.ThemeColor('charts.yellow'));
                } else if (this.model?.enabled) {
                    return new vscode.ThemeIcon('hubot', new vscode.ThemeColor('charts.green'));
                } else {
                    return new vscode.ThemeIcon('hubot', new vscode.ThemeColor('charts.gray'));
                }
            case 'provider':
                return new vscode.ThemeIcon('cloud');
            case 'modelName':
                return new vscode.ThemeIcon('robot');
            case 'maxTokens':
                return new vscode.ThemeIcon('symbol-number');
            case 'temperature':
                return new vscode.ThemeIcon('thermometer');
            case 'enabled':
                return new vscode.ThemeIcon('check');
            case 'capabilities':
                return new vscode.ThemeIcon('tools');
            case 'apiKey':
                return new vscode.ThemeIcon('key');
            case 'endpoint':
                return new vscode.ThemeIcon('globe');
            case 'pricing':
                return new vscode.ThemeIcon('credit-card');
            case 'empty':
                return new vscode.ThemeIcon('warning');
            default:
                return undefined;
        }
    }
    
    private getContextValue(): string {
        if (this.type === 'model' && this.model) {
            const status = this.model.enabled ? 'enabled' : 'disabled';
            const active = this.isActive ? 'active' : 'inactive';
            return `aiModel.${status}.${active}`;
        }
        return this.type;
    }
}
