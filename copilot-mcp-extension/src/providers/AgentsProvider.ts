import * as vscode from 'vscode';
import { AgentManager, Agent } from '../core/AgentManager';

export class AgentsProvider implements vscode.TreeDataProvider<AgentItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<AgentItem | undefined | null | void> = new vscode.EventEmitter<AgentItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<AgentItem | undefined | null | void> = this._onDidChangeTreeData.event;
    
    constructor(private agentManager: AgentManager) {
        // Listen to agent manager events
        this.agentManager.on('agentsChanged', () => this.refresh());
        this.agentManager.on('activeAgentChanged', () => this.refresh());
        this.agentManager.on('agentCreated', () => this.refresh());
        this.agentManager.on('agentRemoved', () => this.refresh());
        this.agentManager.on('agentUpdated', () => this.refresh());
    }
    
    refresh(): void {
        this._onDidChangeTreeData.fire();
    }
    
    getTreeItem(element: AgentItem): vscode.TreeItem {
        return element;
    }
    
    getChildren(element?: AgentItem): Promise<AgentItem[]> {
        if (!element) {
            // Root level - show all agents
            return Promise.resolve(this.getAgentItems());
        } else if (element.type === 'agent') {
            // Agent level - show agent details
            return Promise.resolve(this.getAgentDetails(element.agent!));
        } else {
            // Detail level - no children
            return Promise.resolve([]);
        }
    }
    
    private getAgentItems(): AgentItem[] {
        const agents = this.agentManager.getAgents();
        const activeAgent = this.agentManager.getActiveAgent();
        
        if (agents.length === 0) {
            return [new AgentItem('No agents configured', vscode.TreeItemCollapsibleState.None, 'empty')];
        }
        
        // Group agents by type
        const builtinAgents = agents.filter(agent => 
            ['code-reviewer', 'architect', 'debugger', 'optimizer'].includes(agent.id)
        );
        const customAgents = agents.filter(agent => 
            !['code-reviewer', 'architect', 'debugger', 'optimizer'].includes(agent.id)
        );
        
        const items: AgentItem[] = [];
        
        // Built-in agents section
        if (builtinAgents.length > 0) {
            items.push(new AgentItem(
                '🔧 Built-in Agents',
                vscode.TreeItemCollapsibleState.Expanded,
                'section'
            ));
            
            builtinAgents.forEach(agent => {
                const isActive = activeAgent?.id === agent.id;
                const label = isActive ? `⭐ ${agent.name}` : agent.name;
                
                items.push(new AgentItem(
                    label,
                    vscode.TreeItemCollapsibleState.Collapsed,
                    'agent',
                    agent,
                    isActive,
                    true
                ));
            });
        }
        
        // Custom agents section
        if (customAgents.length > 0) {
            items.push(new AgentItem(
                '👤 Custom Agents',
                vscode.TreeItemCollapsibleState.Expanded,
                'section'
            ));
            
            customAgents.forEach(agent => {
                const isActive = activeAgent?.id === agent.id;
                const label = isActive ? `⭐ ${agent.name}` : agent.name;
                
                items.push(new AgentItem(
                    label,
                    vscode.TreeItemCollapsibleState.Collapsed,
                    'agent',
                    agent,
                    isActive,
                    false
                ));
            });
        }
        
        return items;
    }
    
    private getAgentDetails(agent: Agent): AgentItem[] {
        const items: AgentItem[] = [];
        
        // Description
        if (agent.description) {
            items.push(new AgentItem(
                `Description: ${agent.description}`,
                vscode.TreeItemCollapsibleState.None,
                'description'
            ));
        }
        
        // Model
        items.push(new AgentItem(
            `Model: ${agent.model}`,
            vscode.TreeItemCollapsibleState.None,
            'model'
        ));
        
        // Temperature
        items.push(new AgentItem(
            `Temperature: ${agent.temperature}`,
            vscode.TreeItemCollapsibleState.None,
            'temperature'
        ));
        
        // Max tokens
        if (agent.maxTokens) {
            items.push(new AgentItem(
                `Max Tokens: ${agent.maxTokens.toLocaleString()}`,
                vscode.TreeItemCollapsibleState.None,
                'maxTokens'
            ));
        }
        
        // Enabled status
        items.push(new AgentItem(
            `Enabled: ${agent.enabled ? '✅' : '❌'}`,
            vscode.TreeItemCollapsibleState.None,
            'enabled'
        ));
        
        // Capabilities
        if (agent.capabilities.length > 0) {
            items.push(new AgentItem(
                `Capabilities: ${agent.capabilities.join(', ')}`,
                vscode.TreeItemCollapsibleState.None,
                'capabilities'
            ));
        }
        
        // Specialization
        if (agent.specialization) {
            items.push(new AgentItem(
                `Specialization: ${agent.specialization}`,
                vscode.TreeItemCollapsibleState.None,
                'specialization'
            ));
        }
        
        // Tags
        if (agent.tags && agent.tags.length > 0) {
            items.push(new AgentItem(
                `Tags: ${agent.tags.join(', ')}`,
                vscode.TreeItemCollapsibleState.None,
                'tags'
            ));
        }
        
        // Priority
        items.push(new AgentItem(
            `Priority: ${agent.priority || 0}`,
            vscode.TreeItemCollapsibleState.None,
            'priority'
        ));
        
        // Usage statistics
        items.push(new AgentItem(
            `Usage Count: ${agent.usageCount}`,
            vscode.TreeItemCollapsibleState.None,
            'usageCount'
        ));
        
        // Last used
        if (agent.lastUsed) {
            const lastUsed = new Date(agent.lastUsed).toLocaleString();
            items.push(new AgentItem(
                `Last Used: ${lastUsed}`,
                vscode.TreeItemCollapsibleState.None,
                'lastUsed'
            ));
        }
        
        // Created date
        const created = new Date(agent.createdAt).toLocaleString();
        items.push(new AgentItem(
            `Created: ${created}`,
            vscode.TreeItemCollapsibleState.None,
            'created'
        ));
        
        return items;
    }
}

