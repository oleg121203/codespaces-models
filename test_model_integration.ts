// Тест интеграции MCP Enhanced Extension

async function testModelIntegration() {
    console.log('🚀 Тестирование интеграции модели...');

    // Пример запроса к модели
    const testPrompt = "Объясни что такое TypeScript";

    console.log(`📝 Тестовый запрос: ${testPrompt}`);

    // Здесь должна сработать интеграция с GitHub Models
    console.log('✅ Ожидаем ответ от активной модели...');
}

// Запускаем тест
testModelIntegration().catch(console.error);

export { testModelIntegration };
