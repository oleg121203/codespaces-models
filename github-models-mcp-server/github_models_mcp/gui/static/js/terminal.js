/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/terminal.js */
// === РОЗШИРЕНИЙ ФУНКЦІОНАЛ ТЕРМІНАЛУ ===

class TerminalManager {
    constructor() {
        this.commandHistory = [];
        this.historyIndex = -1;
        this.currentCommand = '';
        this.currentDirectory = '~/codespaces-models';
        this.isReady = true;
        this.environmentVars = {
            'USER': 'codespaces',
            'HOME': '/home/codespaces',
            'PATH': '/usr/local/bin:/usr/bin:/bin',
            'SHELL': '/bin/bash'
        };
        this.initializeTerminal();
    }

    initializeTerminal() {
        // Слухачі подій для інтерактивного терміналу
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('click', (e) => this.handleClick(e));
    }

    createTerminalSession() {
        return `
            <div class="terminal-session" id="terminalSession">
                <div class="terminal-header">
                    <div class="terminal-title">
                        <i class="codicon codicon-terminal"></i>
                        <span>bash - GitHub Models MCP Server</span>
                    </div>
                    <div class="terminal-controls">
                        <button class="terminal-btn" onclick="TerminalManager.splitTerminal()" title="Розділити термінал">
                            <i class="codicon codicon-split-horizontal"></i>
                        </button>
                        <button class="terminal-btn" onclick="TerminalManager.newTerminal()" title="Новий термінал">
                            <i class="codicon codicon-add"></i>
                        </button>
                        <button class="terminal-btn" onclick="TerminalManager.clearTerminal()" title="Очистити">
                            <i class="codicon codicon-trash"></i>
                        </button>
                        <button class="terminal-btn" onclick="TerminalManager.killTerminal()" title="Завершити">
                            <i class="codicon codicon-close"></i>
                        </button>
                    </div>
                </div>
                <div class="terminal-output" id="terminalOutput">
                    ${this.createWelcomeMessage()}
                    ${this.createPrompt()}
                </div>
                <div class="terminal-input-container">
                    <span class="terminal-prompt">${this.getPromptString()}</span>
                    <input type="text" class="terminal-input" id="terminalInput" 
                           placeholder="Введіть команду..." spellcheck="false" autocomplete="off">
                </div>
            </div>
        `;
    }

    createWelcomeMessage() {
        const date = new Date().toLocaleString('uk-UA');
        return `
            <div class="terminal-welcome">
                <div style="color: #4CAF50; font-weight: bold;">🚀 GitHub Models MCP Server Terminal</div>
                <div style="color: #888; font-size: 12px;">Версія: 1.2.0 | ${date}</div>
                <div style="color: #888; font-size: 12px;">Активний каталог: ${this.currentDirectory}</div>
                <div style="color: #FFC107; margin-top: 8px;">💡 Підказка: Використовуйте 'help' для перегляду доступних команд</div>
                <div style="border-top: 1px solid #333; margin: 10px 0;"></div>
            </div>
        `;
    }

    getPromptString() {
        const user = this.environmentVars.USER || 'codespaces';
        const dir = this.currentDirectory.replace(this.environmentVars.HOME, '~');
        return `<span style="color: #4CAF50;">${user}</span>@<span style="color: #2196F3;">codespaces</span>:<span style="color: #FFC107;">${dir}</span>$`;
    }

    createPrompt() {
        return `
            <div class="terminal-line" id="currentPrompt">
                ${this.getPromptString()} <span class="terminal-cursor" id="terminalCursor">█</span>
            </div>
        `;
    }

