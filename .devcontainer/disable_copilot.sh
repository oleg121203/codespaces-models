#!/bin/bash
# Скрипт для відключення оригінального GitHub Copilot

echo "🚫 Відключення оригінального GitHub Copilot..."

# Відключення через VS Code CLI (якщо доступний)
if command -v code &> /dev/null; then
    echo "📋 Відключення через VS Code CLI..."
    code --uninstall-extension GitHub.copilot 2>/dev/null || true
    code --uninstall-extension GitHub.copilot-chat 2>/dev/null || true
    code --uninstall-extension GitHub.copilot-labs 2>/dev/null || true
    echo "✅ Спроба відключення через CLI завершена"
fi

# Оновлення налаштувань для блокування
echo "⚙️  Застосування налаштувань блокування..."

# Створення/оновлення глобальних налаштувань користувача
mkdir -p ~/.vscode-server/data/User
cat > ~/.vscode-server/data/User/settings.json << EOF
{
    "github.copilot.enable": false,
    "github-copilot.enable": false,
    "extensions.autoUpdate": false,
    "extensions.autoCheckUpdates": false
}
EOF

echo "✅ Налаштування блокування застосовані"
echo "🔄 Перезапустіть VS Code для повного ефекту"
