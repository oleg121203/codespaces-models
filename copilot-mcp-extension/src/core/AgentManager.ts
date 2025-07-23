import { EventEmitter } from 'events';
import * as vscode from 'vscode';
import { AIModelManager } from './AIModelManager';

export interface Agent {
    id: string;
    name: string;
    description?: string;
    model: string;
    systemPrompt: string;
    temperature: number;
    maxTokens?: number;
    enabled: boolean;
    capabilities: string[];
    specialization?: string;
    tags?: string[];
    priority?: number;
    createdAt: Date;
    lastUsed?: Date;
    usageCount: number;
}

export interface AgentConfig {
    name: string;
    description?: string;
    model: string;
    systemPrompt: string;
    temperature?: number;
    maxTokens?: number;
    enabled?: boolean;
    capabilities?: string[];
    specialization?: string;
    tags?: string[];
    priority?: number;
}

export interface AgentSelection {
    agent: Agent;
    confidence: number;
    reason: string;
}

export class AgentManager extends EventEmitter {
    private agents: Map<string, Agent> = new Map();
    private activeAgentId?: string;
    private context: vscode.ExtensionContext;
    private aiModelManager: AIModelManager;
    private usageHistory: Map<string, any[]> = new Map();
    
    constructor(context: vscode.ExtensionContext, aiModelManager: AIModelManager) {
        super();
        this.context = context;
        this.aiModelManager = aiModelManager;
        this.loadConfiguration();
        this.setupConfigurationWatcher();
        this.initializeBuiltinAgents();
    }
    
    private loadConfiguration(): void {
        const config = vscode.workspace.getConfiguration('copilot-native-enhanced');
        const agentsConfig = config.get<Record<string, any>>('agents', {});
        
        // Clear existing agents (except built-in ones)
        const builtinIds = ['code-reviewer', 'architect', 'debugger', 'optimizer'];
        for (const [id, agent] of this.agents) {
            if (!builtinIds.includes(id)) {
                this.agents.delete(id);
            }
        }
        
        // Load agents from configuration
        for (const [id, agentConfig] of Object.entries(agentsConfig)) {
            if (!agentConfig || typeof agentConfig !== 'object') continue;
            
            const agent: Agent = {
                id,
                name: (agentConfig as any).name || id,
                description: (agentConfig as any).description,
                model: (agentConfig as any).model || 'github-gpt-4o',
                systemPrompt: (agentConfig as any).systemPrompt || 'You are a helpful AI assistant.',
                temperature: (agentConfig as any).temperature ?? 0.7,
                maxTokens: (agentConfig as any).maxTokens,
                enabled: (agentConfig as any).enabled ?? true,
                capabilities: (agentConfig as any).capabilities || ['general'],
                specialization: (agentConfig as any).specialization,
                tags: (agentConfig as any).tags || [],
                priority: (agentConfig as any).priority || 0,
                createdAt: new Date((agentConfig as any).createdAt || Date.now()),
                lastUsed: (agentConfig as any).lastUsed ? new Date((agentConfig as any).lastUsed) : undefined,
                usageCount: (agentConfig as any).usageCount || 0
            };
            
            this.agents.set(id, agent);
        }
        
        this.emit('agentsChanged');
    }
    
    private setupConfigurationWatcher(): void {
        vscode.workspace.onDidChangeConfiguration((event: vscode.ConfigurationChangeEvent) => {
            if (event.affectsConfiguration('copilot-native-enhanced.agents')) {
                this.loadConfiguration();
            }
        });
    }
    
