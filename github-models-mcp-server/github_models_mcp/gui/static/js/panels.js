/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/panels.js */
// === МЕНЕДЖЕР УПРАВЛІННЯ ПАНЕЛЯМИ ===

// Створюємо глобальний об'єкт PanelManager
window.PanelManager = {
    // Стан панелей
    panelStates: {
        left: true,
        right: true,
        terminal: true,
        sidebar: false
    },

    // Розміри панелей
    panelSizes: {
        left: 350,
        right: 400,
        terminal: 300
    },

    // Функція ініціалізації стану панелей
    initializePanelStates() {
        console.log('Ініціалізація стану панелей...');
        
        // Синхронізуємо стан з DOM
        const leftPanel = document.getElementById('leftPanel');
        const rightPanel = document.getElementById('rightPanel');
        const terminalPanel = document.getElementById('terminalPanel');
        
        console.log('Знайдені панелі:', {
            leftPanel: !!leftPanel,
            rightPanel: !!rightPanel,
            terminalPanel: !!terminalPanel
        });
        
        // Перевіряємо реальний стан панелей в DOM
        this.panelStates.left = leftPanel && !leftPanel.classList.contains('collapsed');
        this.panelStates.right = rightPanel && !rightPanel.classList.contains('collapsed');
        this.panelStates.terminal = terminalPanel && !terminalPanel.classList.contains('collapsed');
        
        console.log('Синхронізовані стани:', this.panelStates);
        
        // Оновлюємо кнопки згідно стану
        this.updateToggleButtons();
    },

    // Функція для примусової синхронізації стану
    syncPanelStates() {
        console.log('Примусова синхронізація стану панелей...');
        
        const leftPanel = document.getElementById('leftPanel');
        const rightPanel = document.getElementById('rightPanel');
        const terminalPanel = document.getElementById('terminalPanel');
        
        if (leftPanel) {
            const isCollapsed = leftPanel.classList.contains('collapsed');
            this.panelStates.left = !isCollapsed;
            console.log(`Ліва панель: collapsed=${isCollapsed}, state=${this.panelStates.left}`);
        }
        
        if (rightPanel) {
            const isCollapsed = rightPanel.classList.contains('collapsed');
            this.panelStates.right = !isCollapsed;
            console.log(`Права панель: collapsed=${isCollapsed}, state=${this.panelStates.right}`);
        }
        
        if (terminalPanel) {
            const isCollapsed = terminalPanel.classList.contains('collapsed');
            this.panelStates.terminal = !isCollapsed;
            console.log(`Термінал: collapsed=${isCollapsed}, state=${this.panelStates.terminal}`);
        }
        
        this.updateToggleButtons();
    },

    // Функція оновлення стану кнопок перемикання
    updateToggleButtons() {
        console.log('🔄 updateToggleButtons викликана');
        console.log('📊 Поточні стани панелей:', this.panelStates);
        
        this.updateSingleToggleButton('left');
        this.updateSingleToggleButton('right');
        this.updateSingleToggleButton('terminal');
    },

    // Функція перемикання панелей
    togglePanel(panelName) {
        console.log(`🔄 togglePanel викликаний для: ${panelName}`);
        console.log(`📊 Поточний стан ${panelName}:`, this.panelStates[panelName]);
        
        const panel = document.getElementById(panelName + 'Panel');
        
        if (!panel) {
            console.error(`❌ Панель ${panelName}Panel не знайдена!`);
            return;
        }
        
        // Перемикаємо стан ТІЛЬКИ для запитаної панелі
        this.panelStates[panelName] = !this.panelStates[panelName];
        
        console.log(`✅ Новий стан ${panelName}:`, this.panelStates[panelName]);
        
        if (this.panelStates[panelName]) {
            panel.classList.remove('collapsed');
            if (panelName === 'terminal') {
                panel.style.height = this.panelSizes[panelName] + 'px';
            } else {
                panel.style.width = this.panelSizes[panelName] + 'px';
            }
            console.log(`✅ Панель ${panelName} показана`);
        } else {
            panel.classList.add('collapsed');
            if (panelName === 'terminal') {
                panel.style.height = '0';
            } else {
                panel.style.width = '0';
            }
            console.log(`✅ Панель ${panelName} схована`);
        }
        
        // Оновлюємо ТІЛЬКИ кнопку для поточної панелі
        this.updateSingleToggleButton(panelName);
        console.log('🔘 Кнопка оновлена');
    },

    // Нова функція для оновлення тільки однієї кнопки
    updateSingleToggleButton(panelName) {
        let toggleBtn;
        
        switch(panelName) {
            case 'left':
                toggleBtn = document.getElementById('leftPanelToggleMain');
                break;
            case 'right':
                toggleBtn = document.getElementById('rightPanelToggleMain');
                break;
            case 'terminal':
                toggleBtn = document.getElementById('terminalToggleMain');
                break;
        }
        
        if (toggleBtn) {
            if (this.panelStates[panelName]) {
                toggleBtn.classList.add('active');
            } else {
                toggleBtn.classList.remove('active');
            }
            console.log(`🔘 Кнопка ${panelName} оновлена, active:`, this.panelStates[panelName]);
        } else {
            console.warn(`⚠️ Кнопка для панелі ${panelName} не знайдена`);
        }
    },

    // Функції для відображення конкретних панелей
    showLeftPanel(type) {
        const leftPanel = document.getElementById('leftPanel');
        if (leftPanel && leftPanel.classList.contains('collapsed')) {
            this.togglePanel('left');
        }
        this.switchPanel(type);
        this.updateToolbarButtons('left', type);
    },

    showRightPanel(type) {
        const rightPanel = document.getElementById('rightPanel');
        if (rightPanel && rightPanel.classList.contains('collapsed')) {
            this.togglePanel('right');
        }
        this.switchRightPanel(type);
        this.updateToolbarButtons('right', type);
    },

    // Функція для переключення лівої панелі
    switchPanel(panel) {
        const leftPanelTitle = document.getElementById('leftPanelTitle');
        const leftPanelContent = document.getElementById('leftPanelContent');
        
        if (!leftPanelTitle || !leftPanelContent) return;

        if (window.PanelContentManager) {
            window.PanelContentManager.switchLeftPanel(panel);
        }
    },

    // Функція для переключення правої панелі
    switchRightPanel(panel) {
        const rightPanelTitle = document.getElementById('rightPanelTitle');
        const rightPanelContent = document.getElementById('rightPanelContent');
        
        if (!rightPanelTitle || !rightPanelContent) return;

        if (window.PanelContentManager) {
            window.PanelContentManager.switchRightPanel(panel);
        }
    },

    // Оновлення активних кнопок в тулбарі
    updateToolbarButtons(panelType, activeType) {
        const buttons = document.querySelectorAll('.toolbar-btn');
        buttons.forEach(btn => {
            if (btn.onclick && btn.onclick.toString().includes(activeType)) {
                btn.classList.add('panel-active');
            } else if (btn.onclick && btn.onclick.toString().includes('Panel')) {
                btn.classList.remove('panel-active');
            }
        });
    }
};

