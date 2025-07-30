// Скрипт для виправлення проблем з іконками
document.addEventListener('DOMContentLoaded', function() {
    // Перевіряємо чи завантажилися шрифти CodeIcon
    function checkIconsLoaded() {
        // Створюємо тестовий елемент з CodeIcon
        const testElement = document.createElement('span');
        testElement.className = 'codicon codicon-files';
        testElement.style.position = 'absolute';
        testElement.style.left = '-9999px';
        testElement.style.visibility = 'hidden';
        document.body.appendChild(testElement);
        
        // Перевіряємо чи відображається іконка
        const computedStyle = window.getComputedStyle(testElement, '::before');
        const content = computedStyle.content;
        
        document.body.removeChild(testElement);
        
        // Якщо content не 'none' і не порожній, іконка завантажилась
        return content && content !== 'none' && content !== '""';
    }
    
    // Функція для перевірки та виправлення іконок
    function fixIcons() {
        // Даємо час на завантаження шрифтів
        setTimeout(() => {
            const iconsLoaded = checkIconsLoaded();
            
            if (!iconsLoaded) {
                console.log('CodeIcon шрифт не завантажився, перевіряємо Font Awesome');
                
                // Перевіряємо Font Awesome
                const testFA = document.createElement('span');
                testFA.className = 'fas fa-folder';
                testFA.style.position = 'absolute';
                testFA.style.left = '-9999px';
                testFA.style.visibility = 'hidden';
                document.body.appendChild(testFA);
                
                const faComputedStyle = window.getComputedStyle(testFA, '::before');
                const faContent = faComputedStyle.content;
                document.body.removeChild(testFA);
                
                const faWorking = faContent && faContent !== 'none' && faContent !== '""';
                
                if (faWorking) {
                    console.log('Font Awesome доступний, використовуємо як fallback');
                    document.body.classList.add('codicon-fallback');
                } else {
                    console.log('Font Awesome теж не доступний, використовуємо emoji fallback');
                    document.body.classList.add('icons-fallback');
                }
            } else {
                console.log('CodeIcon шрифт завантажився успішно');
                // Видаляємо fallback класи якщо вони були додані раніше
                document.body.classList.remove('codicon-fallback', 'icons-fallback');
            }
        }, 500); // Даємо 500мс на завантаження шрифтів
    }
    
    // Перевіряємо іконки після завантаження сторінки
    fixIcons();
    
    // Також перевіряємо після завантаження шрифтів
    if (document.fonts) {
        document.fonts.ready.then(() => {
            setTimeout(fixIcons, 100);
        });
    }
});
