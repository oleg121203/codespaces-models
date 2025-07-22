import * as WebSocket from 'ws';
import * as http from 'http';
import { EventEmitter } from 'events';

export interface MCPServer {
    id: string;
    name: string;
    endpoint?: string;
    websocket?: string;
}

export interface MCPRequest {
    id?: string;
    type: string;
    method?: string;
    params?: any;
    data?: any;
}

export interface MCPResponse {
    id?: string;
    result?: any;
    error?: string;
    handled?: boolean;
}

export class MCPClient extends EventEmitter {
    private server: MCPServer;
    private ws?: WebSocket;
    private messageQueue: Map<string, { resolve: Function; reject: Function }> = new Map();
    private requestId = 0;
    
    constructor(server: MCPServer) {
        super();
        this.server = server;
    }
    
    async connect(): Promise<void> {
        if (this.server.websocket) {
            await this.connectWebSocket();
        } else if (this.server.endpoint) {
            // HTTP connection is stateless, no need to connect
            console.log(`Using HTTP endpoint: ${this.server.endpoint}`);
        } else {
            throw new Error('No connection method available');
        }
    }
    
    private async connectWebSocket(): Promise<void> {
        return new Promise((resolve, reject) => {
            if (!this.server.websocket) {
                reject(new Error('No WebSocket URL provided'));
                return;
            }
            
            this.ws = new WebSocket(this.server.websocket);
            
            this.ws.on('open', () => {
                console.log(`Connected to MCP server: ${this.server.name}`);
                this.sendHandshake();
                resolve();
            });
            
            this.ws.on('message', (data) => {
                try {
                    const message = JSON.parse(data.toString());
                    this.handleMessage(message);
                } catch (error) {
                    console.error('Failed to parse WebSocket message:', error);
                }
            });
            
            this.ws.on('error', (error) => {
                console.error(`WebSocket error for ${this.server.name}:`, error);
                reject(error);
            });
            
            this.ws.on('close', () => {
                console.log(`WebSocket connection closed for ${this.server.name}`);
                this.ws = undefined;
                this.emit('disconnected');
            });
        });
    }
    
    private sendHandshake(): void {
        this.send({
            type: 'handshake',
            params: {
                version: '1.0',
                capabilities: {
                    tools: true,
                    resources: true,
                    prompts: true,
                    sampling: true
                }
            }
        });
    }
    
    async processRequest(request: MCPRequest): Promise<MCPResponse> {
        const messageId = `msg-${++this.requestId}`;
        
        return new Promise((resolve, reject) => {
            // Store the promise handlers
            this.messageQueue.set(messageId, { resolve, reject });
            
            // Send the request
            this.send({
                id: messageId,
                ...request
            });
            
            // Set timeout
            setTimeout(() => {
                if (this.messageQueue.has(messageId)) {
                    this.messageQueue.delete(messageId);
                    reject(new Error('Request timeout'));
                }
            }, 30000);
        });
    }
    
    async getCapabilities(): Promise<string[]> {
        try {
            const response = await this.processRequest({
                type: 'capabilities'
            });
            
            return response.result?.capabilities || [];
        } catch (error) {
            console.warn('Failed to get capabilities:', error);
            return [];
        }
    }
    
    async generateCompletion(prompt: string, context?: any): Promise<string> {
        const response = await this.processRequest({
            type: 'completion',
            params: {
                prompt,
                context,
                max_tokens: 1000
            }
        });
        
        if (response.error) {
            throw new Error(response.error);
        }
        
        return response.result?.text || '';
    }
    
    async analyzeCode(code: string, language?: string): Promise<any> {
        const response = await this.processRequest({
            type: 'analysis',
            params: {
                code,
                language,
                analysis_type: 'comprehensive'
            }
        });
        
        if (response.error) {
            throw new Error(response.error);
        }
        
        return response.result;
    }
    
    async callTool(toolName: string, params: any): Promise<any> {
        const response = await this.processRequest({
            type: 'tool_call',
            params: {
                tool: toolName,
                arguments: params
            }
        });
        
        if (response.error) {
            throw new Error(response.error);
        }
        
        return response.result;
    }
    
    private send(message: any): void {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(message));
        } else if (this.server.endpoint) {
            // HTTP fallback
            this.sendHTTP(message);
        } else {
            throw new Error('No connection available');
        }
    }
    
    private async sendHTTP(message: any): Promise<void> {
        try {
            const response = await fetch(`${this.server.endpoint}/api/v1/process`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(message)
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const data = await response.json();
            this.handleMessage(data);
        } catch (error) {
            console.error('HTTP request failed:', error);
            
            // Reject pending promise if exists
            if (message.id && this.messageQueue.has(message.id)) {
                const { reject } = this.messageQueue.get(message.id)!;
                this.messageQueue.delete(message.id);
                reject(error);
            }
        }
    }
    
    private handleMessage(message: any): void {
        if (message.id && this.messageQueue.has(message.id)) {
            const { resolve, reject } = this.messageQueue.get(message.id)!;
            this.messageQueue.delete(message.id);
            
            if (message.error) {
                reject(new Error(message.error));
            } else {
                resolve(message);
            }
            return;
        }
        
        // Handle events and notifications
        if (message.type === 'event') {
            this.handleEvent(message);
        } else if (message.type === 'notification') {
            this.handleNotification(message);
        }
    }
    
    private handleEvent(event: any): void {
        switch (event.name) {
            case 'tool_call':
                this.emit('toolCall', event.data);
                break;
            case 'resource_request':
                this.emit('resourceRequest', event.data);
                break;
            case 'context_update':
                this.emit('contextUpdate', event.data);
                break;
            default:
                this.emit('event', event);
        }
    }
    
    private handleNotification(notification: any): void {
        this.emit('notification', notification);
    }
    
    async disconnect(): Promise<void> {
        if (this.ws) {
            this.ws.close();
            this.ws = undefined;
        }
        
        // Reject all pending requests
        for (const [id, { reject }] of this.messageQueue) {
            reject(new Error('Connection closed'));
        }
        this.messageQueue.clear();
        
        this.emit('disconnected');
    }
    
    isConnected(): boolean {
        return (this.ws && this.ws.readyState === WebSocket.OPEN) || 
               Boolean(this.server.endpoint);
    }
}
