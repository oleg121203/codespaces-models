document.addEventListener('DOMContentLoaded', () => {
    const activityItems = document.querySelectorAll('.action-item');
    const sidebarPanels = document.querySelectorAll('.sidebar-panel');
    const mainViews = document.querySelectorAll('.main-view');

    activityItems.forEach(item => {
        item.addEventListener('click', () => {
            const view = item.dataset.view;

            // Update active state for activity bar
            activityItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');

            // Switch sidebar panel
            sidebarPanels.forEach(panel => {
                panel.style.display = panel.dataset.viewPanel === view ? 'block' : 'none';
            });

            // Switch main content view
            mainViews.forEach(viewContent => {
                viewContent.style.display = viewContent.dataset.viewContent === view ? 'flex' : 'none';
            });
        });
    });

    // Initialize terminal (if it exists in the current view)
    const terminalInput = document.querySelector('.terminal-input');
    if (terminalInput) {
        const terminalOutput = document.querySelector('.terminal-output');
        terminalInput.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                const command = terminalInput.value;
                terminalOutput.innerHTML += `<div><span class="prompt">$</span> ${command}</div>`;
                terminalOutput.innerHTML += `<div>command not found: ${command}</div>`;
                terminalInput.value = '';
                terminalOutput.scrollTop = terminalOutput.scrollHeight;
            }
        });
    }
});
