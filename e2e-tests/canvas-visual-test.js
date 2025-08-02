const { test, expect } = require('@playwright/test');

test.describe('Canvas Visual Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Відкриваємо Canvas додаток
    await page.goto('http://localhost:5173');
    
    // Чекаємо, поки сторінка завантажиться
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
  });

  test('Перевірка візуальних накладень тексту', async ({ page }) => {
    console.log('🔍 Перевіряємо візуальні накладення тексту...');
    
    // Робимо скріншот повної сторінки
    await page.screenshot({ 
      path: '/workspaces/codespaces-models/e2e-tests/screenshots/full-page.png',
      fullPage: true 
    });
    
    // Перевіряємо основні контейнери
    const mainContainers = await page.locator('div[class*="App"], main, [role="main"], body > div').all();
    
    console.log(`📦 Знайдено ${mainContainers.length} основних контейнерів`);
    
    for (let i = 0; i < Math.min(mainContainers.length, 5); i++) {
      const container = mainContainers[i];
      if (await container.isVisible()) {
        const boundingBox = await container.boundingBox();
        const className = await container.getAttribute('class');
        
        if (boundingBox) {
          console.log(`� Контейнер ${i + 1}: class="${className || 'no-class'}" - x=${boundingBox.x}, y=${boundingBox.y}, width=${boundingBox.width}, height=${boundingBox.height}`);
          
          // Перевіряємо, чи не виходить за межі viewport
          const viewport = page.viewportSize();
          if (boundingBox.x + boundingBox.width > viewport.width) {
            console.warn(`⚠️ Контейнер виходить за межі viewport справа`);
          }
        }
      }
    }
  });

  test('Перевірка правої панелі та resize handle', async ({ page }) => {
    console.log('🔍 Перевіряємо праву панель та resize handle...');
    
    // Спочатку відкриваємо праву панель (натискаючи на якийсь елемент)
    await page.waitForTimeout(2000);
    
    // Шукаємо праву панель
    const rightPanel = await page.locator('[class*="right"], .bg-dark-800, [style*="backdrop-blur"]').first();
    
    if (await rightPanel.isVisible()) {
      const panelBox = await rightPanel.boundingBox();
      console.log(`📱 Права панель знайдена: x=${panelBox.x}, y=${panelBox.y}, width=${panelBox.width}, height=${panelBox.height}`);
      
      // Робимо скріншот правої панелі
      await page.screenshot({ 
        path: '/workspaces/codespaces-models/e2e-tests/screenshots/right-panel-before.png',
        fullPage: true 
      });
      
      // Шукаємо resize handle
      const resizeHandles = await page.locator('[class*="resize"], [class*="handle"]').all();
      
      console.log(`🔧 Знайдено ${resizeHandles.length} resize handles`);
      
      for (let i = 0; i < resizeHandles.length; i++) {
        const handle = resizeHandles[i];
        if (await handle.isVisible()) {
          const handleBox = await handle.boundingBox();
          const handleClass = await handle.getAttribute('class');
          
          console.log(`🔧 Resize handle ${i + 1}: class="${handleClass}", x=${handleBox.x}, y=${handleBox.y}, width=${handleBox.width}, height=${handleBox.height}`);
          
          // Перевіряємо позицію handle відносно панелі
          const relativeX = handleBox.x - panelBox.x;
          console.log(`📏 Відносна позиція handle: ${relativeX}px від лівого краю панелі`);
          
          if (relativeX < 10) {
            console.log(`✅ Handle правильно розташований на лівому краю панелі`);
          } else if (relativeX > panelBox.width / 2) {
            console.warn(`⚠️ Handle розташований праворуч від центру панелі (потрібно перемістити на лівий край)`);
          } else {
            console.log(`📍 Handle розташований в центрі панелі`);
          }
          
          // Тестуємо перетягування handle
          if (relativeX < 10) {
            console.log(`🔧 Тестуємо перетягування handle...`);
            
            // Зберігаємо початкові розміри панелі
            const initialWidth = panelBox.width;
            
            // Перетягуємо handle вліво (зменшуємо панель)
            await handle.hover();
            await page.mouse.down();
            await page.mouse.move(handleBox.x - 50, handleBox.y);
            await page.waitForTimeout(500);
            await page.mouse.up();
            await page.waitForTimeout(500);
            
            // Перевіряємо нові розміри
            const newPanelBox = await rightPanel.boundingBox();
            const widthDiff = initialWidth - newPanelBox.width;
            
            console.log(`📏 Зміна ширини панелі: ${widthDiff}px (початкова: ${initialWidth}px, нова: ${newPanelBox.width}px)`);
            
            if (Math.abs(widthDiff) > 10) {
              console.log(`✅ Resize handle працює правильно!`);
            } else {
              console.warn(`⚠️ Resize handle не працює належним чином`);
            }
            
            // Робимо скріншот після зміни розміру
            await page.screenshot({ 
              path: '/workspaces/codespaces-models/e2e-tests/screenshots/right-panel-after-resize.png',
              fullPage: true 
            });
          }
        }
      }
    } else {
      console.log('❌ Права панель не знайдена або не відкрита');
      
      // Спробуємо відкрити праву панель, натиснувши на якийсь node
      const nodes = await page.locator('[data-node-id], .node, [class*="node"]').all();
      if (nodes.length > 0) {
        console.log(`🔍 Знайдено ${nodes.length} вузлів, пробуємо натиснути на перший...`);
        await nodes[0].click();
        await page.waitForTimeout(1000);
        
        // Повторюємо перевірку
        const rightPanelAfterClick = await page.locator('[class*="right"], .bg-dark-800, [style*="backdrop-blur"]').first();
        if (await rightPanelAfterClick.isVisible()) {
          console.log(`✅ Права панель відкрилася після натискання на node`);
        } else {
          console.log(`❌ Права панель досі не відкрита`);
        }
      }
    }
  });

});