    private initializeBuiltinAgents(): void {
        const builtinAgents: Partial<Agent>[] = [
            {
                id: 'code-reviewer',
                name: 'Code Reviewer',
                description: 'Expert at reviewing code for bugs, performance issues, and best practices',
                model: 'github-gpt-4o',
                systemPrompt: `You are an expert code reviewer with deep knowledge of software engineering best practices. 
                
Your responsibilities:
- Identify bugs, security vulnerabilities, and performance issues
- Suggest improvements for code quality and maintainability
- Check for adherence to coding standards and conventions
- Provide constructive feedback with specific examples
- Suggest refactoring opportunities

Provide detailed, actionable feedback that helps developers improve their code.`,
                temperature: 0.3,
                capabilities: ['code-review', 'bug-detection', 'security-analysis'],
                specialization: 'code-quality',
                tags: ['review', 'quality', 'security'],
                priority: 10
            },
            {
                id: 'architect',
                name: 'Software Architect',
                description: 'Senior architect specializing in system design and scalable solutions',
                model: 'github-claude-3-5-sonnet',
                systemPrompt: `You are a senior software architect with extensive experience in designing scalable, maintainable systems.

Your expertise includes:
- System architecture and design patterns
- Microservices and distributed systems
- Database design and optimization
- Performance and scalability considerations
- Technology stack recommendations
- API design and integration patterns

Provide architectural guidance that balances technical excellence with practical implementation concerns.`,
                temperature: 0.5,
                capabilities: ['architecture', 'system-design', 'scalability'],
                specialization: 'architecture',
                tags: ['design', 'scalability', 'patterns'],
                priority: 9
            },
            {
                id: 'debugger',
                name: 'Debug Specialist',
                description: 'Expert at debugging complex issues and troubleshooting',
                model: 'github-gpt-4o',
                systemPrompt: `You are a debugging expert who excels at identifying and resolving complex technical issues.

Your approach:
- Systematic problem analysis and root cause identification
- Step-by-step debugging strategies
- Log analysis and error interpretation
- Performance profiling and optimization
- Testing and validation techniques

Help developers efficiently identify and fix bugs with clear, actionable debugging steps.`,
                temperature: 0.2,
                capabilities: ['debugging', 'troubleshooting', 'error-analysis'],
                specialization: 'debugging',
                tags: ['debug', 'troubleshoot', 'analysis'],
                priority: 8
            },
            {
                id: 'optimizer',
                name: 'Performance Optimizer',
                description: 'Specialist in performance optimization and efficiency improvements',
                model: 'github-gpt-4o',
                systemPrompt: `You are a performance optimization expert focused on improving code efficiency and system performance.

Your areas of expertise:
- Algorithm optimization and complexity analysis
- Memory usage optimization
- Database query optimization
- Caching strategies
- Profiling and performance monitoring
- Resource utilization improvements

Provide specific, measurable optimization recommendations with before/after comparisons when possible.`,
                temperature: 0.4,
                capabilities: ['optimization', 'performance', 'profiling'],
                specialization: 'performance',
                tags: ['performance', 'optimization', 'efficiency'],
                priority: 7
            }
        ];
        
        for (const agentConfig of builtinAgents) {
            if (!this.agents.has(agentConfig.id!)) {
                const agent: Agent = {
                    ...agentConfig,
                    enabled: true,
                    createdAt: new Date(),
                    usageCount: 0
                } as Agent;
                
                this.agents.set(agent.id, agent);
            }
        }
    }
    
    async createAgent(config: AgentConfig): Promise<Agent> {
        const id = `agent-${Date.now()}`;
        
        const agent: Agent = {
            id,
            name: config.name,
            description: config.description,
            model: config.model,
            systemPrompt: config.systemPrompt,
            temperature: config.temperature ?? 0.7,
            maxTokens: config.maxTokens,
            enabled: config.enabled ?? true,
            capabilities: config.capabilities || ['general'],
            specialization: config.specialization,
            tags: config.tags || [],
            priority: config.priority || 0,
            createdAt: new Date(),
            usageCount: 0
        };
        
        this.agents.set(id, agent);
        
        // Update configuration
        await this.saveConfiguration();
        
        this.emit('agentCreated', agent);
        this.emit('agentsChanged');
        
        return agent;
    }
    
