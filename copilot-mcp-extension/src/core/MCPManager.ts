import { ChildProcess, spawn } from 'child_process';
import { EventEmitter } from 'events';
import * as vscode from 'vscode';
import { MCPClient } from './MCPClient';

export interface MCPServer {
    id: string;
    name: string;
    command: string;
    args: string[];
    env?: Record<string, string>;
    endpoint?: string;
    websocket?: string;
    enabled: boolean;
    status: 'stopped' | 'starting' | 'running' | 'error';
    process?: ChildProcess;
    client?: MCPClient;
    description?: string;
    version?: string;
    capabilities?: string[];
}

export interface MCPServerConfig {
    name: string;
    command: string;
    args: string[];
    env?: Record<string, string>;
    endpoint?: string;
    websocket?: string;
    enabled?: boolean;
    description?: string;
}

export class MCPManager extends EventEmitter {
    private servers: Map<string, MCPServer> = new Map();
    private context: vscode.ExtensionContext;
    
    constructor(context: vscode.ExtensionContext) {
        super();
        this.context = context;
        this.loadConfiguration();
        this.setupConfigurationWatcher();
    }
    
    private loadConfiguration() {
        const config = vscode.workspace.getConfiguration('copilot-native-enhanced');
        const serversConfig = config.get<Record<string, MCPServerConfig>>('mcpServers', {});
        
        // Clear existing servers
        this.servers.clear();
        
        // Load servers from configuration
        for (const [id, serverConfig] of Object.entries(serversConfig)) {
            const server: MCPServer = {
                id,
                name: serverConfig.name,
                command: serverConfig.command,
                args: serverConfig.args,
                env: serverConfig.env,
                endpoint: serverConfig.endpoint,
                websocket: serverConfig.websocket,
                enabled: serverConfig.enabled ?? true,
                status: 'stopped',
                description: serverConfig.description,
                capabilities: []
            };
            
            this.servers.set(id, server);
        }
        
        this.emit('serversChanged');
    }
    