    static switchTerminalPanel(panel) {
        const instance = window.terminalManager || new TerminalManager();
        window.terminalManager = instance;
        
        // Показуємо термінальну панель
        const terminalPanel = document.getElementById('terminalPanel');
        if (terminalPanel && terminalPanel.classList.contains('collapsed')) {
            if (window.PanelManager) {
                window.PanelManager.togglePanel('terminal');
            }
        }
        
        const terminalPanelTitle = document.getElementById('terminalPanelTitle');
        const terminalPanelContent = document.getElementById('terminalPanelContent');
        
        if (!terminalPanelTitle || !terminalPanelContent) return;

        // Оновлюємо кнопки терміналу
        document.querySelectorAll('.toolbar-btn[id$="Btn"]').forEach(btn => {
            if (btn.id.includes('terminal') || btn.id.includes('problems') || 
                btn.id.includes('output') || btn.id.includes('debug')) {
                btn.classList.remove('active');
            }
        });
        document.getElementById(panel + 'Btn')?.classList.add('active');

        switch(panel) {
            case 'terminal':
                terminalPanelTitle.innerHTML = `
                    <i class="codicon codicon-terminal"></i>
                    <span>Термінал</span>
                    <div class="terminal-tabs" style="margin-left: auto;">
                        <div class="terminal-tab active" data-terminal="1">
                            <span>bash</span>
                            <button class="terminal-tab-close" onclick="TerminalManager.closeTab(1)">
                                <i class="codicon codicon-close"></i>
                            </button>
                        </div>
                        <button class="terminal-new-tab" onclick="TerminalManager.newTerminal()" title="Новий термінал">
                            <i class="codicon codicon-add"></i>
                        </button>
                    </div>
                `;
                terminalPanelContent.innerHTML = instance.createTerminalSession();
                instance.focusTerminal();
                break;
                
            case 'problems':
                terminalPanelTitle.innerHTML = `<i class="codicon codicon-warning"></i><span>Проблеми</span>`;
                terminalPanelContent.innerHTML = instance.createProblemsPanel();
                break;
                
            case 'output':
                terminalPanelTitle.innerHTML = `<i class="codicon codicon-output"></i><span>Вивід</span>`;
                terminalPanelContent.innerHTML = instance.createOutputPanel();
                break;
                
            case 'debug':
                terminalPanelTitle.innerHTML = `<i class="codicon codicon-debug-console"></i><span>Консоль налагодження</span>`;
                terminalPanelContent.innerHTML = instance.createDebugPanel();
                break;
        }
    }

    static clearTerminal() {
        const terminalOutput = document.getElementById('terminalOutput');
        if (terminalOutput) {
            const instance = window.terminalManager || new TerminalManager();
            terminalOutput.innerHTML = instance.createWelcomeMessage() + instance.createPrompt();
            instance.focusTerminal();
        }
    }

    static newTerminal() {
        const instance = window.terminalManager || new TerminalManager();
        instance.clearTerminal();
        instance.addToOutput('Нова сесія терміналу запущена', 'success');
        instance.focusTerminal();
    }

    static splitTerminal() {
        const instance = window.terminalManager || new TerminalManager();
        instance.addToOutput('Функція розділення терміналу в розробці', 'info');
    }

    static killTerminal() {
        const instance = window.terminalManager || new TerminalManager();
        instance.addToOutput('Термінал завершено', 'warning');
        setTimeout(() => {
            instance.clearTerminal();
        }, 1000);
    }

    static closeTab(tabId) {
        console.log(`Закриваємо вкладку терміналу ${tabId}`);
    }

    handleKeyDown(e) {
        const terminalInput = document.getElementById('terminalInput');
        if (!terminalInput || document.activeElement !== terminalInput) return;

        switch(e.key) {
            case 'Enter':
                e.preventDefault();
                this.executeCommand(terminalInput.value.trim());
                break;
                
            case 'ArrowUp':
                e.preventDefault();
                this.navigateHistory(-1);
                break;
                
            case 'ArrowDown':
                e.preventDefault();
                this.navigateHistory(1);
                break;
                
            case 'Tab':
                e.preventDefault();
                this.handleTabCompletion(terminalInput.value);
                break;
                
            case 'c':
                if (e.ctrlKey) {
                    e.preventDefault();
                    this.cancelCommand();
                }
                break;
        }
    }

    handleClick(e) {
        const terminalPanel = document.getElementById('terminalPanel');
        if (terminalPanel && terminalPanel.contains(e.target)) {
            this.focusTerminal();
        }
    }

    focusTerminal() {
        const terminalInput = document.getElementById('terminalInput');
        if (terminalInput) {
            setTimeout(() => terminalInput.focus(), 100);
        }
    }

