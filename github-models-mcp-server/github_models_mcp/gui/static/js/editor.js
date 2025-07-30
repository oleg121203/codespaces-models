/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/editor.js */
// === ФУНКЦІЇ РЕДАКТОРА ===

// Ініціалізація Monaco Editor
function initializeMonacoEditor() {
    require.config({ paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs' }});
    
    require(['vs/editor/editor.main'], function() {
        window.monacoEditor = monaco.editor.create(document.getElementById('monacoEditor'), {
            value: `# Ласкаво просимо до GitHub Models MCP Server GUI!

Це сучасний веб-інтерфейс для управління GitHub Models MCP Server.

## Можливості:
- 📝 Редактор коду з підсвічуванням синтаксису
- 🤖 Інтеграція з AI моделями
- 📁 Провідник файлів
- 🔧 Управління MCP сервером
- 💬 Чат з AI асистентом

## Як почати:
1. Запустіть MCP сервер кнопкою "Запустити"
2. Відкрийте файли в провіднику зліва
3. Почніть редагування коду
4. Використовуйте чат для допомоги з кодом

Успішного кодування! 🚀`,
            language: 'markdown',
            theme: 'vs-dark',
            automaticLayout: true,
            minimap: { enabled: true },
            fontSize: 14,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            wordWrap: 'on'
        });
        
        // Обробник змін
        window.monacoEditor.onDidChangeModelContent(function() {
            if (window.activeTab) {
                // Позначити файл як змінений
                window.activeTab.modified = true;
                updateTabTitle(window.activeTab);
            }
        });
    });
}

// Створення вкладки
function createTab(tab) {
    const tabsContainer = document.getElementById('editorTabs');
    
    // Видалити активність з інших вкладок
    tabsContainer.querySelectorAll('.editor-tab').forEach(t => t.classList.remove('active'));
    
    // Створити нову вкладку
    const tabElement = document.createElement('div');
    tabElement.className = 'editor-tab active';
    tabElement.innerHTML = `
        <span class="tab-title">${tab.name}</span>
        <span class="tab-close" onclick="EditorManager.closeTab('${tab.path}')">&times;</span>
    `;
    
    tabElement.onclick = (e) => {
        if (!e.target.classList.contains('tab-close')) {
            switchToTab(tab);
        }
    };
    
    tabsContainer.appendChild(tabElement);
    window.currentFiles[tab.path] = tab;
    window.activeTab = tab;
}

// Переключення між вкладками
function switchToTab(tab) {
    window.activeTab = tab;
    loadContentInEditor(tab.content, getLanguageFromFileName(tab.name));
    
    // Оновити активну вкладку
    document.querySelectorAll('.editor-tab').forEach(t => t.classList.remove('active'));
    event.currentTarget.classList.add('active');
}

// Закриття вкладки
function closeTab(filePath) {
    const tab = window.currentFiles[filePath];
    if (tab && tab.modified) {
        if (!confirm('Файл був змінений. Закрити без збереження?')) {
            return;
        }
    }
    
    delete window.currentFiles[filePath];
    // Видалити елемент вкладки
    event.target.parentElement.remove();
    
    // Якщо це була активна вкладка, переключитися на іншу
    if (window.activeTab === tab) {
        const remainingTabs = Object.keys(window.currentFiles);
        if (remainingTabs.length > 0) {
            switchToTab(window.currentFiles[remainingTabs[0]]);
        } else {
            window.activeTab = null;
            window.monacoEditor.setValue('');
        }
    }
}

// Завантаження контенту в редактор
function loadContentInEditor(content, language) {
    const model = monaco.editor.createModel(content, language);
    window.monacoEditor.setModel(model);
}

// Визначення мови за іменем файлу
function getLanguageFromFileName(fileName) {
    const ext = fileName.split('.').pop().toLowerCase();
    const languages = {
        'js': 'javascript',
        'ts': 'typescript',
        'py': 'python',
        'html': 'html',
        'css': 'css',
        'json': 'json',
        'md': 'markdown',
        'yml': 'yaml',
        'yaml': 'yaml',
        'xml': 'xml',
        'sh': 'shell'
    };
    return languages[ext] || 'plaintext';
}

// Оновлення заголовку вкладки
function updateTabTitle(tab) {
    const tabTitle = document.querySelector(`[onclick*="${tab.path}"]`).querySelector('.tab-title');
    tabTitle.textContent = tab.name + (tab.modified ? ' •' : '');
}

// Експортуємо функції
window.EditorManager = {
    initializeMonacoEditor,
    createTab,
    switchToTab,
    closeTab,
    loadContentInEditor,
    getLanguageFromFileName,
    updateTabTitle
};