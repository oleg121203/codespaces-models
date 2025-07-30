/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/agent.js */
// === ФУНКЦІЇ DEEP AGENT ===

// Запуск Deep Agent
function startDeepAgent() {
    const taskInput = document.getElementById('agentTask');
    const modelSelect = document.getElementById('agentModel');
    const task = taskInput ? taskInput.value.trim() : '';
    
    if (!task) {
        alert('Будь ласка, опишіть завдання для агента');
        return;
    }
    
    // Збираємо контекст
    const context = window.MCPManager ? window.MCPManager.getCodeContext() : {};
    
    // Відправляємо запит на запуск агента
    if (window.socket) {
        window.socket.emit('start_deep_agent', {
            task: task,
            context: context,
            model: modelSelect ? modelSelect.value : 'gpt-4o-mini',
            session_id: 'main'
        });
    }
    
    // Оновлюємо UI
    updateAgentUI(true, 'starting', 'Ініціалізація...', '0/6');
    const agentLog = document.getElementById('agentLog');
    if (agentLog) {
        agentLog.style.display = 'block';
    }
    addAgentLog('🤖 Запуск Deep Agent...');
}

// Зупинка Deep Agent
function stopDeepAgent() {
    if (window.socket) {
        window.socket.emit('stop_deep_agent', {
            session_id: 'main'
        });
    }
}

// Оновлення UI агента
function updateAgentUI(isActive, phase, message, progress) {
    const startBtn = document.getElementById('startAgentBtn');
    const stopBtn = document.getElementById('stopAgentBtn');
    const status = document.getElementById('agentStatus');
    const phaseElement = document.getElementById('agentPhase');
    const progressElement = document.getElementById('agentProgress');
    
    if (isActive) {
        if (startBtn) startBtn.style.display = 'none';
        if (stopBtn) stopBtn.style.display = 'block';
        if (status) status.style.display = 'block';
        if (phaseElement) phaseElement.textContent = message;
        if (progressElement) progressElement.textContent = progress ? `Прогрес: ${progress}` : '';
    } else {
        if (startBtn) startBtn.style.display = 'block';
        if (stopBtn) stopBtn.style.display = 'none';
        if (phase === 'stopped' || phase === 'error') {
            if (status) status.style.display = 'block';
            if (phaseElement) phaseElement.textContent = message;
            if (progressElement) progressElement.textContent = '';
        } else {
            if (status) status.style.display = 'none';
        }
    }
}

// Додавання логу агента
function addAgentLog(message) {
    const logContent = document.getElementById('agentLogContent');
    if (!logContent) return;
    
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = document.createElement('div');
    logEntry.style.margin = '3px 0';
    logEntry.style.paddingLeft = '5px';
    logEntry.style.borderLeft = '2px solid var(--accent-color)';
    logEntry.innerHTML = `[${timestamp}] ${message}`;
    logContent.appendChild(logEntry);
    
    // Автоскрол
    const agentLog = document.getElementById('agentLog');
    if (agentLog) {
        agentLog.scrollTop = agentLog.scrollHeight;
    }
}

// Експортуємо функції
window.AgentManager = {
    startDeepAgent,
    stopDeepAgent,
    updateAgentUI,
    addAgentLog
};