    executeCommand(command) {
        if (!command) {
            this.addPromptLine();
            return;
        }

        // Записати команду в моніторинг
        if (window.terminalMonitor) {
            terminalMonitor.recordCommand(command, 'running');
        }

        // Додаємо команду в історію
        this.commandHistory.unshift(command);
        if (this.commandHistory.length > 100) {
            this.commandHistory = this.commandHistory.slice(0, 100);
        }
        this.historyIndex = -1;

        // Показуємо команду у виводі
        this.addToOutput(`${this.getPromptString()} ${command}`, 'command');

        // Обробляємо команду
        try {
            const result = this.processCommand(command);
            
            // Оновити статус в моніторингу
            if (window.terminalMonitor) {
                const status = result && result.success !== false ? 'success' : 'error';
                terminalMonitor.recordCommand(command, status);
            }
        } catch (error) {
            // Записати помилку в моніторинг
            if (window.terminalMonitor) {
                terminalMonitor.recordCommand(command, 'error');
            }
            
            this.addToOutput(`Error: ${error.message}`, 'error');
        }
        
        // Очищуємо інпут і додаємо новий промпт
        document.getElementById('terminalInput').value = '';
        this.addPromptLine();
    }

    processCommand(command) {
        const parts = command.split(' ');
        const cmd = parts[0].toLowerCase();
        const args = parts.slice(1);

        this.isReady = false;

        switch(cmd) {
            case 'help':
                this.showHelp();
                break;
                
            case 'clear':
                this.clearTerminal();
                break;
                
            case 'ls':
            case 'll':
                this.listFiles(args);
                break;
                
            case 'pwd':
                this.printWorkingDirectory();
                break;
                
            case 'cd':
                this.changeDirectory(args[0] || '~');
                break;
                
            case 'echo':
                this.echo(args.join(' '));
                break;
                
            case 'date':
                this.showDate();
                break;
                
            case 'whoami':
                this.showUser();
                break;
                
            case 'env':
                this.showEnvironment();
                break;
                
            case 'history':
                this.showHistory();
                break;
                
            case 'git':
                this.handleGitCommand(args);
                break;
                
            case 'python':
            case 'python3':
                this.handlePythonCommand(args);
                break;
                
            case 'node':
            case 'npm':
                this.handleNodeCommand(cmd, args);
                break;
                
            case 'mcp':
                this.handleMCPCommand(args);
                break;
                
            case 'server':
                this.handleServerCommand(args);
                break;
                
            default:
                this.commandNotFound(cmd);
        }

        this.isReady = true;
    }

    showHelp() {
        const helpText = `
<div class="terminal-help">
<div style="color: #4CAF50; font-weight: bold;">📋 Доступні команди:</div>

<div style="color: #2196F3; margin-top: 10px;">🗂️  Файлова система:</div>
<div style="margin-left: 15px; font-family: monospace;">
  <div><span style="color: #FFC107;">ls</span> - список файлів та папок</div>
  <div><span style="color: #FFC107;">pwd</span> - поточний каталог</div>
  <div><span style="color: #FFC107;">cd &lt;dir&gt;</span> - змінити каталог</div>
</div>

<div style="color: #2196F3; margin-top: 10px;">⚙️  Система:</div>
<div style="margin-left: 15px; font-family: monospace;">
  <div><span style="color: #FFC107;">clear</span> - очистити термінал</div>
  <div><span style="color: #FFC107;">echo &lt;text&gt;</span> - вивести текст</div>
  <div><span style="color: #FFC107;">date</span> - поточна дата і час</div>
  <div><span style="color: #FFC107;">whoami</span> - поточний користувач</div>
  <div><span style="color: #FFC107;">env</span> - змінні оточення</div>
  <div><span style="color: #FFC107;">history</span> - історія команд</div>
</div>

<div style="color: #2196F3; margin-top: 10px;">🔧 Розробка:</div>
<div style="margin-left: 15px; font-family: monospace;">
  <div><span style="color: #FFC107;">git &lt;command&gt;</span> - Git команди</div>
  <div><span style="color: #FFC107;">python &lt;script&gt;</span> - запустити Python скрипт</div>
  <div><span style="color: #FFC107;">node &lt;script&gt;</span> - запустити Node.js скрипт</div>
  <div><span style="color: #FFC107;">npm &lt;command&gt;</span> - NPM команди</div>
</div>

<div style="color: #2196F3; margin-top: 10px;">🤖 MCP Server:</div>
<div style="margin-left: 15px; font-family: monospace;">
  <div><span style="color: #FFC107;">mcp status</span> - статус MCP сервера</div>
  <div><span style="color: #FFC107;">mcp start</span> - запустити сервер</div>
  <div><span style="color: #FFC107;">mcp stop</span> - зупинити сервер</div>
  <div><span style="color: #FFC107;">server logs</span> - логи сервера</div>
</div>

<div style="color: #888; margin-top: 15px; font-size: 12px;">
💡 Підказки: Використовуйте ↑/↓ для навігації по історії, Tab для автодоповнення
</div>
</div>
        `;
        this.addToOutput(helpText, 'info');
    }

