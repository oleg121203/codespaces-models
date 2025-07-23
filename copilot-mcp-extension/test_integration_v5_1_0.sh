#!/bin/bash

echo "🧪 Testing Copilot Native Enhanced v5.1.0 Integration..."

# Перевіряємо встановлення розширення
echo "1. Checking extension installation..."
if code --list-extensions | grep -q "copilot-native-enhanced"; then
    echo "✅ Extension installed successfully"
else
    echo "❌ Extension not found"
    exit 1
fi

# Перевіряємо наявність файлів
echo "2. Checking extension files..."
if [ -f "copilot-native-enhanced-5.1.0.vsix" ]; then
    echo "✅ VSIX package exists"
else
    echo "❌ VSIX package not found"
fi

if [ -f "dist/extension.js" ]; then
    echo "✅ Compiled extension.js exists"
else
    echo "❌ Compiled extension.js not found"
fi

# Показуємо розмір пакету
echo "3. Package size:"
ls -lh copilot-native-enhanced-5.1.0.vsix

# Перевіряємо структуру пакету
echo "4. Package contents:"
unzip -l copilot-native-enhanced-5.1.0.vsix | head -20

echo ""
echo "🎉 Integration test completed!"
echo ""
echo "Next steps:"
echo "1. Reload VS Code: Ctrl+Shift+P → 'Developer: Reload Window'"
echo "2. Open Chat panel and look for 'Copilot-Enhanced' participant"
echo "3. Test commands: Ctrl+Shift+P → 'Copilot Enhanced: Select AI Model'"
echo "4. Test chat commands: @copilot /model"
echo ""
