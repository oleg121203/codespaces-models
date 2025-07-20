/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/terminal.js */
// === ФУНКЦІЇ ТЕРМІНАЛУ ===

// Очищення терміналу
function clearTerminal() {
    const terminalOutput = document.getElementById('terminalOutput');
    if (terminalOutput) {
        terminalOutput.innerHTML = `
            <div style="color: #4CAF50;">GitHub Models MCP Server Terminal</div>
            <div style="color: #888;">Термінал очищений</div>
            <div style="margin-top: 10px;">
                <span style="color: #2196F3;">user@codespaces-models:~$</span> <span id="terminalCursor" style="background: #fff; color: #000;">█</span>
            </div>
        `;
    }
}

// Створення нового терміналу
function newTerminal() {
    // Створюємо нову вкладку терміналу (спрощена реалізація)
    clearTerminal();
    const terminalOutput = document.getElementById('terminalOutput');
    if (terminalOutput) {
        const newSession = document.createElement('div');
        newSession.style.color = '#4CAF50';
        newSession.textContent = 'Нова сесія терміналу запущена';
        terminalOutput.appendChild(newSession);
    }
}

// Додавання виводу в термінал
function appendToTerminal(text, color = '#fff') {
    const terminalOutput = document.getElementById('terminalOutput');
    if (terminalOutput) {
        const line = document.createElement('div');
        line.style.color = color;
        line.textContent = text;
        terminalOutput.appendChild(line);
        terminalOutput.scrollTop = terminalOutput.scrollHeight;
    }
}

// Виконання команди в терміналі
function executeCommand(command) {
    appendToTerminal(`$ ${command}`, '#2196F3');
    
    // Симуляція виконання команд
    switch(command.toLowerCase()) {
        case 'help':
            appendToTerminal('Доступні команди:', '#4CAF50');
            appendToTerminal('  help - показати цю довідку');
            appendToTerminal('  clear - очистити термінал');
            appendToTerminal('  status - статус MCP сервера');
            appendToTerminal('  start - запустити MCP сервер');
            appendToTerminal('  stop - зупинити MCP сервер');
            break;
        case 'clear':
            clearTerminal();
            break;
        case 'status':
            if (window.ServerManager) {
                window.ServerManager.updateServerStatus();
                appendToTerminal('Оновлення статусу...', '#888');
            }
            break;
        case 'start':
            if (window.ServerManager) {
                window.ServerManager.startServer();
            }
            break;
        case 'stop':
            if (window.ServerManager) {
                window.ServerManager.stopServer();
            }
            break;
        default:
            appendToTerminal(`Команда не знайдена: ${command}`, '#f44336');
    }
}

// Функція переключення термінальної панелі
function switchTerminalPanel(panel) {
    const terminalPanelTitle = document.getElementById('terminalPanelTitle');
    const terminalPanelContent = document.getElementById('terminalPanelContent');
    
    if (!terminalPanelTitle || !terminalPanelContent) return;

    switch(panel) {
        case 'terminal':
            terminalPanelTitle.textContent = 'Термінал';
            // Зберігаємо існуючий термінал
            break;
        case 'problems':
            terminalPanelTitle.textContent = 'Проблеми';
            terminalPanelContent.innerHTML = `
                <div style="padding: 15px;">
                    <div style="color: var(--success-color); text-align: center;">
                        <i class="fas fa-check-circle" style="font-size: 24px;"></i>
                        <div style="margin-top: 10px;">Проблем не знайдено</div>
                    </div>
                </div>
            `;
            break;
        case 'output':
            terminalPanelTitle.textContent = 'Вивід';
            terminalPanelContent.innerHTML = `
                <div id="outputLog" style="font-family: 'Courier New', monospace; padding: 10px; height: 100%; overflow-y: auto; background: var(--bg-primary); color: var(--text-primary);">
                    <div style="color: var(--text-secondary);">Вивід консолі...</div>
                </div>
            `;
            break;
        case 'debug':
            terminalPanelTitle.textContent = 'Консоль налагодження';
            terminalPanelContent.innerHTML = `
                <div id="debugConsole" style="font-family: 'Courier New', monospace; padding: 10px; height: 100%; overflow-y: auto; background: var(--bg-primary); color: var(--text-primary);">
                    <div style="color: var(--accent-color);">[DEBUG] Консоль налагодження активна</div>
                </div>
            `;
            break;
    }
}

// Експортуємо функції
window.TerminalManager = {
    clearTerminal,
    newTerminal,
    appendToTerminal,
    executeCommand,
    switchTerminalPanel
};