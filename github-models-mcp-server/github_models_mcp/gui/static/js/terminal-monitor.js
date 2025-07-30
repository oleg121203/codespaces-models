/* === СИСТЕМА МОНІТОРИНГУ ТЕРМІНАЛУ === */

class TerminalMonitor {
    constructor() {
        this.stats = {
            commandsExecuted: 0,
            errorsCount: 0,
            successCount: 0,
            sessionDuration: 0,
            activeTime: 0,
            lastCommand: null,
            commandHistory: [],
            activityData: Array(24).fill(0) // 24 години активності
        };
        
        this.isVisible = false;
        this.tipsPanelVisible = false;
        this.sessionStartTime = Date.now();
        this.activityTimer = null;
        
        this.init();
        this.startMonitoring();
    }
    
    init() {
        this.createStatsPanel();
        this.createTipsPanel();
        this.createQuickActions();
        this.attachEventListeners();
        this.updateSessionTimer();
    }
    
    createStatsPanel() {
        const panel = document.createElement('div');
        panel.className = 'terminal-stats-panel';
        panel.innerHTML = `
            <div class="stats-header">
                <div class="stats-title">
                    <i class="codicon codicon-graph"></i> 
                    Статистика терміналу
                </div>
                <button class="stats-close" onclick="terminalMonitor.hideStats()">
                    <i class="codicon codicon-close"></i>
                </button>
            </div>
            <div class="stats-content">
                <div class="stats-section">
                    <div class="stats-section-title">Загальна статистика</div>
                    <div class="stats-grid">
                        <div class="stat-card">
                            <div class="stat-value" id="total-commands">0</div>
                            <div class="stat-label">Команд</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value" id="success-rate">100%</div>
                            <div class="stat-label">Успішність</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value" id="session-time">0m</div>
                            <div class="stat-label">Сесія</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value" id="active-time">0m</div>
                            <div class="stat-label">Активність</div>
                        </div>
                    </div>
                </div>
                
                <div class="stats-section">
                    <div class="stats-section-title">Активність за 24 години</div>
                    <div class="activity-chart" id="activity-chart"></div>
                </div>
                
                <div class="stats-section">
                    <div class="stats-section-title">Остання історія команд</div>
                    <div class="command-history-list" id="command-history"></div>
                </div>
                
                <div class="stats-actions">
                    <button class="stats-btn" onclick="terminalMonitor.exportStats()">
                        <i class="codicon codicon-export"></i> Експорт
                    </button>
                    <button class="stats-btn danger" onclick="terminalMonitor.clearStats()">
                        <i class="codicon codicon-trash"></i> Очистити
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(panel);
        this.statsPanel = panel;
    }
    
    createTipsPanel() {
        const panel = document.createElement('div');
        panel.className = 'terminal-tips';
        panel.innerHTML = `
            <div class="tips-header">
                <div class="tips-title">
                    <i class="codicon codicon-lightbulb"></i> 
                    Поради для терміналу
                </div>
                <button class="tips-close" onclick="terminalMonitor.hideTips()">
                    <i class="codicon codicon-close"></i>
                </button>
            </div>
            <div class="tips-content">
                <div class="tip-item">
                    <div class="tip-icon">
                        <i class="codicon codicon-arrow-up"></i>
                    </div>
                    <div class="tip-content">
                        <div class="tip-title">Навігація по історії</div>
                        <div class="tip-description">
                            Використовуйте <span class="tip-shortcut">↑</span> та <span class="tip-shortcut">↓</span> 
                            для навігації по історії команд
                        </div>
                    </div>
                </div>
                
                <div class="tip-item">
                    <div class="tip-icon">
                        <i class="codicon codicon-symbol-method"></i>
                    </div>
                    <div class="tip-content">
                        <div class="tip-title">Автодоповнення</div>
                        <div class="tip-description">
                            Натисніть <span class="tip-shortcut">Tab</span> для автодоповнення команд та шляхів
                        </div>
                    </div>
                </div>
                
                <div class="tip-item">
                    <div class="tip-icon">
                        <i class="codicon codicon-clear-all"></i>
                    </div>
                    <div class="tip-content">
                        <div class="tip-title">Очищення терміналу</div>
                        <div class="tip-description">
                            Використовуйте <span class="tip-shortcut">Ctrl+L</span> або команду <span class="tip-shortcut">clear</span>
                        </div>
                    </div>
                </div>
                
                <div class="tip-item">
                    <div class="tip-icon">
                        <i class="codicon codicon-stop"></i>
                    </div>
                    <div class="tip-content">
                        <div class="tip-title">Переривання команди</div>
                        <div class="tip-description">
                            Натисніть <span class="tip-shortcut">Ctrl+C</span> для переривання поточної команди
                        </div>
                    </div>
                </div>
                
                <div class="tip-item">
                    <div class="tip-icon">
                        <i class="codicon codicon-search"></i>
                    </div>
                    <div class="tip-content">
                        <div class="tip-title">Пошук в історії</div>
                        <div class="tip-description">
                            Використовуйте <span class="tip-shortcut">Ctrl+R</span> для пошуку в історії команд
                        </div>
                    </div>
                </div>
                
                <div class="tip-item">
                    <div class="tip-icon">
                        <i class="codicon codicon-copy"></i>
                    </div>
                    <div class="tip-content">
                        <div class="tip-title">Копіювання/Вставка</div>
                        <div class="tip-description">
                            <span class="tip-shortcut">Ctrl+C</span> для копіювання, 
                            <span class="tip-shortcut">Ctrl+V</span> для вставки
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(panel);
        this.tipsPanel = panel;
    }
    
