import axios, { AxiosInstance } from 'axios';

export interface MCPRequest {
    type: 'chat' | 'completion' | 'intercept';
    content: string;
    context?: any;
    model?: string;
    stream?: boolean;
}

export interface MCPResponse {
    content: string;
    model: string;
    tokens: number;
    processingTime: number;
    metadata?: any;
}

export interface MCPStats {
    requests: number;
    intercepted: number;
    enhanced: number;
    blocked: number;
    uptime: number;
    chatRequests?: number;
    completionRequests?: number;
    streamRequests?: number;
    apiCalls?: number;
    inlineCompletions?: number;
    chatCommands?: number;
    codeActions?: number;
    otherIntercepts?: number;
    gpt4Enhanced?: number;
    claudeEnhanced?: number;
    customEnhanced?: number;
    contextAdded?: number;
}

export class MCPClient {
    private httpClient: AxiosInstance;
    private logs: any[] = [];
    private stats: MCPStats = {
        requests: 0,
        intercepted: 0,
        enhanced: 0,
        blocked: 0,
        uptime: 0
    };

    constructor(private serverUrl: string) {
        this.httpClient = axios.create({
            baseURL: serverUrl,
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json'
            }
        });

        this.loadStats();
    }

    async enhancedChat(message: string, context?: any): Promise<MCPResponse> {
        try {
            this.stats.requests++;
            
            const response = await this.httpClient.post('/api/v1/chat/enhanced', {
                message,
                context,
                enhance: true,
                model: 'gpt-4o'
            });

            const result: MCPResponse = {
                content: response.data.content,
                model: response.data.model || 'gpt-4o',
                tokens: response.data.usage?.total_tokens || 0,
                processingTime: response.data.processing_time || 0,
                metadata: response.data.metadata
            };

            this.stats.enhanced++;
            return result;
        } catch (error) {
            console.error('❌ Enhanced chat error:', error);
            throw new Error(`MCP Chat failed: ${error}`);
        }
    }

    async interceptCopilotRequest(request: any): Promise<any> {
        try {
            this.stats.intercepted++;
            
            const response = await this.httpClient.post('/api/v1/copilot/intercept', {
                original_request: request,
                enhance: true,
                context: {
                    timestamp: new Date().toISOString(),
                    source: 'vscode_extension'
                }
            });

            if (response.data.blocked) {
                this.stats.blocked++;
                throw new Error(`Request blocked: ${response.data.reason}`);
            }

            this.stats.enhanced++;
            return response.data;
        } catch (error) {
            console.error('❌ Copilot intercept error:', error);
            throw error;
        }
    }

    async streamCompletion(prompt: string, onChunk: (chunk: string) => void): Promise<void> {
        // Fallback to regular completion for now
        try {
            const response = await this.enhancedChat(prompt);
            
            // Simulate streaming by splitting the response
            const words = response.content.split(' ');
            for (let i = 0; i < words.length; i++) {
                setTimeout(() => {
                    onChunk(words[i] + (i < words.length - 1 ? ' ' : ''));
                }, i * 50); // 50ms delay between words
            }
        } catch (error) {
            throw error;
        }
    }

    async getStats(): Promise<MCPStats> {
        try {
            const response = await this.httpClient.get('/api/v1/stats');
            this.stats = { ...this.stats, ...response.data };
            return this.stats;
        } catch (error) {
            console.error('❌ Failed to get stats:', error);
            return this.stats;
        }
    }

    async checkServerHealth(): Promise<boolean> {
        try {
            const response = await this.httpClient.get('/api/v1/health');
            return response.status === 200;
        } catch (error) {
            return false;
        }
    }

    async getCopilotModels(): Promise<string[]> {
        try {
            const response = await this.httpClient.get('/api/v1/models');
            return response.data.models || [];
        } catch (error) {
            console.error('❌ Failed to get models:', error);
            return [];
        }
    }

    async configureMCP(config: any): Promise<void> {
        try {
            await this.httpClient.post('/api/v1/config', config);
        } catch (error) {
            console.error('❌ Failed to configure MCP:', error);
            throw error;
        }
    }

    getLogs(): any[] {
        return this.logs;
    }

    clearLogs(): void {
        this.logs = [];
    }

    private async loadStats(): Promise<void> {
        try {
            const response = await this.httpClient.get('/api/v1/stats');
            this.stats = response.data;
        } catch (error) {
            console.error('❌ Failed to load initial stats:', error);
        }
    }

    // Utility методи
    async testConnection(): Promise<boolean> {
        try {
            const response = await this.httpClient.get('/api/v1/ping');
            return response.data.status === 'ok';
        } catch (error) {
            return false;
        }
    }

    async getServerInfo(): Promise<any> {
        try {
            const response = await this.httpClient.get('/api/v1/info');
            return response.data;
        } catch (error) {
            console.error('❌ Failed to get server info:', error);
            return null;
        }
    }

    disconnect(): void {
        // No WebSocket to disconnect for now
    }
}
