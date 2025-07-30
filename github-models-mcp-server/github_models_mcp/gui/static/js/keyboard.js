/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/keyboard.js */
// === КЛАВІАТУРНІ СКОРОЧЕННЯ ===

// Ініціалізація клавіатурних скорочень
function initializeKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Ctrl+B - Перемикання лівої панелі
        if (e.ctrlKey && e.key === 'b') {
            e.preventDefault();
            if (window.PanelManager) {
                window.PanelManager.togglePanel('left');
            }
        }
        
        // Ctrl+` - Перемикання терміналу
        if (e.ctrlKey && e.key === '`') {
            e.preventDefault();
            if (window.PanelManager) {
                window.PanelManager.togglePanel('terminal');
            }
        }
        
        // Ctrl+Shift+E - Провідник
        if (e.ctrlKey && e.shiftKey && e.key === 'E') {
            e.preventDefault();
            if (window.PanelManager) {
                window.PanelManager.showLeftPanel('files');
            }
        }
        
        // Ctrl+Shift+F - Пошук
        if (e.ctrlKey && e.shiftKey && e.key === 'F') {
            e.preventDefault();
            if (window.PanelManager) {
                window.PanelManager.showLeftPanel('search');
            }
        }
        
        // Ctrl+Shift+G - Git
        if (e.ctrlKey && e.shiftKey && e.key === 'G') {
            e.preventDefault();
            if (window.PanelManager) {
                window.PanelManager.showLeftPanel('git');
            }
        }
        
        // Ctrl+Shift+X - Розширення
        if (e.ctrlKey && e.shiftKey && e.key === 'X') {
            e.preventDefault();
            if (window.PanelManager) {
                window.PanelManager.showLeftPanel('extensions');
            }
        }
        
        // Ctrl+, - Налаштування
        if (e.ctrlKey && e.key === ',') {
            e.preventDefault();
            if (window.PanelManager) {
                window.PanelManager.showRightPanel('settings');
            }
        }
        
        // Ctrl+Shift+U - Вивід
        if (e.ctrlKey && e.shiftKey && e.key === 'U') {
            e.preventDefault();
            if (window.PanelManager) {
                window.PanelManager.showTerminalPanel('output');
            }
        }
        
        // Ctrl+Shift+Y - Консоль налагодження
        if (e.ctrlKey && e.shiftKey && e.key === 'Y') {
            e.preventDefault();
            if (window.PanelManager) {
                window.PanelManager.showTerminalPanel('debug');
            }
        }
        
        // F12 - Консоль налагодження
        if (e.key === 'F12') {
            e.preventDefault();
            if (window.PanelManager) {
                window.PanelManager.showTerminalPanel('debug');
            }
        }
    });
}

// Експортуємо функції
window.KeyboardManager = {
    initializeKeyboardShortcuts
};