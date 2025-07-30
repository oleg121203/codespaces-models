/* filepath: /workspaces/codespaces-models/github-models-mcp-server/github_models_mcp/gui/static/js/files.js */
// === ФУНКЦІЇ РОБОТИ З ФАЙЛАМИ ===

// Завантаження дерева файлів
async function loadFileTree(path = '') {
    console.log('Loading file tree for path:', path);
    try {
        const response = await fetch(`/api/files?path=${encodeURIComponent(path)}`);
        const data = await response.json();
        
        console.log('File tree response:', data);
        
        if (data.error) {
            console.error('Помилка завантаження файлів:', data.error);
            return;
        }
        
        displayFileTree(data.files, data.path);
    } catch (error) {
        console.error('Помилка запиту файлів:', error);
    }
}

// Відображення дерева файлів
function displayFileTree(files, currentPath) {
    console.log('Displaying file tree:', files, 'Current path:', currentPath);
    const fileTree = document.getElementById('fileTree');
    if (!fileTree) return;
    
    fileTree.innerHTML = '';
    
    // Додати кнопку "Назад" якщо не в корені
    if (currentPath && currentPath.includes('/') && currentPath !== '/') {
        const parentItem = document.createElement('li');
        parentItem.innerHTML = '<i class="fas fa-arrow-up"></i> ..';
        parentItem.onclick = () => {
            const parentPath = currentPath.split('/').slice(0, -1).join('/') || '/';
            loadFileTree(parentPath);
        };
        fileTree.appendChild(parentItem);
    }
    
    files.forEach(file => {
        const item = document.createElement('li');
        const icon = file.type === 'directory' ? 'fa-folder' : 'fa-file';
        item.innerHTML = `<i class="fas ${icon}"></i> ${file.name}`;
        
        item.onclick = () => {
            if (file.type === 'directory') {
                loadFileTree(file.path);
            } else {
                openFile(file.path, file.name);
            }
        };
        
        fileTree.appendChild(item);
    });
    
    console.log('File tree updated with', files.length, 'items');
}

// Відкриття файлу
async function openFile(filePath, fileName) {
    try {
        const response = await fetch(`/api/file/content?path=${encodeURIComponent(filePath)}`);
        const data = await response.json();
        
        if (data.error) {
            alert('Помилка відкриття файлу: ' + data.error);
            return;
        }
        
        // Створити нову вкладку
        const tab = {
            path: filePath,
            name: fileName,
            content: data.content,
            modified: false
        };
        
        if (window.EditorManager) {
            window.EditorManager.createTab(tab);
            window.EditorManager.loadContentInEditor(data.content, window.EditorManager.getLanguageFromFileName(fileName));
        }
        
    } catch (error) {
        console.error('Помилка завантаження файлу:', error);
    }
}

// Експортуємо функції
window.FileManager = {
    loadFileTree,
    displayFileTree,
    openFile
};