    createQuickActions() {
        const terminalHeader = document.querySelector('.terminal-header');
        if (!terminalHeader) return;
        
        // Кнопка статистики
        const statsBtn = document.createElement('button');
        statsBtn.className = 'terminal-stats-btn';
        statsBtn.innerHTML = '<i class="codicon codicon-graph"></i>';
        statsBtn.title = 'Статистика терміналу';
        statsBtn.onclick = () => this.toggleStats();
        
        // Кнопка порад
        const tipsBtn = document.createElement('button');
        tipsBtn.className = 'terminal-tips-btn';
        tipsBtn.innerHTML = '<i class="codicon codicon-lightbulb"></i>';
        tipsBtn.title = 'Поради для терміналу';
        tipsBtn.onclick = () => this.toggleTips();
        
        // Швидкі дії
        const quickActions = document.createElement('div');
        quickActions.className = 'terminal-quick-actions';
        quickActions.innerHTML = `
            <button class="quick-action-btn clear" title="Очистити термінал" onclick="terminalManager.clearTerminal()">
                <i class="codicon codicon-clear-all"></i>
            </button>
            <button class="quick-action-btn settings" title="Налаштування терміналу" onclick="terminalMonitor.showSettings()">
                <i class="codicon codicon-settings-gear"></i>
            </button>
        `;
        
        terminalHeader.appendChild(statsBtn);
        terminalHeader.appendChild(tipsBtn);
        terminalHeader.appendChild(quickActions);
        
        this.statsBtn = statsBtn;
        this.tipsBtn = tipsBtn;
    }
    
    attachEventListeners() {
        // Закриття панелей при кліку поза ними
        document.addEventListener('click', (e) => {
            if (this.isVisible && 
                !this.statsPanel.contains(e.target) && 
                !this.statsBtn.contains(e.target)) {
                this.hideStats();
            }
            
            if (this.tipsPanelVisible && 
                !this.tipsPanel.contains(e.target) && 
                !this.tipsBtn.contains(e.target)) {
                this.hideTips();
            }
        });
        
        // Гарячі клавіші
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.shiftKey && e.key === 'S') {
                e.preventDefault();
                this.toggleStats();
            }
            
