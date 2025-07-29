import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import { Logger } from '../utils/logging';

export interface MCPMessage {
    jsonrpc: string;
    id?: string | number;
    method?: string;
    params?: any;
    result?: any;
    error?: {
        code: number;
        message: string;
        data?: any;
    };
}

export class MCPTransport extends EventEmitter {
    private process: ChildProcess | null = null;
    private messageId = 0;
    private pendingRequests = new Map<string | number, {
        resolve: (value: any) => void;
        reject: (error: Error) => void;
        timer: NodeJS.Timeout;
    }>();
    private readonly requestTimeout = 30000; // 30 seconds

    constructor(
        private serverPath: string,
        private serverArgs: string[],
        private logger: Logger
    ) {
        super();
    }

    onConnect(callback: () => void): void {
        this.on('connect', callback);
    }

    onDisconnect(callback: () => void): void {
        this.on('disconnect', callback);
    }

    onError(callback: (error: any) => void): void {
        this.on('error', callback);
    }

    async connect(): Promise<void> {
        return new Promise((resolve, reject) => {
            try {
                this.logger.debug(`Starting MCP server: ${this.serverPath} ${this.serverArgs.join(' ')}`);
                
                this.process = spawn(this.serverPath, this.serverArgs, {
                    stdio: ['pipe', 'pipe', 'pipe'],
                    env: {
                        ...process.env,
                        // Add any required environment variables
                    }
                });

                if (!this.process.stdout || !this.process.stdin || !this.process.stderr) {
                    throw new Error('Failed to create stdio pipes');
                }

                // Handle stdout (MCP messages)
                let buffer = '';
                this.process.stdout.on('data', (data: Buffer) => {
                    buffer += data.toString();
                    
                    // Process complete JSON messages
                    let lines = buffer.split('\\n');
                    buffer = lines.pop() || ''; // Keep incomplete line in buffer
                    
                    for (const line of lines) {
                        if (line.trim()) {
                            try {
                                const message: MCPMessage = JSON.parse(line.trim());
                                this.handleMessage(message);
                            } catch (error) {
                                this.logger.error('Failed to parse MCP message', error, line);
                            }
                        }
                    }
                });

                // Handle stderr (logs)
                this.process.stderr.on('data', (data: Buffer) => {
                    const lines = data.toString().split('\\n');
                    for (const line of lines) {
                        if (line.trim()) {
                            this.logger.debug(`MCP Server: ${line.trim()}`);
                        }
                    }
                });

                // Handle process events
                this.process.on('error', (error) => {
                    this.logger.error('MCP Server process error', error);
                    this.emit('error', error);
                    reject(error);
                });

                this.process.on('exit', (code, signal) => {
                    this.logger.info(`MCP Server exited with code ${code}, signal ${signal}`);
                    this.emit('disconnect');
                });

                // Send initialize request
                setTimeout(async () => {
                    try {
                        await this.sendRequest('initialize', {
                            protocolVersion: '2024-11-05',
                            capabilities: {
                                tools: {}
                            },
                            clientInfo: {
                                name: 'models-mcp-copilot',
                                version: '0.1.0'
                            }
                        });
                        
                        this.emit('connect');
                        resolve();
                    } catch (error) {
                        reject(error);
                    }
                }, 1000);

            } catch (error) {
                reject(error);
            }
        });
    }

    private handleMessage(message: MCPMessage): void {
        this.logger.debug('Received MCP message', message);

        // Handle responses to our requests
        if (message.id !== undefined && this.pendingRequests.has(message.id)) {
            const pending = this.pendingRequests.get(message.id)!;
            this.pendingRequests.delete(message.id);
            clearTimeout(pending.timer);

            if (message.error) {
                pending.reject(new Error(`MCP Error: ${message.error.message}`));
            } else {
                pending.resolve(message.result);
            }
            return;
        }

        // Handle notifications and requests from server
        if (message.method) {
            this.handleServerMessage(message);
        }
    }

    private handleServerMessage(message: MCPMessage): void {
        // Handle server-initiated messages (notifications, requests)
        switch (message.method) {
            case 'notifications/progress':
                this.emit('progress', message.params);
                break;
            case 'notifications/message':
                this.logger.info('Server message', message.params);
                break;
            default:
                this.logger.debug('Unhandled server message', message);
                break;
        }
    }

    private async sendMessage(message: MCPMessage): Promise<void> {
        if (!this.process || !this.process.stdin) {
            throw new Error('Not connected to MCP server');
        }

        const messageStr = JSON.stringify(message) + '\\n';
        this.logger.debug('Sending MCP message', message);
        
        return new Promise((resolve, reject) => {
            this.process!.stdin!.write(messageStr, (error) => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
        });
    }

    private async sendRequest(method: string, params: any): Promise<any> {
        return new Promise((resolve, reject) => {
            const id = ++this.messageId;
            
            const timer = setTimeout(() => {
                this.pendingRequests.delete(id);
                reject(new Error(`Request timeout: ${method}`));
            }, this.requestTimeout);

            this.pendingRequests.set(id, { resolve, reject, timer });

            const message: MCPMessage = {
                jsonrpc: '2.0',
                id,
                method,
                params
            };

            this.sendMessage(message).catch(reject);
        });
    }

    async callTool(toolName: string, args: any): Promise<any> {
        return this.sendRequest('tools/call', {
            name: toolName,
            arguments: args
        });
    }

    async listTools(): Promise<any> {
        return this.sendRequest('tools/list', {});
    }

    async getServerInfo(): Promise<any> {
        return this.sendRequest('initialize', {
            protocolVersion: '2024-11-05'
        });
    }

    dispose(): void {
        // Clear all pending requests
        for (const [id, pending] of this.pendingRequests) {
            clearTimeout(pending.timer);
            pending.reject(new Error('Transport disposed'));
        }
        this.pendingRequests.clear();

        // Close the process
        if (this.process) {
            this.process.kill('SIGTERM');
            
            // Force kill after 5 seconds
            setTimeout(() => {
                if (this.process && !this.process.killed) {
                    this.process.kill('SIGKILL');
                }
            }, 5000);
            
            this.process = null;
        }

        this.removeAllListeners();
    }
}
