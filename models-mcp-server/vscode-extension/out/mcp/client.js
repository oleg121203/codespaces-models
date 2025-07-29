"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MCPClient = void 0;
const transport_1 = require("./transport");
class MCPClient {
    configManager;
    logger;
    transport = null;
    isConnected = false;
    reconnectAttempts = 0;
    maxReconnectAttempts = 5;
    reconnectTimer;
    constructor(configManager, logger) {
        this.configManager = configManager;
        this.logger = logger;
    }
    async connect() {
        try {
            this.logger.info('Connecting to Models MCP Server...');
            const serverPath = this.configManager.getServerPath();
            if (!serverPath) {
                throw new Error('MCP Server path not configured. Please configure it in settings.');
            }
            const serverArgs = this.configManager.getServerArgs();
            // Create transport connection
            this.transport = new transport_1.MCPTransport(serverPath, serverArgs, this.logger);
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
            this.transport.onError((error) => {
                this.logger.error('MCP Transport error', error);
            });
            // Start the connection
            await this.transport.connect();
        }
        catch (error) {
            this.logger.error('Failed to connect to MCP server', error);
            throw error;
        }
    }
    async initialize() {
        try {
            // Initialize the MCP server
            await this.callTool('initialize', {
                githubToken: this.configManager.getGitHubToken()
            });
        }
        catch (error) {
            this.logger.error('Failed to initialize MCP server', error);
        }
    }
    attemptReconnect() {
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
    async getModels() {
        return this.callTool('list_models', {});
    }
    async selectModel(request) {
        return this.callTool('select_model', request);
    }
    async inference(request) {
        return this.callTool('inference', request);
    }
    async analyzeImage(imageData, modelId) {
        const request = {
            imageData,
            modelId,
            prompt: "Analyze this image and describe what you see in detail."
        };
        return this.callTool('analyze_image', request);
    }
    async compareModels(task, models, input) {
        const request = {
            task,
            models,
            input
        };
        return this.callTool('compare_models', request);
    }
    async rateModel(modelId, rating, feedback) {
        const request = {
            modelId,
            rating,
            feedback
        };
        await this.callTool('rate_model', request);
    }
    async getModelRatings(modelId) {
        return this.callTool('get_model_ratings', { modelId });
    }
    async refresh() {
        if (!this.isConnected) {
            await this.connect();
        }
        else {
            await this.callTool('refresh_models', {});
        }
    }
    async getStatus() {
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
        }
        catch (error) {
            this.logger.error('Failed to get server status', error);
            return {
                connected: false,
                modelsCount: 0,
                version: 'Error',
                uptime: '0s'
            };
        }
    }
    async callTool(toolName, args) {
        if (!this.transport || !this.isConnected) {
            throw new Error('Not connected to MCP server');
        }
        try {
            const response = await this.transport.callTool(toolName, args);
            return response;
        }
        catch (error) {
            this.logger.error(`Failed to call tool ${toolName}`, error);
            throw error;
        }
    }
    dispose() {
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
exports.MCPClient = MCPClient;
//# sourceMappingURL=client.js.map