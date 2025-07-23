#!/bin/bash
# Постійний моніторинг та блокування оригінального Copilot

while true; do
    sleep 30  # Перевірка кожні 30 секунд
    
    # Перевірка чи встановлено оригінальний Copilot
    if code --list-extensions 2>/dev/null | grep -q "GitHub.copilot"; then
        echo "⚠️  Виявлено автовстановлення GitHub.copilot - видаляю..."
        code --uninstall-extension GitHub.copilot >/dev/null 2>&1 || true
        echo "✅ GitHub.copilot видалено"
    fi
    
    if code --list-extensions 2>/dev/null | grep -q "GitHub.copilot-chat"; then
        echo "⚠️  Виявлено автовстановлення GitHub.copilot-chat - видаляю..."
        code --uninstall-extension GitHub.copilot-chat >/dev/null 2>&1 || true
        echo "✅ GitHub.copilot-chat видалено"
    fi
done