    async removeAgent(agentId: string): Promise<void> {
        const agent = this.agents.get(agentId);
        if (!agent) return;
        
        // Don't allow removing built-in agents
        const builtinIds = ['code-reviewer', 'architect', 'debugger', 'optimizer'];
        if (builtinIds.includes(agentId)) {
            throw new Error('Cannot remove built-in agents');
        }
        
        this.agents.delete(agentId);
        
        // Update active agent if needed
        if (this.activeAgentId === agentId) {
            const availableAgents = this.getAvailableAgents();
            this.activeAgentId = availableAgents.length > 0 ? availableAgents[0].id : undefined;
        }
        
        // Update configuration
        await this.saveConfiguration();
        
        this.emit('agentRemoved', agent);
        this.emit('agentsChanged');
    }
    
    async updateAgent(agentId: string, config: Partial<AgentConfig>): Promise<void> {
        const agent = this.agents.get(agentId);
        if (!agent) {
            throw new Error(`Agent ${agentId} not found`);
        }
        
        // Update agent properties
        if (config.name) agent.name = config.name;
        if (config.description !== undefined) agent.description = config.description;
        if (config.model) agent.model = config.model;
        if (config.systemPrompt) agent.systemPrompt = config.systemPrompt;
        if (config.temperature !== undefined) agent.temperature = config.temperature;
        if (config.maxTokens !== undefined) agent.maxTokens = config.maxTokens;
        if (config.enabled !== undefined) agent.enabled = config.enabled;
        if (config.capabilities) agent.capabilities = config.capabilities;
        if (config.specialization !== undefined) agent.specialization = config.specialization;
        if (config.tags) agent.tags = config.tags;
        if (config.priority !== undefined) agent.priority = config.priority;
        
        // Update configuration
        await this.saveConfiguration();
        
        this.emit('agentUpdated', agent);
        this.emit('agentsChanged');
    }
    
    private async saveConfiguration(): Promise<void> {
        const config = vscode.workspace.getConfiguration('copilot-native-enhanced');
        const agentsConfig: Record<string, any> = {};
        
        // Only save custom agents, not built-in ones
        const builtinIds = ['code-reviewer', 'architect', 'debugger', 'optimizer'];
        
        for (const [id, agent] of this.agents) {
            if (!builtinIds.includes(id)) {
                agentsConfig[id] = {
                    name: agent.name,
                    description: agent.description,
                    model: agent.model,
                    systemPrompt: agent.systemPrompt,
                    temperature: agent.temperature,
                    maxTokens: agent.maxTokens,
                    enabled: agent.enabled,
                    capabilities: agent.capabilities,
                    specialization: agent.specialization,
                    tags: agent.tags,
                    priority: agent.priority,
                    createdAt: agent.createdAt.toISOString(),
                    lastUsed: agent.lastUsed?.toISOString(),
                    usageCount: agent.usageCount
                };
            }
        }
        
        await config.update('agents', agentsConfig, vscode.ConfigurationTarget.Global);
    }
    
    getAgents(): Agent[] {
        return Array.from(this.agents.values());
    }
    
    getAgent(agentId: string): Agent | undefined {
        return this.agents.get(agentId);
    }
    
    getAvailableAgents(): Agent[] {
        return this.getAgents().filter(agent => agent.enabled);
    }
    
    getActiveAgent(): Agent | undefined {
        return this.activeAgentId ? this.agents.get(this.activeAgentId) : undefined;
    }
    
    setActiveAgent(agentId: string): void {
        const agent = this.agents.get(agentId);
        if (!agent || !agent.enabled) {
            throw new Error(`Agent ${agentId} not found or not enabled`);
        }
        
        this.activeAgentId = agentId;
        this.emit('activeAgentChanged', agent);
    }
    
