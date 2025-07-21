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
        // Оновлення старих елементів (якщо є)
        const statusIndicator = document.getElementById('statusIndicator');
        const statusText = document.getElementById('serverStatusText');
        
        if (statusIndicator && statusText) {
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
        }
        
        // Оновлення нового StatusBar
        if (window.StatusBar) {
            switch (data.status) {
                case 'running':
                    window.StatusBar.updateMCPStatus('online', 'Running');
                    break;
                case 'stopped':
                    window.StatusBar.updateMCPStatus('offline', 'Stopped');
                    break;
                case 'error':
                    window.StatusBar.updateMCPStatus('error', 'Error');
                    break;
                default:
                    window.StatusBar.updateMCPStatus('offline', 'Unknown');
            }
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
