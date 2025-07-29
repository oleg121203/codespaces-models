export declare enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3
}
export declare class Logger {
    private name;
    private channel;
    private logLevel;
    constructor(name: string);
    private getLogLevelFromConfig;
    private log;
    debug(message: string, ...args: any[]): void;
    info(message: string, ...args: any[]): void;
    warn(message: string, ...args: any[]): void;
    error(message: string, ...args: any[]): void;
    show(): void;
    dispose(): void;
}
//# sourceMappingURL=logging.d.ts.map