    private setupConfigurationWatcher() {
        vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration('copilot-native-enhanced.mcpServers')) {
                this.loadConfiguration();
            }
        });
    }
    
    async startServer(serverId: string): Promise<void> {
        const server = this.servers.get(serverId);
        if (!server) {
            throw new Error(`Server ${serverId} not found`);
        }
        
        if (server.status === 'running') {
            return;
        }
        
        server.status = 'starting';
        this.emit('serverStatusChanged', server);
        
        try {
            // Resolve environment variables
            const env = this.resolveEnvironmentVariables(server.env || {});
            
            // Start the process
            server.process = spawn(server.command, server.args, {
                env: { ...process.env, ...env },
                stdio: ['pipe', 'pipe', 'pipe']
            });
            
            // Setup process event handlers
            server.process.on('error', (error) => {
                console.error(`MCP Server ${serverId} process error:`, error);
                server.status = 'error';
                this.emit('serverStatusChanged', server);
                this.emit('serverError', { server, error });
            });
            
            server.process.on('exit', (code, signal) => {
                console.log(`MCP Server ${serverId} exited with code ${code}, signal ${signal}`);
                server.status = 'stopped';
                server.process = undefined;
                server.client = undefined;
                this.emit('serverStatusChanged', server);
            });
            
            // Log output for debugging
            server.process.stdout?.on('data', (data) => {
                console.log(`[${serverId}] stdout:`, data.toString());
            });
            
            server.process.stderr?.on('data', (data) => {
                console.error(`[${serverId}] stderr:`, data.toString());
            });
            
            // Wait a bit for the server to start
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            // Create MCP client
            server.client = new MCPClient(server);
            await server.client.connect();
            
            // Get server capabilities
            try {
                const capabilities = await server.client.getCapabilities();
                server.capabilities = capabilities;
            } catch (error) {
                console.warn(`Failed to get capabilities for ${serverId}:`, error);
            }
            
            server.status = 'running';
            this.emit('serverStatusChanged', server);
            this.emit('serverStarted', server);
            
            console.log(`✅ MCP Server ${serverId} started successfully`);
            
        } catch (error) {
            server.status = 'error';
            this.emit('serverStatusChanged', server);
            this.emit('serverError', { server, error });
            throw error;
        }
    }
    
    async stopServer(serverId: string): Promise<void> {
        const server = this.servers.get(serverId);
        if (!server || server.status === 'stopped') {
            return;
        }
        
        if (server.client) {
            try {
                await server.client.disconnect();
            } catch (error) {
                console.warn(`Error disconnecting MCP client for ${serverId}:`, error);
            }
            server.client = undefined;
        }
        
        if (server.process) {
            server.process.kill('SIGTERM');
            
            // Force kill after 5 seconds
            setTimeout(() => {
                if (server.process && !server.process.killed) {
                    server.process.kill('SIGKILL');
                }
            }, 5000);
            
            server.process = undefined;
        }
        
        server.status = 'stopped';
        this.emit('serverStatusChanged', server);
        this.emit('serverStopped', server);
        
        console.log(`🛑 MCP Server ${serverId} stopped`);
    }
    
    async restartServer(serverId: string): Promise<void> {
        await this.stopServer(serverId);
        await new Promise(resolve => setTimeout(resolve, 1000));
        await this.startServer(serverId);
    }
    
    async addServer(config: MCPServerConfig): Promise<MCPServer> {
        const id = `mcp-${Date.now()}`;
        
        const server: MCPServer = {
            id,
            name: config.name,
            command: config.command,
            args: config.args,
            env: config.env,
            endpoint: config.endpoint,
            websocket: config.websocket,
            enabled: config.enabled ?? true,
            status: 'stopped',
            description: config.description,
            capabilities: []
        };
        
        this.servers.set(id, server);
        
        // Update configuration
        await this.saveConfiguration();
        
        this.emit('serverAdded', server);
        this.emit('serversChanged');
        
        return server;
    }
    
    async removeServer(serverId: string): Promise<void> {
        const server = this.servers.get(serverId);
        if (!server) {
            return;
        }
        
        // Stop the server first
        if (server.status === 'running') {
            await this.stopServer(serverId);
        }
        
        this.servers.delete(serverId);
        
        // Update configuration
        await this.saveConfiguration();
        
        this.emit('serverRemoved', server);
        this.emit('serversChanged');
    }
    
    async updateServer(serverId: string, config: Partial<MCPServerConfig>): Promise<void> {
        const server = this.servers.get(serverId);
        if (!server) {
            throw new Error(`Server ${serverId} not found`);
        }
        
        // Update server properties
        if (config.name) server.name = config.name;
        if (config.command) server.command = config.command;
        if (config.args) server.args = config.args;
        if (config.env) server.env = config.env;
        if (config.endpoint) server.endpoint = config.endpoint;
        if (config.websocket) server.websocket = config.websocket;
        if (config.enabled !== undefined) server.enabled = config.enabled;
        if (config.description) server.description = config.description;
        
        // Update configuration
        await this.saveConfiguration();
        
        this.emit('serverUpdated', server);
        this.emit('serversChanged');
        
        // Restart if running
        if (server.status === 'running') {
            await this.restartServer(serverId);
        }
    }
    
    private async saveConfiguration(): Promise<void> {
        const config = vscode.workspace.getConfiguration('copilot-native-enhanced');
        const serversConfig: Record<string, MCPServerConfig> = {};
        
        for (const [id, server] of this.servers) {
            serversConfig[id] = {
                name: server.name,
                command: server.command,
                args: server.args,
                env: server.env,
                endpoint: server.endpoint,
                websocket: server.websocket,
                enabled: server.enabled,
                description: server.description
            };
        }
        
        await config.update('mcpServers', serversConfig, vscode.ConfigurationTarget.Global);
    }
    
    private resolveEnvironmentVariables(env: Record<string, string>): Record<string, string> {
        const resolved: Record<string, string> = {};
        
        for (const [key, value] of Object.entries(env)) {
            // Resolve ${env:VARIABLE_NAME} syntax
            resolved[key] = value.replace(/\$\{env:([^}]+)\}/g, (match, envVar) => {
                return process.env[envVar] || match;
            });
        }
        
        return resolved;
    }
    
    getServers(): MCPServer[] {
        return Array.from(this.servers.values());
    }
    
    getServer(serverId: string): MCPServer | undefined {
        return this.servers.get(serverId);
    }
    
    getRunningServers(): MCPServer[] {
        return this.getServers().filter(server => server.status === 'running');
    }
    
    async processRequest(request: any): Promise<any> {
        const runningServers = this.getRunningServers();
        
        if (runningServers.length === 0) {
            throw new Error('No running MCP servers available');
        }
        
        // Try each server until one handles the request
        for (const server of runningServers) {
            if (server.client) {
                try {
                    const response = await server.client.processRequest(request);
                    if (response && !response.error) {
                        return response;
                    }
                } catch (error) {
                    console.warn(`MCP server ${server.id} failed to process request:`, error);
                }
            }
        }
        
        throw new Error('No MCP server could process the request');
    }
    
    dispose(): void {
        // Stop all running servers
        const promises = this.getRunningServers().map(server => 
            this.stopServer(server.id).catch(error => 
                console.error(`Error stopping server ${server.id}:`, error)
            )
        );
        
        Promise.all(promises).then(() => {
            console.log('All MCP servers stopped');
        });
        
        this.removeAllListeners();
    }
}
