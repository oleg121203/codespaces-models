"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MCPClient = void 0;
const axios_1 = __importDefault(require("axios"));
class MCPClient {
    constructor(serverUrl) {
        this.serverUrl = serverUrl;
        this.logs = [];
        this.stats = {
            requests: 0,
            intercepted: 0,
            enhanced: 0,
            blocked: 0,
            uptime: 0
        };
        this.httpClient = axios_1.default.create({
            baseURL: serverUrl,
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json'
            }
        });
        this.loadStats();
    }
    async enhancedChat(message, context) {
        try {
            this.stats.requests++;
            const response = await this.httpClient.post('/api/v1/chat/enhanced', {
                message,
                context,
                enhance: true,
                model: 'gpt-4o'
            });
            const result = {
                content: response.data.content,
                model: response.data.model || 'gpt-4o',
                tokens: response.data.usage?.total_tokens || 0,
                processingTime: response.data.processing_time || 0,
                metadata: response.data.metadata
            };
            this.stats.enhanced++;
            return result;
        }
        catch (error) {
            console.error('❌ Enhanced chat error:', error);
            throw new Error(`MCP Chat failed: ${error}`);
        }
    }
    async interceptCopilotRequest(request) {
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
        }
        catch (error) {
            console.error('❌ Copilot intercept error:', error);
            throw error;
        }
    }
    async streamCompletion(prompt, onChunk) {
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
        }
        catch (error) {
            throw error;
        }
    }
    async getStats() {
        try {
            const response = await this.httpClient.get('/api/v1/stats');
            this.stats = { ...this.stats, ...response.data };
            return this.stats;
        }
        catch (error) {
            console.error('❌ Failed to get stats:', error);
            return this.stats;
        }
    }
    async checkServerHealth() {
        try {
            const response = await this.httpClient.get('/api/v1/health');
            return response.status === 200;
        }
        catch (error) {
            return false;
        }
    }
    async getCopilotModels() {
        try {
            const response = await this.httpClient.get('/api/v1/models');
            return response.data.models || [];
        }
        catch (error) {
            console.error('❌ Failed to get models:', error);
            return [];
        }
    }
    async configureMCP(config) {
        try {
            await this.httpClient.post('/api/v1/config', config);
        }
        catch (error) {
            console.error('❌ Failed to configure MCP:', error);
            throw error;
        }
    }
    getLogs() {
        return this.logs;
    }
    clearLogs() {
        this.logs = [];
    }
    async loadStats() {
        try {
            const response = await this.httpClient.get('/api/v1/stats');
            this.stats = response.data;
        }
        catch (error) {
            console.error('❌ Failed to load initial stats:', error);
        }
    }
    // Utility методи
    async testConnection() {
        try {
            const response = await this.httpClient.get('/api/v1/ping');
            return response.data.status === 'ok';
        }
        catch (error) {
            return false;
        }
    }
    async getServerInfo() {
        try {
            const response = await this.httpClient.get('/api/v1/info');
            return response.data;
        }
        catch (error) {
            console.error('❌ Failed to get server info:', error);
            return null;
        }
    }
    disconnect() {
        // No WebSocket to disconnect for now
    }
}
exports.MCPClient = MCPClient;
//# sourceMappingURL=mcpClient.js.map