/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/server.js */
// === МЕНЕДЖЕР УПРАВЛІННЯ СЕРВЕРОМ ===

// Створюємо глобальний об'єкт ServerManager
window.ServerManager = {
    // Запуск сервера
    async startServer() {
        try {
            const response = await fetch('/api/server/start', { method: 'POST' });
            const data = await response.json();
            
            if (data.success) {
                console.log('✅ MCP сервер запущений:', data.message);
                if (window.NotificationManager) {
                    window.NotificationManager.showNotification('success', `✅ ${data.message}`);
                }
            } else {
                console.error('❌ Помилка запуску:', data.message);
                if (window.NotificationManager) {
                    window.NotificationManager.showNotification('error', `❌ ${data.message}`);
                }
            }
            
            // Оновлюємо статус
            setTimeout(() => this.updateServerStatus(), 1000);
            
        } catch (error) {
            console.error('Помилка запуску сервера:', error);
            if (window.NotificationManager) {
                window.NotificationManager.showNotification('error', `❌ Помилка запуску: ${error.message}`);
            }
        }
    },

    // Зупинка сервера
    async stopServer() {
        try {
            const response = await fetch('/api/server/stop', { method: 'POST' });
            const data = await response.json();
            
            if (data.success) {
                console.log('✅ MCP сервер зупинений:', data.message);
                if (window.NotificationManager) {
                    window.NotificationManager.showNotification('success', `✅ ${data.message}`);
                }
            } else {
                console.error('❌ Помилка зупинки:', data.message);
                if (window.NotificationManager) {
                    window.NotificationManager.showNotification('error', `❌ ${data.message}`);
                }
            }
            
            // Оновлюємо статус
            setTimeout(() => this.updateServerStatus(), 1000);
            
        } catch (error) {
            console.error('Помилка зупинки сервера:', error);
            if (window.NotificationManager) {
                window.NotificationManager.showNotification('error', `❌ Помилка зупинки: ${error.message}`);
            }
        }
    },

    // Перезапуск сервера
    async restartServer() {
        try {
            if (window.NotificationManager) {
                window.NotificationManager.showNotification('info', '🔄 Перезапуск сервера...');
            }
            await this.stopServer();
            setTimeout(() => this.startServer(), 2000);
        } catch (error) {
            console.error('Помилка перезапуску сервера:', error);
            if (window.NotificationManager) {
                window.NotificationManager.showNotification('error', `❌ Помилка перезапуску: ${error.message}`);
            }
        }
    },

    // Оновлення статусу сервера
    async updateServerStatus() {
        try {
            const response = await fetch('/api/server/status');
            const data = await response.json();
            this.updateServerStatusDisplay(data);
        } catch (error) {
            console.error('Помилка отримання статусу:', error);
            this.updateServerStatusDisplay({
                status: 'error',
                message: 'Помилка з\'єднання'
            });
        }
    },

    // Відображення статусу сервера
    updateServerStatusDisplay(data) {
        const statusIndicator = document.getElementById('statusIndicator');
        const statusText = document.getElementById('serverStatusText');
        
        if (!statusIndicator || !statusText) return;
        
        // Очищуємо всі класи стану
        statusIndicator.className = 'status-indicator';
        
        switch (data.status) {
            case 'running':
                statusIndicator.classList.add('status-running');
                statusText.textContent = 'Запущений';
                break;
            case 'stopped':
                statusIndicator.classList.add('status-stopped');
                statusText.textContent = 'Зупинений';
                break;
            case 'error':
                statusIndicator.classList.add('status-stopped');
                statusText.textContent = 'Помилка';
                break;
            default:
                statusIndicator.classList.add('status-stopped');
                statusText.textContent = 'Невідомо';
        }
    },

    // Очищення логів сервера
    clearServerLogs() {
        const logOutput = document.getElementById('serverLogs');
        if (logOutput) {
            logOutput.innerHTML = '<div style="color: var(--text-secondary);">Логи очищені</div>';
        }
    }
};
}

// Зупинка сервера
async function stopServer() {
    try {
        const response = await fetch('/api/server/stop', { method: 'POST' });
        const data = await response.json();
        
        if (data.success) {
            console.log('✅ MCP сервер зупинений:', data.message);
            if (window.NotificationManager) {
                window.NotificationManager.showNotification('success', `✅ ${data.message}`);
            }
        } else {
            console.error('❌ Помилка зупинки:', data.message);
            if (window.NotificationManager) {
                window.NotificationManager.showNotification('error', `❌ ${data.message}`);
            }
        }
        
        // Оновлюємо статус
        setTimeout(updateServerStatus, 1000);
        
    } catch (error) {
        console.error('Помилка зупинки сервера:', error);
        if (window.NotificationManager) {
            window.NotificationManager.showNotification('error', `❌ Помилка зупинки: ${error.message}`);
        }
    }
}