export class AgentItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly type: 'agent' | 'section' | 'description' | 'model' | 'temperature' | 'maxTokens' | 'enabled' | 'capabilities' | 'specialization' | 'tags' | 'priority' | 'usageCount' | 'lastUsed' | 'created' | 'empty',
        public readonly agent?: Agent,
        public readonly isActive?: boolean,
        public readonly isBuiltin?: boolean
    ) {
        super(label, collapsibleState);
        
        this.setupItem();
    }
    
    private setupItem(): void {
        // Set tooltip
        if (this.type === 'agent' && this.agent) {
            this.tooltip = this.getAgentTooltip();
        } else {
            this.tooltip = this.label;
        }
        
        // Set icon
        this.iconPath = this.getIcon();
        
        // Set context value
        this.contextValue = this.getContextValue();
        
        // Set command
        if (this.type === 'agent' && this.agent) {
            this.command = {
                command: 'copilot-mcp.selectAgent',
                title: 'Select Agent',
                arguments: [this.agent.id]
            };
        }
        
        // Set description for active agent
        if (this.isActive) {
            this.description = 'Active';
        } else if (this.type === 'agent' && this.agent) {
            this.description = this.agent.specialization || this.agent.capabilities[0] || '';
        }
    }
    
    private getAgentTooltip(): string {
        if (!this.agent) return this.label;
        
        const capabilities = this.agent.capabilities.join(', ');
        const tags = this.agent.tags?.join(', ') || 'None';
        
        return `${this.agent.name}
${this.agent.description || 'No description'}

Model: ${this.agent.model}
Temperature: ${this.agent.temperature}
Specialization: ${this.agent.specialization || 'General'}
Capabilities: ${capabilities}
Tags: ${tags}
Priority: ${this.agent.priority || 0}
Usage: ${this.agent.usageCount} times
Enabled: ${this.agent.enabled ? 'Yes' : 'No'}
${this.isActive ? '\n⭐ Currently Active' : ''}
${this.isBuiltin ? '\n🔧 Built-in Agent' : '\n👤 Custom Agent'}`;
    }
    
    private getIcon(): vscode.ThemeIcon | undefined {
        switch (this.type) {
            case 'agent':
                if (this.isActive) {
                    return new vscode.ThemeIcon('star-full', new vscode.ThemeColor('charts.yellow'));
                } else if (this.agent?.enabled) {
                    if (this.isBuiltin) {
                        return new vscode.ThemeIcon('gear', new vscode.ThemeColor('charts.blue'));
                    } else {
                        return new vscode.ThemeIcon('person', new vscode.ThemeColor('charts.green'));
                    }
                } else {
                    return new vscode.ThemeIcon('person', new vscode.ThemeColor('charts.gray'));
                }
            case 'section':
                return new vscode.ThemeIcon('folder');
            case 'description':
                return new vscode.ThemeIcon('info');
            case 'model':
                return new vscode.ThemeIcon('hubot');
            case 'temperature':
                return new vscode.ThemeIcon('thermometer');
            case 'maxTokens':
                return new vscode.ThemeIcon('symbol-number');
            case 'enabled':
                return new vscode.ThemeIcon('check');
            case 'capabilities':
                return new vscode.ThemeIcon('tools');
            case 'specialization':
                return new vscode.ThemeIcon('target');
            case 'tags':
                return new vscode.ThemeIcon('tag');
            case 'priority':
                return new vscode.ThemeIcon('arrow-up');
            case 'usageCount':
                return new vscode.ThemeIcon('graph');
            case 'lastUsed':
                return new vscode.ThemeIcon('clock');
            case 'created':
                return new vscode.ThemeIcon('calendar');
            case 'empty':
                return new vscode.ThemeIcon('warning');
            default:
                return undefined;
        }
    }
    
    private getContextValue(): string {
        if (this.type === 'agent' && this.agent) {
            const status = this.agent.enabled ? 'enabled' : 'disabled';
            const active = this.isActive ? 'active' : 'inactive';
            const builtin = this.isBuiltin ? 'builtin' : 'custom';
            return `agent.${status}.${active}.${builtin}`;
        }
        return this.type;
    }
}