    listFiles(args) {
        const showHidden = args.includes('-a') || args.includes('--all');
        const longFormat = args.includes('-l');
        
        const files = [
            { name: '.', type: 'dir', size: '4096', date: '2024-01-15 10:30', perms: 'drwxr-xr-x' },
            { name: '..', type: 'dir', size: '4096', date: '2024-01-15 10:30', perms: 'drwxr-xr-x' },
            { name: 'github-models-mcp-server', type: 'dir', size: '4096', date: '2024-01-15 12:45', perms: 'drwxr-xr-x' },
            { name: 'README.md', type: 'file', size: '2048', date: '2024-01-15 11:20', perms: '-rw-r--r--' },
            { name: 'package.json', type: 'file', size: '1024', date: '2024-01-15 09:15', perms: '-rw-r--r--' },
            { name: 'requirements.txt', type: 'file', size: '512', date: '2024-01-15 09:15', perms: '-rw-r--r--' },
            { name: '.gitignore', type: 'file', size: '256', date: '2024-01-15 09:10', perms: '-rw-r--r--' },
            { name: '.env', type: 'file', size: '128', date: '2024-01-15 10:00', perms: '-rw-------' }
        ];

        let output = '';
        
        if (longFormat) {
            output += '<div style="font-family: monospace; font-size: 12px;">';
            files.forEach(file => {
                if (!showHidden && file.name.startsWith('.') && file.name !== '.' && file.name !== '..') return;
                
                const color = file.type === 'dir' ? '#2196F3' : '#fff';
                const icon = file.type === 'dir' ? '📁' : '📄';
                output += `
                    <div style="color: ${color};">
                        ${file.perms} 1 codespaces codespaces ${file.size.padStart(8)} ${file.date} ${icon} ${file.name}
                    </div>
                `;
            });
            output += '</div>';
        } else {
            output += '<div style="display: flex; flex-wrap: wrap; gap: 15px; font-family: monospace;">';
            files.forEach(file => {
                if (!showHidden && file.name.startsWith('.') && file.name !== '.' && file.name !== '..') return;
                
                const color = file.type === 'dir' ? '#2196F3' : '#fff';
                const icon = file.type === 'dir' ? '📁' : '📄';
                output += `<span style="color: ${color};">${icon} ${file.name}</span>`;
            });
            output += '</div>';
        }
        
        this.addToOutput(output, 'success');
    }

    printWorkingDirectory() {
        this.addToOutput(this.currentDirectory, 'info');
    }

    changeDirectory(path) {
        if (path === '~' || path === '') {
            this.currentDirectory = this.environmentVars.HOME;
        } else if (path === '..') {
            const parts = this.currentDirectory.split('/');
            if (parts.length > 1) {
                parts.pop();
                this.currentDirectory = parts.join('/') || '/';
            }
        } else if (path.startsWith('/')) {
            this.currentDirectory = path;
        } else {
            this.currentDirectory = `${this.currentDirectory}/${path}`.replace('//', '/');
        }
        
        this.addToOutput(`Змінено каталог на: ${this.currentDirectory}`, 'success');
    }

    echo(text) {
        this.addToOutput(text, 'info');
    }

