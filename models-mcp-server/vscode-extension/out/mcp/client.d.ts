import * as vscode from 'vscode';
import { ConfigManager } from '../utils/config';
import { Logger } from '../utils/logging';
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
export declare class MCPClient implements vscode.Disposable {
    private configManager;
    private logger;
    private transport;
    private isConnected;
    private reconnectAttempts;
    private readonly maxReconnectAttempts;
    private reconnectTimer?;
    constructor(configManager: ConfigManager, logger: Logger);
    connect(): Promise<void>;
    private initialize;
    private attemptReconnect;
    getModels(): Promise<ModelInfo[]>;
    selectModel(request: ModelSelectionRequest): Promise<ModelSelectionResponse>;
    inference(request: InferenceRequest): Promise<InferenceResponse>;
    analyzeImage(imageData: string, modelId?: string): Promise<string>;
    compareModels(task: string, models: string[], input: string): Promise<any>;
    rateModel(modelId: string, rating: number, feedback?: string): Promise<void>;
    getModelRatings(modelId: string): Promise<any>;
    refresh(): Promise<void>;
    getStatus(): Promise<MCPServerStatus>;
    private callTool;
    dispose(): void;
}
//# sourceMappingURL=client.d.ts.map