            if (e.ctrlKey && e.shiftKey && e.key === 'H') {
                e.preventDefault();
                this.toggleTips();
            }
        });
    }
    
    startMonitoring() {
        // Оновлення таймера сесії кожну секунду
        setInterval(() => {
            this.updateSessionTimer();
        }, 1000);
        
        // Оновлення активності кожні 5 хвилин
        setInterval(() => {
            this.updateActivity();
        }, 5 * 60 * 1000);
    }
    
    recordCommand(command, status = 'success') {
        this.stats.commandsExecuted++;
        
        if (status === 'success') {
            this.stats.successCount++;
        } else {
            this.stats.errorsCount++;
        }
        
        this.stats.lastCommand = {
            command: command,
            status: status,
            timestamp: Date.now()
        };
        
        // Додавання до історії (останні 20 команд)
        this.stats.commandHistory.unshift({
            command: command,
            status: status,
            timestamp: Date.now()
        });
        
        if (this.stats.commandHistory.length > 20) {
            this.stats.commandHistory.pop();
        }
        
        this.updateActivity();
        this.updateDisplay();
        this.saveStats();
    }
    
    updateActivity() {
        const hour = new Date().getHours();
        this.stats.activityData[hour]++;
        this.stats.activeTime += 5; // 5 хвилин активності
    }
    
    updateSessionTimer() {
        this.stats.sessionDuration = Math.floor((Date.now() - this.sessionStartTime) / 1000);
        this.updateDisplay();
    }
    
    updateDisplay() {
        if (!this.isVisible) return;
        
        // Оновлення загальної статистики
        document.getElementById('total-commands').textContent = this.stats.commandsExecuted;
        
        const successRate = this.stats.commandsExecuted > 0 
            ? Math.round((this.stats.successCount / this.stats.commandsExecuted) * 100)
            : 100;
        document.getElementById('success-rate').textContent = successRate + '%';
        
        const sessionMinutes = Math.floor(this.stats.sessionDuration / 60);
        document.getElementById('session-time').textContent = sessionMinutes + 'm';
        
        document.getElementById('active-time').textContent = Math.floor(this.stats.activeTime / 60) + 'm';
        
        // Оновлення графіка активності
        this.updateActivityChart();
        
        // Оновлення історії команд
        this.updateCommandHistory();
    }
    
    updateActivityChart() {
        const chart = document.getElementById('activity-chart');
        if (!chart) return;
        
        const maxActivity = Math.max(...this.stats.activityData, 1);
        
        chart.innerHTML = '';
        this.stats.activityData.forEach((activity, hour) => {
            const bar = document.createElement('div');
            bar.className = 'activity-bar';
            const height = (activity / maxActivity) * 100;
            bar.style.height = height + '%';
            bar.title = `${hour}:00 - ${activity} дій`;
            chart.appendChild(bar);
        });
    }
    
    updateCommandHistory() {
        const history = document.getElementById('command-history');
        if (!history) return;
        
        if (this.stats.commandHistory.length === 0) {
            history.innerHTML = '<div class="stats-empty"><i class="codicon codicon-terminal"></i>Історія команд порожня</div>';
            return;
        }
        
        history.innerHTML = '';
        this.stats.commandHistory.slice(0, 10).forEach(cmd => {
            const item = document.createElement('div');
            item.className = 'command-history-item';
            
            const time = new Date(cmd.timestamp);
            const timeStr = time.toLocaleTimeString('uk-UA', {
                hour: '2-digit',
                minute: '2-digit'
            });
            
            item.innerHTML = `
                <div class="command-time">${timeStr}</div>
                <div class="command-text">${this.escapeHtml(cmd.command)}</div>
                <div class="command-status ${cmd.status}"></div>
            `;
            
            item.onclick = () => {
                // Вставити команду в термінал
                if (window.terminalManager) {
                    terminalManager.insertCommand(cmd.command);
                }
            };
            
            history.appendChild(item);
        });
    }
    
    toggleStats() {
        if (this.isVisible) {
            this.hideStats();
        } else {
            this.showStats();
        }
    }
    
    showStats() {
        this.isVisible = true;
        this.statsPanel.classList.add('visible');
        this.statsBtn.classList.add('active');
        this.updateDisplay();
        
        // Позиціонування панелі
        const rect = this.statsBtn.getBoundingClientRect();
        this.statsPanel.style.top = (rect.bottom + 8) + 'px';
        this.statsPanel.style.right = (window.innerWidth - rect.right) + 'px';
    }
    
    hideStats() {
        this.isVisible = false;
        this.statsPanel.classList.remove('visible');
        this.statsBtn.classList.remove('active');
    }
    
    toggleTips() {
        if (this.tipsPanelVisible) {
            this.hideTips();
        } else {
            this.showTips();
        }
    }
    
    showTips() {
        this.tipsPanelVisible = true;
        this.tipsPanel.classList.add('visible');
        this.tipsBtn.classList.add('active');
        
        // Позиціонування панелі
        const rect = this.tipsBtn.getBoundingClientRect();
        this.tipsPanel.style.bottom = (window.innerHeight - rect.top + 8) + 'px';
        this.tipsPanel.style.left = '50%';
    }
    
    hideTips() {
        this.tipsPanelVisible = false;
        this.tipsPanel.classList.remove('visible');
        this.tipsBtn.classList.remove('active');
    }
    
    exportStats() {
        const data = {
            stats: this.stats,
            exportDate: new Date().toISOString(),
            sessionInfo: {
                startTime: new Date(this.sessionStartTime).toISOString(),
                duration: this.stats.sessionDuration
            }
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: 'application/json'
        });
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `terminal-stats-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showNotification('Статистика експортована', 'success');
    }
    
    clearStats() {
        if (confirm('Ви впевнені, що хочете очистити всю статистику терміналу?')) {
            this.stats = {
                commandsExecuted: 0,
                errorsCount: 0,
                successCount: 0,
                sessionDuration: 0,
                activeTime: 0,
                lastCommand: null,
                commandHistory: [],
                activityData: Array(24).fill(0)
            };
            
            this.sessionStartTime = Date.now();
            this.updateDisplay();
            this.saveStats();
            this.showNotification('Статистика очищена', 'info');
        }
    }
    
    showSettings() {
        // Заглушка для майбутніх налаштувань
        this.showNotification('Налаштування терміналу (в розробці)', 'info');
    }
    
    saveStats() {
        try {
            localStorage.setItem('terminal-stats', JSON.stringify(this.stats));
        } catch (e) {
            console.warn('Не вдалося зберегти статистику:', e);
        }
    }
    
    loadStats() {
        try {
            const saved = localStorage.getItem('terminal-stats');
            if (saved) {
                this.stats = { ...this.stats, ...JSON.parse(saved) };
            }
        } catch (e) {
            console.warn('Не вдалося завантажити статистику:', e);
        }
    }
    
    showNotification(message, type = 'info') {
        // Створення сповіщення
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <i class="codicon codicon-${type === 'success' ? 'check' : type === 'error' ? 'error' : 'info'}"></i>
            <span>${message}</span>
        `;
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--bg-secondary);
            border: 1px solid var(--border-color);
            border-left: 4px solid var(--${type === 'success' ? 'success' : type === 'error' ? 'danger' : 'accent'}-color);
            border-radius: 4px;
            padding: 12px 16px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
            z-index: 10000;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
            display: flex;
            align-items: center;
            gap: 8px;
            color: var(--text-primary);
            font-size: 13px;
        `;
        
        document.body.appendChild(notification);
        
        // Анімація показу
        setTimeout(() => {
            notification.style.opacity = '1';
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // Автоматичне приховування
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Ініціалізація моніторингу при завантаженні сторінки
document.addEventListener('DOMContentLoaded', () => {
    if (!window.terminalMonitor) {
        window.terminalMonitor = new TerminalMonitor();
        terminalMonitor.loadStats();
    }
});

// Експорт для використання в інших модулях
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TerminalMonitor;
}
