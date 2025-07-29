import * as vscode from 'vscode';
import { ConfigManager } from '../utils/config';
import { Logger } from '../utils/logging';
import { MCPTransport } from './transport';

export interface ModelInfo {
    id: string;
    name: string;
    provider: string;
    capabilities: string[];
    costPer1MTokens?: number;
    contextLength?: number;
    description?: string;
    available: boolean;
}

export interface MCPServerStatus {
    connected: boolean;
    modelsCount: number;
    version: string;
    uptime: string;
}

export interface ModelSelectionRequest {
    task: string;
    requirements?: {
        capabilities?: string[];
        maxCost?: number;
        maxLatency?: number;
        provider?: string;
    };
    context?: string;
}

export interface ModelSelectionResponse {
    recommended: ModelInfo[];
    reasoning: string;
    confidence: number;
    alternatives: ModelInfo[];
}

export interface InferenceRequest {
    modelId: string;
    messages: Array<{
        role: 'user' | 'assistant' | 'system';
        content: string;
    }>;
    stream?: boolean;
    maxTokens?: number;
    temperature?: number;
}

export interface InferenceResponse {
    content: string;
    finishReason: string;
    usage: {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    };
    metadata?: any;
}

export class MCPClient implements vscode.Disposable {
    private transport: MCPTransport | null = null;
    private isConnected = false;
    private reconnectAttempts = 0;
    private readonly maxReconnectAttempts = 5;
    private reconnectTimer?: NodeJS.Timeout;

    constructor(
        private configManager: ConfigManager,
        private logger: Logger
    ) {}

    async connect(): Promise<void> {
        try {
            this.logger.info('Connecting to Models MCP Server...');
            
            const serverPath = this.configManager.getServerPath();
            if (!serverPath) {
                throw new Error('MCP Server path not configured. Please configure it in settings.');
            }

            const serverArgs = this.configManager.getServerArgs();
            
            // Create transport connection
            this.transport = new MCPTransport(serverPath, serverArgs, this.logger);
            
            // Set up event handlers
            this.transport.onConnect(() => {
                this.isConnected = true;
                this.reconnectAttempts = 0;
                this.logger.info('Connected to Models MCP Server');
                
                // Initialize the server
                this.initialize();
            });

            this.transport.onDisconnect(() => {
                this.isConnected = false;
                this.logger.warn('Disconnected from Models MCP Server');
                this.attemptReconnect();
            });

            this.transport.onError((error: any) => {
                this.logger.error('MCP Transport error', error);
            });

            // Start the connection
            await this.transport.connect();
            
        } catch (error) {
            this.logger.error('Failed to connect to MCP server', error);
            throw error;
        }
    }

    private async initialize(): Promise<void> {
        try {
            // Initialize the MCP server
            await this.callTool('initialize', {
                githubToken: this.configManager.getGitHubToken()
            });
        } catch (error) {
            this.logger.error('Failed to initialize MCP server', error);
        }
    }

    private attemptReconnect(): void {
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            this.logger.error('Max reconnection attempts reached');
            return;
        }

        const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
        this.reconnectAttempts++;
        
        this.logger.info(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
        
        this.reconnectTimer = setTimeout(() => {
            this.connect().catch(error => {
                this.logger.error('Reconnection failed', error);
            });
        }, delay);
    }

    async getModels(): Promise<ModelInfo[]> {
        return this.callTool('list_models', {});
    }

    async selectModel(request: ModelSelectionRequest): Promise<ModelSelectionResponse> {
        return this.callTool('select_model', request);
    }

    async inference(request: InferenceRequest): Promise<InferenceResponse> {
        return this.callTool('inference', request);
    }

    async analyzeImage(imageData: string, modelId?: string): Promise<string> {
        const request = {
            imageData,
            modelId,
            prompt: "Analyze this image and describe what you see in detail."
        };
        return this.callTool('analyze_image', request);
    }

    async compareModels(task: string, models: string[], input: string): Promise<any> {
        const request = {
            task,
            models,
            input
        };
        return this.callTool('compare_models', request);
    }

    async rateModel(modelId: string, rating: number, feedback?: string): Promise<void> {
        const request = {
            modelId,
            rating,
            feedback
        };
        await this.callTool('rate_model', request);
    }

    async getModelRatings(modelId: string): Promise<any> {
        return this.callTool('get_model_ratings', { modelId });
    }

    async refresh(): Promise<void> {
        if (!this.isConnected) {
            await this.connect();
        } else {
            await this.callTool('refresh_models', {});
        }
    }

    async getStatus(): Promise<MCPServerStatus> {
        if (!this.isConnected) {
            return {
                connected: false,
                modelsCount: 0,
                version: 'Unknown',
                uptime: '0s'
            };
        }

        try {
            const status = await this.callTool('get_status', {});
            return {
                connected: true,
                modelsCount: status.modelsCount || 0,
                version: status.version || 'Unknown',
                uptime: status.uptime || '0s'
            };
        } catch (error) {
            this.logger.error('Failed to get server status', error);
            return {
                connected: false,
                modelsCount: 0,
                version: 'Error',
                uptime: '0s'
            };
        }
    }

    private async callTool(toolName: string, args: any): Promise<any> {
        if (!this.transport || !this.isConnected) {
            throw new Error('Not connected to MCP server');
        }

        try {
            const response = await this.transport.callTool(toolName, args);
            return response;
        } catch (error) {
            this.logger.error(`Failed to call tool ${toolName}`, error);
            throw error;
        }
    }

    dispose(): void {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
        }
        
        if (this.transport) {
            this.transport.dispose();
            this.transport = null;
        }
        
        this.isConnected = false;
    }
}
