"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MCPTransport = void 0;
const child_process_1 = require("child_process");
const events_1 = require("events");
class MCPTransport extends events_1.EventEmitter {
    serverPath;
    serverArgs;
    logger;
    process = null;
    messageId = 0;
    pendingRequests = new Map();
    requestTimeout = 30000; // 30 seconds
    constructor(serverPath, serverArgs, logger) {
        super();
        this.serverPath = serverPath;
        this.serverArgs = serverArgs;
        this.logger = logger;
    }
    onConnect(callback) {
        this.on('connect', callback);
    }
    onDisconnect(callback) {
        this.on('disconnect', callback);
    }
    onError(callback) {
        this.on('error', callback);
    }
    async connect() {
        return new Promise((resolve, reject) => {
            try {
                this.logger.debug(`Starting MCP server: ${this.serverPath} ${this.serverArgs.join(' ')}`);
                this.process = (0, child_process_1.spawn)(this.serverPath, this.serverArgs, {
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
                this.process.stdout.on('data', (data) => {
                    buffer += data.toString();
                    // Process complete JSON messages
                    let lines = buffer.split('\\n');
                    buffer = lines.pop() || ''; // Keep incomplete line in buffer
                    for (const line of lines) {
                        if (line.trim()) {
                            try {
                                const message = JSON.parse(line.trim());
                                this.handleMessage(message);
                            }
                            catch (error) {
                                this.logger.error('Failed to parse MCP message', error, line);
                            }
                        }
                    }
                });
                // Handle stderr (logs)
                this.process.stderr.on('data', (data) => {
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
                    }
                    catch (error) {
                        reject(error);
                    }
                }, 1000);
            }
            catch (error) {
                reject(error);
            }
        });
    }
    handleMessage(message) {
        this.logger.debug('Received MCP message', message);
        // Handle responses to our requests
        if (message.id !== undefined && this.pendingRequests.has(message.id)) {
            const pending = this.pendingRequests.get(message.id);
            this.pendingRequests.delete(message.id);
            clearTimeout(pending.timer);
            if (message.error) {
                pending.reject(new Error(`MCP Error: ${message.error.message}`));
            }
            else {
                pending.resolve(message.result);
            }
            return;
        }
        // Handle notifications and requests from server
        if (message.method) {
            this.handleServerMessage(message);
        }
    }
    handleServerMessage(message) {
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
    async sendMessage(message) {
        if (!this.process || !this.process.stdin) {
            throw new Error('Not connected to MCP server');
        }
        const messageStr = JSON.stringify(message) + '\\n';
        this.logger.debug('Sending MCP message', message);
        return new Promise((resolve, reject) => {
            this.process.stdin.write(messageStr, (error) => {
                if (error) {
                    reject(error);
                }
                else {
                    resolve();
                }
            });
        });
    }
    async sendRequest(method, params) {
        return new Promise((resolve, reject) => {
            const id = ++this.messageId;
            const timer = setTimeout(() => {
                this.pendingRequests.delete(id);
                reject(new Error(`Request timeout: ${method}`));
            }, this.requestTimeout);
            this.pendingRequests.set(id, { resolve, reject, timer });
            const message = {
                jsonrpc: '2.0',
                id,
                method,
                params
            };
            this.sendMessage(message).catch(reject);
        });
    }
    async callTool(toolName, args) {
        return this.sendRequest('tools/call', {
            name: toolName,
            arguments: args
        });
    }
    async listTools() {
        return this.sendRequest('tools/list', {});
    }
    async getServerInfo() {
        return this.sendRequest('initialize', {
            protocolVersion: '2024-11-05'
        });
    }
    dispose() {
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
exports.MCPTransport = MCPTransport;
//# sourceMappingURL=transport.js.map