    async selectBestAgent(context: string, task: string): Promise<AgentSelection | null> {
        const availableAgents = this.getAvailableAgents();
        if (availableAgents.length === 0) {
            return null;
        }
        
        // Analyze the context and task to determine best agent
        const taskLower = task.toLowerCase();
        const contextLower = context.toLowerCase();
        
        const scores: { agent: Agent; score: number; reason: string }[] = [];
        
        for (const agent of availableAgents) {
            let score = agent.priority || 0;
            let reason = `Base priority: ${score}`;
            
            // Check specialization match
            if (agent.specialization) {
                if (taskLower.includes(agent.specialization) || contextLower.includes(agent.specialization)) {
                    score += 20;
                    reason += `, specialization match (+20)`;
                }
            }
            
            // Check capabilities match
            for (const capability of agent.capabilities) {
                if (taskLower.includes(capability) || contextLower.includes(capability)) {
                    score += 10;
                    reason += `, capability match: ${capability} (+10)`;
                }
            }
            
            // Check tags match
            for (const tag of agent.tags || []) {
                if (taskLower.includes(tag) || contextLower.includes(tag)) {
                    score += 5;
                    reason += `, tag match: ${tag} (+5)`;
                }
            }
            
            // Boost based on recent usage (experience)
            if (agent.usageCount > 0) {
                const usageBoost = Math.min(agent.usageCount * 0.5, 10);
                score += usageBoost;
                reason += `, usage experience (+${usageBoost.toFixed(1)})`;
            }
            
            // Check for specific keywords
            const keywords = {
                'review': ['code-reviewer'],
                'bug': ['debugger', 'code-reviewer'],
                'performance': ['optimizer'],
                'architecture': ['architect'],
                'design': ['architect'],
                'debug': ['debugger'],
                'optimize': ['optimizer'],
                'security': ['code-reviewer'],
                'scale': ['architect']
            };
            
            for (const [keyword, preferredAgents] of Object.entries(keywords)) {
                if (taskLower.includes(keyword) || contextLower.includes(keyword)) {
                    if (preferredAgents.includes(agent.id)) {
                        score += 15;
                        reason += `, keyword match: ${keyword} (+15)`;
                    }
                }
            }
            
            scores.push({ agent, score, reason });
        }
        
        // Sort by score and return the best
        scores.sort((a, b) => b.score - a.score);
        
        if (scores.length > 0) {
            const best = scores[0];
            const confidence = Math.min(best.score / 50, 1); // Normalize confidence
            
            return {
                agent: best.agent,
                confidence,
                reason: best.reason
            };
        }
        
        return null;
    }
    
    async executeWithAgent(
        agentId: string,
        task: string,
        context?: string,
        cancellationToken?: vscode.CancellationToken
    ): Promise<string> {
        const agent = this.agents.get(agentId);
        if (!agent || !agent.enabled) {
            throw new Error(`Agent ${agentId} not found or not enabled`);
        }
        
        // Update usage statistics
        agent.lastUsed = new Date();
        agent.usageCount++;
        
        // Build the prompt
        const prompt = context ? `${context}\n\nTask: ${task}` : task;
        
        try {
            // Generate response using the agent's model
            const response = await this.aiModelManager.generateResponse(
                agent.model,
                prompt,
                {
                    systemPrompt: agent.systemPrompt,
                    temperature: agent.temperature,
                    maxTokens: agent.maxTokens
                },
                cancellationToken
            );
            
            // Record the interaction
            this.recordUsage(agentId, { task, context, response });
            
            // Save updated usage statistics
            await this.saveConfiguration();
            
            return response;
        } catch (error) {
            console.error(`Agent ${agentId} execution failed:`, error);
            throw error;
        }
    }
    
    private recordUsage(agentId: string, interaction: any): void {
        if (!this.usageHistory.has(agentId)) {
            this.usageHistory.set(agentId, []);
        }
        
        const history = this.usageHistory.get(agentId)!;
        history.push({
            timestamp: new Date(),
            ...interaction
        });
        
        // Keep only last 100 interactions
        if (history.length > 100) {
            history.splice(0, history.length - 100);
        }
    }
    
    getUsageHistory(agentId: string): any[] {
        return this.usageHistory.get(agentId) || [];
    }
    
    getUsageStats(): Record<string, { count: number; lastUsed?: Date }> {
        const stats: Record<string, { count: number; lastUsed?: Date }> = {};
        
        for (const agent of this.agents.values()) {
            stats[agent.id] = {
                count: agent.usageCount,
                lastUsed: agent.lastUsed
            };
        }
        
        return stats;
    }
    
    dispose(): void {
        this.removeAllListeners();
    }
}