    showDate() {
        const now = new Date();
        const dateStr = now.toLocaleString('uk-UA', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        this.addToOutput(dateStr, 'info');
    }

    showUser() {
        this.addToOutput(this.environmentVars.USER, 'info');
    }

    showEnvironment() {
        let envOutput = '<div style="font-family: monospace; font-size: 12px;">';
        Object.entries(this.environmentVars).forEach(([key, value]) => {
            envOutput += `<div><span style="color: #4CAF50;">${key}</span>=<span style="color: #FFC107;">${value}</span></div>`;
        });
        envOutput += '</div>';
        this.addToOutput(envOutput, 'info');
    }

    showHistory() {
        if (this.commandHistory.length === 0) {
            this.addToOutput('Історія команд порожня', 'info');
            return;
        }
        
        let historyOutput = '<div style="font-family: monospace; font-size: 12px;">';
        this.commandHistory.slice().reverse().forEach((cmd, index) => {
            historyOutput += `<div><span style="color: #888;">${(index + 1).toString().padStart(4)}</span>  ${cmd}</div>`;
        });
        historyOutput += '</div>';
        this.addToOutput(historyOutput, 'info');
    }

    handleGitCommand(args) {
        const gitCmd = args[0] || 'status';
        
        switch(gitCmd) {
            case 'status':
                this.addToOutput(`
                    <div style="color: #4CAF50;">On branch main</div>
                    <div style="color: #888;">Your branch is up to date with 'origin/main'.</div>
                    <div style="margin-top: 10px;">
                        <div style="color: #FFC107;">Changes not staged for commit:</div>
                        <div style="margin-left: 15px; color: #F44336;">modified: github_models_mcp/gui/static/js/terminal.js</div>
                    </div>
                `, 'info');
                break;
                
            case 'log':
                this.addToOutput(`
                    <div style="font-family: monospace; font-size: 12px;">
                        <div style="color: #FFC107;">commit a1b2c3d4e5f6 (HEAD -> main, origin/main)</div>
                        <div>Author: Developer &lt;dev@example.com&gt;</div>
                        <div>Date: ${new Date().toLocaleString()}</div>
                        <div style="margin-top: 5px;">    Модернізація терміналу</div>
                    </div>
                `, 'info');
                break;
                
            case 'branch':
                this.addToOutput(`
                    <div style="color: #4CAF50;">* main</div>
                    <div>  development</div>
                `, 'info');
                break;
                
            default:
                this.addToOutput(`git ${gitCmd} - команда виконана`, 'info');
        }
    }

    handlePythonCommand(args) {
        if (args.length === 0) {
            this.addToOutput(`
                <div style="color: #4CAF50;">Python 3.11.0 (main, Jan 15 2024, 10:30:00)</div>
                <div style="color: #888;">[GCC 9.4.0] on linux</div>
                <div style="color: #888;">Type "help", "copyright", "credits" or "license" for more information.</div>
                <div style="color: #FFC107;">&gt;&gt;&gt; </div>
            `, 'info');
        } else {
            const script = args[0];
            this.addToOutput(`Запуск Python скрипта: ${script}`, 'info');
            setTimeout(() => {
                this.addToOutput(`✅ Скрипт ${script} виконано успішно`, 'success');
            }, 1000);
        }
    }

    handleNodeCommand(cmd, args) {
        if (cmd === 'node') {
            if (args.length === 0) {
                this.addToOutput(`
                    <div style="color: #4CAF50;">Node.js v20.10.0</div>
                    <div style="color: #888;">Welcome to Node.js v20.10.0.</div>
                    <div style="color: #FFC107;">&gt; </div>
                `, 'info');
            } else {
                const script = args[0];
                this.addToOutput(`Запуск Node.js скрипта: ${script}`, 'info');
                setTimeout(() => {
                    this.addToOutput(`✅ Скрипт ${script} виконано успішно`, 'success');
                }, 1000);
            }
        } else if (cmd === 'npm') {
            const npmCmd = args[0] || 'help';
            this.addToOutput(`npm ${npmCmd} - команда виконана`, 'info');
            if (npmCmd === 'install') {
                setTimeout(() => {
                    this.addToOutput(`📦 Пакети встановлено успішно`, 'success');
                }, 2000);
            }
        }
    }

    handleMCPCommand(args) {
        const mcpCmd = args[0] || 'status';
        
        switch(mcpCmd) {
            case 'status':
                this.addToOutput(`
                    <div style="color: #4CAF50;">🟢 MCP Server Status:</div>
                    <div style="margin-left: 15px;">
                        <div>Status: <span style="color: #4CAF50;">Running</span></div>
                        <div>Port: <span style="color: #2196F3;">8000</span></div>
                        <div>Version: <span style="color: #FFC107;">1.2.0</span></div>
                        <div>Uptime: <span style="color: #888;">2h 34m</span></div>
                    </div>
                `, 'info');
                break;
                
            case 'start':
                this.addToOutput('🚀 Запуск MCP сервера...', 'info');
                setTimeout(() => {
                    this.addToOutput('✅ MCP сервер запущено успішно', 'success');
                }, 2000);
                break;
                
            case 'stop':
                this.addToOutput('🛑 Зупинка MCP сервера...', 'warning');
                setTimeout(() => {
                    this.addToOutput('✅ MCP сервер зупинено', 'info');
                }, 1000);
                break;
                
            default:
                this.addToOutput(`MCP команда "${mcpCmd}" не знайдена`, 'error');
        }
    }

    handleServerCommand(args) {
        const serverCmd = args[0] || 'status';
        
        switch(serverCmd) {
            case 'logs':
                this.addToOutput(`
                    <div style="font-family: monospace; font-size: 11px;">
                        <div style="color: #888;">[2024-01-15 12:45:30] INFO: Server started on port 8000</div>
                        <div style="color: #4CAF50;">[2024-01-15 12:45:31] INFO: MCP protocol initialized</div>
                        <div style="color: #2196F3;">[2024-01-15 12:45:32] DEBUG: Loading AI models...</div>
                        <div style="color: #4CAF50;">[2024-01-15 12:45:35] INFO: All models loaded successfully</div>
                        <div style="color: #888;">[2024-01-15 12:45:36] INFO: Ready to accept connections</div>
                    </div>
                `, 'info');
                break;
                
            default:
                this.addToOutput(`Server команда "${serverCmd}" не знайдена`, 'error');
        }
    }

    commandNotFound(cmd) {
        this.addToOutput(`❌ Команда '${cmd}' не знайдена. Спробуйте 'help' для списку доступних команд.`, 'error');
    }

    navigateHistory(direction) {
        const terminalInput = document.getElementById('terminalInput');
        if (!terminalInput) return;
        
        if (direction === -1) { // Вгору
            if (this.historyIndex < this.commandHistory.length - 1) {
                this.historyIndex++;
                terminalInput.value = this.commandHistory[this.historyIndex];
            }
        } else { // Вниз
            if (this.historyIndex > 0) {
                this.historyIndex--;
                terminalInput.value = this.commandHistory[this.historyIndex];
            } else if (this.historyIndex === 0) {
                this.historyIndex = -1;
                terminalInput.value = '';
            }
        }
    }

    handleTabCompletion(input) {
        const commands = ['help', 'clear', 'ls', 'pwd', 'cd', 'echo', 'date', 'whoami', 'env', 'history', 'git', 'python', 'node', 'npm', 'mcp', 'server'];
        const matches = commands.filter(cmd => cmd.startsWith(input.toLowerCase()));
        
        if (matches.length === 1) {
            document.getElementById('terminalInput').value = matches[0] + ' ';
        } else if (matches.length > 1) {
            this.addToOutput(`Можливі варіанти: ${matches.join(', ')}`, 'info');
            this.addPromptLine();
        }
    }

    cancelCommand() {
        this.addToOutput('^C', 'warning');
        document.getElementById('terminalInput').value = '';
        this.addPromptLine();
    }

    addToOutput(content, type = 'info') {
        const terminalOutput = document.getElementById('terminalOutput');
        if (!terminalOutput) return;
        
        const lineDiv = document.createElement('div');
        lineDiv.className = `terminal-line terminal-${type}`;
        
        if (typeof content === 'string') {
            lineDiv.innerHTML = content;
        } else {
            lineDiv.appendChild(content);
        }
        
        // Видаляємо поточний промпт перед додаванням нового контенту
        const currentPrompt = document.getElementById('currentPrompt');
        if (currentPrompt) {
            currentPrompt.remove();
        }
        
        terminalOutput.appendChild(lineDiv);
        terminalOutput.scrollTop = terminalOutput.scrollHeight;
    }

    addPromptLine() {
        const terminalOutput = document.getElementById('terminalOutput');
        if (!terminalOutput) return;
        
        const promptDiv = document.createElement('div');
        promptDiv.className = 'terminal-line';
        promptDiv.id = 'currentPrompt';
        promptDiv.innerHTML = `${this.getPromptString()} <span class="terminal-cursor" id="terminalCursor">█</span>`;
        
        terminalOutput.appendChild(promptDiv);
        terminalOutput.scrollTop = terminalOutput.scrollHeight;
    }

    clearTerminal() {
        const terminalOutput = document.getElementById('terminalOutput');
        if (terminalOutput) {
            terminalOutput.innerHTML = this.createWelcomeMessage() + this.createPrompt();
        }
        this.focusTerminal();
    }

    createProblemsPanel() {
        return `
            <div class="problems-panel">
                <div class="problems-header">
                    <div class="problems-filter">
                        <button class="filter-btn active" data-filter="all">
                            <i class="codicon codicon-list-selection"></i> Всі (3)
                        </button>
                        <button class="filter-btn" data-filter="errors">
                            <i class="codicon codicon-error"></i> Помилки (1)
                        </button>
                        <button class="filter-btn" data-filter="warnings">
                            <i class="codicon codicon-warning"></i> Попередження (2)
                        </button>
                        <button class="filter-btn" data-filter="info">
                            <i class="codicon codicon-info"></i> Інформація (0)
                        </button>
                    </div>
                </div>
                <div class="problems-list">
                    <div class="problem-item error">
                        <i class="codicon codicon-error"></i>
                        <div class="problem-details">
                            <div class="problem-message">Undefined variable 'terminalManager'</div>
                            <div class="problem-location">terminal.js:line 45, col 12</div>
                        </div>
                    </div>
                    <div class="problem-item warning">
                        <i class="codicon codicon-warning"></i>
                        <div class="problem-details">
                            <div class="problem-message">Unused import 'socket'</div>
                            <div class="problem-location">main.js:line 3, col 8</div>
                        </div>
                    </div>
                    <div class="problem-item warning">
                        <i class="codicon codicon-warning"></i>
                        <div class="problem-details">
                            <div class="problem-message">Consider using const instead of let</div>
                            <div class="problem-location">chat.js:line 12, col 1</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    createOutputPanel() {
        return `
            <div class="output-panel">
                <div class="output-header">
                    <select class="output-selector">
                        <option value="github-models">GitHub Models MCP Server</option>
                        <option value="extension-host">Extension Host</option>
                        <option value="python">Python</option>
                        <option value="git">Git</option>
                    </select>
                    <button class="output-btn" onclick="this.parentElement.nextElementSibling.innerHTML = ''" title="Очистити вивід">
                        <i class="codicon codicon-clear-all"></i>
                    </button>
                </div>
                <div class="output-content">
                    <div class="output-line">[INFO 12:45:30] GitHub Models MCP Server запущено</div>
                    <div class="output-line">[DEBUG 12:45:31] Ініціалізація MCP протоколу</div>
                    <div class="output-line">[INFO 12:45:32] Завантаження AI моделей...</div>
                    <div class="output-line">[SUCCESS 12:45:35] Всі моделі завантажено успішно</div>
                    <div class="output-line">[INFO 12:45:36] Сервер готовий до роботи на порту 8000</div>
                    <div class="output-line">[DEBUG 12:46:15] Нове підключення від клієнта</div>
                    <div class="output-line">[INFO 12:46:16] Сесія чату ініціалізована</div>
                </div>
            </div>
        `;
    }

    createDebugPanel() {
        return `
            <div class="debug-panel">
                <div class="debug-header">
                    <div class="debug-controls">
                        <button class="debug-btn" title="Очистити консоль">
                            <i class="codicon codicon-clear-all"></i>
                        </button>
                        <button class="debug-btn" title="Фільтрувати">
                            <i class="codicon codicon-filter"></i>
                        </button>
                        <div class="debug-filter">
                            <input type="text" placeholder="Фільтр логів..." class="debug-filter-input">
                        </div>
                    </div>
                </div>
                <div class="debug-content">
                    <div class="debug-line log">> GitHub Models MCP Server Debug Console</div>
                    <div class="debug-line log">> WebSocket підключення встановлено</div>
                    <div class="debug-line warn">> Попередження: Висока затримка мережі</div>
                    <div class="debug-line error">> Помилка: Тимчасова недоступність моделі</div>
                    <div class="debug-line info">> Інформація: Кеш очищено</div>
                    <div class="debug-line log">> Готовий до налагодження</div>
                </div>
            </div>
        `;
    }
    // Метод для вставки команди з моніторингу
    insertCommand(command) {
        const terminalInput = document.getElementById('terminalInput');
        if (terminalInput) {
            terminalInput.value = command;
            terminalInput.focus();
            // Помістити курсор в кінець
            terminalInput.setSelectionRange(command.length, command.length);
        }
    }

    // Метод для очищення терміналу
    static clearTerminal() {
        const terminalOutput = document.getElementById('terminalOutput');
        if (terminalOutput) {
            terminalOutput.innerHTML = '';
            if (window.terminalManager) {
                window.terminalManager.addPromptLine();
            }
        }
    }
}

// Ініціалізація глобального екземпляру
window.terminalManager = new TerminalManager();
window.TerminalManager = TerminalManager;// Експортуємо функції
window.TerminalManager = {
    clearTerminal,
    newTerminal,
    switchTerminalPanel,
    addTerminalMessage
};