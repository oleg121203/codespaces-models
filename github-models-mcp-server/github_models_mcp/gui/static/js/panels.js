/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/panels.js */
// === ФУНКЦІЇ УПРАВЛІННЯ ПАНЕЛЯМИ ===

// Стан панелей
let panelStates = {
    left: true,
    right: true,
    terminal: true,
    sidebar: false
};

// Розміри панелей
let panelSizes = {
    left: 350,
    right: 400,
    terminal: 300
};

// Функція ініціалізації стану панелей
function initializePanelStates() {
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
    panelStates.left = leftPanel && !leftPanel.classList.contains('collapsed');
    panelStates.right = rightPanel && !rightPanel.classList.contains('collapsed');
    panelStates.terminal = terminalPanel && !terminalPanel.classList.contains('collapsed');
    
    console.log('Синхронізовані стани:', panelStates);
    
    // Оновлюємо кнопки згідно стану
    updateToggleButtons();
}

// Функція для примусової синхронізації стану
function syncPanelStates() {
    console.log('Примусова синхронізація стану панелей...');
    
    const leftPanel = document.getElementById('leftPanel');
    const rightPanel = document.getElementById('rightPanel');
    const terminalPanel = document.getElementById('terminalPanel');
    
    if (leftPanel) {
        const isCollapsed = leftPanel.classList.contains('collapsed');
        panelStates.left = !isCollapsed;
        console.log(`Ліва панель: collapsed=${isCollapsed}, state=${panelStates.left}`);
    }
    
    if (rightPanel) {
        const isCollapsed = rightPanel.classList.contains('collapsed');
        panelStates.right = !isCollapsed;
        console.log(`Права панель: collapsed=${isCollapsed}, state=${panelStates.right}`);
    }
    
    if (terminalPanel) {
        const isCollapsed = terminalPanel.classList.contains('collapsed');
        panelStates.terminal = !isCollapsed;
        console.log(`Термінал: collapsed=${isCollapsed}, state=${panelStates.terminal}`);
    }
    
    updateToggleButtons();
}

// Функція оновлення стану кнопок перемикання
function updateToggleButtons() {
    console.log('🔄 updateToggleButtons викликана');
    console.log('📊 Поточні стани панелей:', panelStates);
    
    // Використовуємо нову функцію для оновлення кожної кнопки
    updateSingleToggleButton('left');
    updateSingleToggleButton('right');
    updateSingleToggleButton('terminal');
}

// Функція перемикання панелей
function togglePanel(panelName) {
    console.log(`🔄 togglePanel викликаний для: ${panelName}`);
    console.log(`📊 Поточний стан ${panelName}:`, panelStates[panelName]);
    
    const panel = document.getElementById(panelName + 'Panel');
    
    if (!panel) {
        console.error(`❌ Панель ${panelName}Panel не знайдена!`);
        return;
    }
    
    // Перемикаємо стан ТІЛЬКИ для запитаної панелі
    panelStates[panelName] = !panelStates[panelName];
    
    console.log(`✅ Новий стан ${panelName}:`, panelStates[panelName]);
    
    if (panelStates[panelName]) {
        // Показуємо панель
        panel.classList.remove('collapsed');
        console.log(`📂 Панель ${panelName} показана`);
        
        // Відновлюємо розмір
        if (panelName === 'left' || panelName === 'right') {
            panel.style.width = panelSizes[panelName] + 'px';
        } else if (panelName === 'terminal') {
            panel.style.height = panelSizes[panelName] + 'px';
        }
    } else {
        // Ховаємо панель
        panel.classList.add('collapsed');
        console.log(`📁 Панель ${panelName} схована`);
        
        // Зберігаємо поточний розмір перед згортанням
        if (panelName === 'left' || panelName === 'right') {
            const currentWidth = parseInt(window.getComputedStyle(panel).width);
            if (currentWidth > 50) { // Мінімальна ширина
                panelSizes[panelName] = currentWidth;
            }
        } else if (panelName === 'terminal') {
            const currentHeight = parseInt(window.getComputedStyle(panel).height);
            if (currentHeight > 50) { // Мінімальна висота
                panelSizes[panelName] = currentHeight;
            }
        }
    }
    
    // Оновлюємо ТІЛЬКИ кнопку для поточної панелі
    updateSingleToggleButton(panelName);
    console.log('🔘 Кнопка оновлена');
}

// Нова функція для оновлення тільки однієї кнопки
function updateSingleToggleButton(panelName) {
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
        if (panelStates[panelName]) {
            toggleBtn.classList.add('active');
        } else {
            toggleBtn.classList.remove('active');
        }
        console.log(`🔘 Кнопка ${panelName} оновлена, active:`, panelStates[panelName]);
    } else {
        console.warn(`⚠️ Кнопка для панелі ${panelName} не знайдена`);
    }
}

// Глобальна функція для налагодження (можна викликати з консолі браузера)
window.debugPanels = function() {
    console.log('=== НАЛАГОДЖЕННЯ ПАНЕЛЕЙ ===');
    console.log('Стани панелей:', panelStates);
    console.log('Розміри панелей:', panelSizes);
    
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
    
    syncPanelStates();
};

// Функції для відображення конкретних панелей
function showLeftPanel(type) {
    const leftPanel = document.getElementById('leftPanel');
    if (leftPanel.classList.contains('collapsed')) {
        togglePanel('left');
    }
    switchPanel(type);
    updateToolbarButtons('left', type);
}

function showRightPanel(type) {
    const rightPanel = document.getElementById('rightPanel');
    if (rightPanel.classList.contains('collapsed')) {
        togglePanel('right');
    }
    switchRightPanel(type);
    updateToolbarButtons('right', type);
}

function showTerminalPanel(type) {
    const terminalPanel = document.getElementById('terminalPanel');
    if (terminalPanel.classList.contains('collapsed')) {
        togglePanel('terminal');
    }
    switchTerminalPanel(type);
    updateToolbarButtons('terminal', type);
}

// Оновлення активних кнопок в тулбарі
function updateToolbarButtons(panelType, activeType) {
    const buttons = document.querySelectorAll('.toolbar-btn');
    buttons.forEach(btn => {
        if (btn.id.includes(activeType + 'Btn')) {
            btn.classList.add('panel-active');
        } else if (btn.id.endsWith('Btn') && btn.id !== panelType + 'PanelToggle') {
            btn.classList.remove('panel-active');
        }
    });
}

// Експортуємо функції для використання в інших модулях
window.PanelManager = {
    togglePanel,
    showLeftPanel,
    showRightPanel,
    showTerminalPanel,
    initializePanelStates,
    syncPanelStates,
    debugPanels: window.debugPanels
};