// Перезапуск сервера
async function restartServer() {
    try {
        if (window.NotificationManager) {
            window.NotificationManager.showNotification('info', '🔄 Перезапуск MCP сервера...');
        }
        
        const response = await fetch('/api/server/restart', { method: 'POST' });
        const data = await response.json();
        
        if (data.success) {
            console.log('✅ MCP сервер перезапущений:', data.message);
            if (window.NotificationManager) {
                window.NotificationManager.showNotification('success', `✅ ${data.message}`);
            }
        } else {
            console.error('❌ Помилка перезапуску:', data.message);
            if (window.NotificationManager) {
                window.NotificationManager.showNotification('error', `❌ ${data.message}`);
            }
        }
        
        // Оновлюємо статус
        setTimeout(updateServerStatus, 2000);
        
    } catch (error) {
        console.error('Помилка перезапуску сервера:', error);
        if (window.NotificationManager) {
            window.NotificationManager.showNotification('error', `❌ Помилка перезапуску: ${error.message}`);
        }
    }
}

// Оновлення статусу сервера
async function updateServerStatus() {
    try {
        const response = await fetch('/api/server/status');
        const data = await response.json();
        updateServerStatusDisplay(data);
    } catch (error) {
        console.error('Помилка отримання статусу:', error);
    }
}

// Оновлення відображення статусу
function updateServerStatusDisplay(data) {
    const indicator = document.getElementById('statusIndicator');
    const statusText = document.getElementById('serverStatusText');
    const startBtn = document.getElementById('startBtn');
    const stopBtn = document.getElementById('stopBtn');
    
    // Елементи для нового API
    const statusElement = document.getElementById('serverStatus');
    const statusIcon = document.getElementById('statusIcon');
    
    // Оновлення метрик (тільки якщо елементи існують в DOM)
    const pidElement = document.getElementById('pidValue');
    const cpuElement = document.getElementById('cpuValue');
    const memoryElement = document.getElementById('memoryValue');
    const uptimeElement = document.getElementById('uptimeValue');
    
    // Використовуємо нову структуру даних від MCPServerManager
    const isRunning = data.running || (data.status === 'running');
    const details = data.details || {};
    
    // Оновлюємо метрики
    if (pidElement) pidElement.textContent = details.pid || data.pid || '-';
    if (cpuElement) cpuElement.textContent = 
        details.cpu_percent !== undefined ? `${details.cpu_percent.toFixed(1)}%` : (data.cpu || '0%');
    if (memoryElement) memoryElement.textContent = 
        details.memory_mb !== undefined ? `${details.memory_mb.toFixed(1)} MB` : (data.memory || '0 MB');
    if (uptimeElement) uptimeElement.textContent = 
        details.uptime !== undefined ? `${Math.round(details.uptime)}с` : (data.uptime || '00:00:00');
    
    // Оновлюємо старі елементи інтерфейсу
    if (isRunning) {
        if (indicator) indicator.className = 'status-indicator status-running';
        if (statusText) statusText.textContent = 'Працює';
        if (startBtn) startBtn.disabled = true;
        if (stopBtn) stopBtn.disabled = false;
        
        // Оновлюємо нові елементи
        if (statusElement) {
            statusElement.textContent = details.pid ? `Працює (PID: ${details.pid})` : 'Працює';
            statusElement.className = 'badge bg-success';
        }
        if (statusIcon) statusIcon.className = 'fas fa-check-circle text-success';
    } else {
        if (indicator) indicator.className = 'status-indicator status-stopped';
        if (statusText) statusText.textContent = 'Зупинений';
        if (startBtn) startBtn.disabled = false;
        if (stopBtn) stopBtn.disabled = true;
        
        // Оновлюємо нові елементи
        if (statusElement) {
            statusElement.textContent = 'Зупинений';
            statusElement.className = 'badge bg-danger';
        }
        if (statusIcon) statusIcon.className = 'fas fa-times-circle text-danger';
    }
}

// Очищення логів сервера
function clearServerLogs() {
    const serverLogs = document.getElementById('serverLogs');
    if (serverLogs) {
        serverLogs.innerHTML = 'Логи очищені...';
    }
}

// Експортуємо функції
window.ServerManager = {
    startServer,
    stopServer,
    restartServer,
    updateServerStatus,
    updateServerStatusDisplay,
    clearServerLogs
};