// Глобальна функція для відладки (можна викликати з консолі браузера)
window.debugPanels = function() {
    console.log('=== ВІДЛАДКА ПАНЕЛЕЙ ===');
    console.log('Стани панелей:', window.PanelManager.panelStates);
    console.log('Розміри панелей:', window.PanelManager.panelSizes);
    
    const leftPanel = document.getElementById('leftPanel');
    const rightPanel = document.getElementById('rightPanel');
    const terminalPanel = document.getElementById('terminalPanel');
    
    console.log('DOM стани:');
    console.log('Ліва панель collapsed:', leftPanel?.classList.contains('collapsed'));
    console.log('Права панель collapsed:', rightPanel?.classList.contains('collapsed'));
    console.log('Термінал collapsed:', terminalPanel?.classList.contains('collapsed'));
    
    const leftToggle = document.getElementById('leftPanelToggleMain');
    const rightToggle = document.getElementById('rightPanelToggleMain');
    const terminalToggle = document.getElementById('terminalToggleMain');
    
    console.log('Стани кнопок:');
    console.log('Ліва кнопка active:', leftToggle?.classList.contains('active'));
    console.log('Права кнопка active:', rightToggle?.classList.contains('active'));
    console.log('Кнопка терміналу active:', terminalToggle?.classList.contains('active'));
    
    window.PanelManager.syncPanelStates();
};
