export interface MCPServerConfig {
    serverPath: string;
    serverArgs: string[];
    autoStart: boolean;
    logLevel: string;
    githubToken?: string;
}
export declare class ConfigManager {
    private readonly configSection;
    getConfiguration(): MCPServerConfig;
    getServerPath(): string;
    getServerArgs(): string[];
    getAutoStart(): boolean;
    getGitHubToken(): string | undefined;
    openConfigurationDialog(): Promise<void>;
    private configureServerPath;
    private configureGitHubToken;
    private configureAutoStart;
    private configureLogLevel;
}
//# sourceMappingURL=config.d.ts.map