/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/resizers.js */
// === ІНІЦІАЛІЗАЦІЯ РЕЗАЙЗЕРІВ ===

// Ініціалізація резайзерів панелей
function initializePanelResizers() {
    // Резайзер лівої панелі
    const leftResizer = document.getElementById('leftResizer');
    if (leftResizer) {
        makeResizable(leftResizer, 'left');
    }
    
    // Резайзер правої панелі
    const rightResizer = document.getElementById('rightResizer');
    if (rightResizer) {
        makeResizable(rightResizer, 'right');
    }
    
    // Резайзер терміналу
    const terminalResizer = document.getElementById('terminalResizer');
    if (terminalResizer) {
        makeResizable(terminalResizer, 'terminal');
    }
}

// Функція для створення резайзера
function makeResizable(resizer, panelType) {
    let isResizing = false;
    let startPos = 0;
    let startSize = 0;

    resizer.addEventListener('mousedown', function(e) {
        isResizing = true;
        resizer.classList.add('dragging');
        
        if (panelType === 'terminal') {
            startPos = e.clientY;
            const terminalPanel = document.getElementById('terminalPanel');
            startSize = parseInt(window.getComputedStyle(terminalPanel).height);
        } else {
            startPos = e.clientX;
            const panel = document.getElementById(panelType + 'Panel');
            startSize = parseInt(window.getComputedStyle(panel).width);
        }
        
        document.addEventListener('mousemove', resize);
        document.addEventListener('mouseup', stopResize);
        e.preventDefault();
    });

    function resize(e) {
        if (!isResizing) return;
        
        const panel = document.getElementById(panelType + 'Panel');
        
        if (panelType === 'terminal') {
            const diff = startPos - e.clientY;
            const newHeight = Math.max(100, Math.min(600, startSize + diff));
            panel.style.height = newHeight + 'px';
            if (window.PanelManager && window.PanelManager.panelSizes) {
                window.PanelManager.panelSizes.terminal = newHeight;
            }
        } else if (panelType === 'left') {
            const diff = e.clientX - startPos;
            const newWidth = Math.max(200, Math.min(800, startSize + diff));
            panel.style.width = newWidth + 'px';
            if (window.PanelManager && window.PanelManager.panelSizes) {
                window.PanelManager.panelSizes.left = newWidth;
            }
        } else if (panelType === 'right') {
            const diff = startPos - e.clientX;
            const newWidth = Math.max(200, Math.min(800, startSize + diff));
            panel.style.width = newWidth + 'px';
            if (window.PanelManager && window.PanelManager.panelSizes) {
                window.PanelManager.panelSizes.right = newWidth;
            }
        }
    }

    function stopResize() {
        isResizing = false;
        resizer.classList.remove('dragging');
        document.removeEventListener('mousemove', resize);
        document.removeEventListener('mouseup', stopResize);
    }
}

// Експортуємо функцію
window.ResizersManager = {
    initializePanelResizers
};