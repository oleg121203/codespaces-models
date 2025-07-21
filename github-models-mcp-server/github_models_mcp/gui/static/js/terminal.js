/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/terminal.js */
// === ФУНКЦІЇ ТЕРМІНАЛУ ===

// Очистити термінал
function clearTerminal() {
    const terminalOutput = document.getElementById('terminalOutput');
    if (terminalOutput) {
        terminalOutput.innerHTML = `
            <div style="color: #4CAF50;">GitHub Models MCP Server Terminal</div>
            <div style="color: #888;">Термінал очищено</div>
            <div style="margin-top: 10px;">
                <span style="color: #2196F3;">user@codespaces-models:~$</span> <span id="terminalCursor" style="background: #fff; color: #000;">█</span>
            </div>
        `;
    }
}

// Створити новий термінал
function newTerminal() {
    clearTerminal();
    const terminalOutput = document.getElementById('terminalOutput');
    if (terminalOutput) {
        const newSession = document.createElement('div');
        newSession.style.color = '#4CAF50';
        newSession.textContent = 'Нова сесія терміналу запущена';
        terminalOutput.appendChild(newSession);
    }
}

// Переключення панелі терміналу
function switchTerminalPanel(panel) {
    // Спочатку показуємо термінальну панель, якщо вона схована
    const terminalPanel = document.getElementById('terminalPanel');
    if (terminalPanel && terminalPanel.classList.contains('collapsed')) {
        if (window.PanelManager) {
            window.PanelManager.togglePanel('terminal');
        }
    }
    
    const terminalPanelTitle = document.getElementById('terminalPanelTitle');
    const terminalPanelContent = document.getElementById('terminalPanelContent');
    
    if (!terminalPanelTitle || !terminalPanelContent) return;

    switch(panel) {
        case 'terminal':
            terminalPanelTitle.textContent = 'Термінал';
            // Зберігаємо існуючий термінал
            if (!document.getElementById('terminalOutput')) {
                terminalPanelContent.innerHTML = `
                    <div id="terminalOutput" style="font-family: 'Courier New', monospace; padding: 10px; height: 100%; overflow-y: auto; background: #000; color: #fff;">
                        <div style="color: #4CAF50;">GitHub Models MCP Server Terminal</div>
                        <div style="color: #888;">Версія: 1.0.0</div>
                        <div style="color: #888;">Готовий до роботи</div>
                        <div style="margin-top: 10px;">
                            <span style="color: #2196F3;">user@codespaces-models:~$</span> <span id="terminalCursor" style="background: #fff; color: #000;">█</span>
                        </div>
                    </div>
                `;
            }
            break;
        case 'problems':
            terminalPanelTitle.textContent = 'Проблеми';
            terminalPanelContent.innerHTML = `
                <div style="padding: 10px; height: 100%; overflow-y: auto;">
                    <div style="color: var(--text-secondary); font-size: 12px; margin-bottom: 10px;">
                        Проблеми не знайдено
                    </div>
                </div>
            `;
            break;
        case 'output':
            terminalPanelTitle.textContent = 'Вивід';
            terminalPanelContent.innerHTML = `
                <div style="padding: 10px; height: 100%; overflow-y: auto; font-family: 'Courier New', monospace; font-size: 12px;">
                    <div style="color: var(--success-color);">[INFO] GitHub Models MCP Server запущено</div>
                    <div style="color: var(--text-secondary);">[DEBUG] Ініціалізація завершена</div>
                    <div style="color: var(--success-color);">[INFO] Готовий до роботи</div>
                </div>
            `;
            break;
        case 'debug':
            terminalPanelTitle.textContent = 'Консоль налагодження';
            terminalPanelContent.innerHTML = `
                <div style="padding: 10px; height: 100%; overflow-y: auto; font-family: 'Courier New', monospace; font-size: 12px;">
                    <div style="color: var(--accent-color);">> Консоль налагодження готова</div>
                    <div style="color: var(--text-secondary);">> Тут будуть відображатися налагоджувальні повідомлення</div>
                </div>
            `;
            break;
    }
}

// Додати повідомлення в термінал
function addTerminalMessage(message, type = 'info') {
    const terminalOutput = document.getElementById('terminalOutput');
    if (!terminalOutput) return;
    
    const messageDiv = document.createElement('div');
    const timestamp = new Date().toLocaleTimeString();
    
    switch(type) {
        case 'error':
            messageDiv.style.color = 'var(--danger-color)';
            break;
        case 'success':
            messageDiv.style.color = 'var(--success-color)';
            break;
        case 'warning':
            messageDiv.style.color = 'var(--warning-color)';
            break;
        default:
            messageDiv.style.color = 'var(--text-primary)';
    }
    
    messageDiv.textContent = `[${timestamp}] ${message}`;
    terminalOutput.appendChild(messageDiv);
    
    // Автоскрол
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
}

// Експортуємо функції
window.TerminalManager = {
    clearTerminal,
    newTerminal,
    switchTerminalPanel,
    addTerminalMessage
};