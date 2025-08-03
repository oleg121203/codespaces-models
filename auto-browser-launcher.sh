#!/bin/bash

# 🌐 Auto Browser Launcher for Canvas MCP
# Автоматично відкриває браузер після запуску сервісів

set -e

FRONTEND_PORT=5173
API_PORT=3000
FRONTEND_URL="http://localhost:${FRONTEND_PORT}"
API_HEALTH_URL="http://localhost:${API_PORT}/health"
MAX_WAIT=60

echo "🌐 Auto Browser Launcher starting..."
echo "📍 Frontend URL: $FRONTEND_URL"
echo "🔍 API Health URL: $API_HEALTH_URL"

# Функція для перевірки доступності сервісу
check_service() {
    local url=$1
    local name=$2
    
    echo "🔍 Checking $name at $url..."
    if curl -f "$url" > /dev/null 2>&1; then
        echo "✅ $name is ready"
        return 0
    else
        echo "⏳ $name not ready yet..."
        return 1
    fi
}

# Очікування запуску сервісів
echo "⏳ Waiting for services to be ready (max ${MAX_WAIT}s)..."
start_time=$(date +%s)

while true; do
    current_time=$(date +%s)
    elapsed=$((current_time - start_time))
    
    if [ $elapsed -ge $MAX_WAIT ]; then
        echo "❌ Timeout waiting for services after ${MAX_WAIT}s"
        exit 1
    fi
    
    if check_service "$FRONTEND_URL" "Frontend" && check_service "$API_HEALTH_URL" "API"; then
        echo "✅ All services are ready!"
        break
    fi
    
    sleep 2
done

# Затримка для стабілізації
echo "⏳ Stabilizing services..."
sleep 3

# Спроба відкрити в зовнішньому браузері
echo "🌐 Attempting to open in external browser..."
if [ -n "$BROWSER" ]; then
    echo "🔧 Using \$BROWSER: $BROWSER"
    if "$BROWSER" "$FRONTEND_URL" 2>/dev/null; then
        echo "✅ Opened in external browser: $BROWSER"
        exit 0
    else
        echo "⚠️ Failed to open in \$BROWSER, trying alternatives..."
    fi
fi

# Спроба відкрити в Chrome
if command -v google-chrome >/dev/null 2>&1; then
    echo "🔧 Trying Google Chrome..."
    if google-chrome "$FRONTEND_URL" 2>/dev/null &; then
        echo "✅ Opened in Google Chrome"
        exit 0
    fi
elif command -v chromium >/dev/null 2>&1; then
    echo "🔧 Trying Chromium..."
    if chromium "$FRONTEND_URL" 2>/dev/null &; then
        echo "✅ Opened in Chromium"
        exit 0
    fi
elif command -v chromium-browser >/dev/null 2>&1; then
    echo "🔧 Trying Chromium Browser..."
    if chromium-browser "$FRONTEND_URL" 2>/dev/null &; then
        echo "✅ Opened in Chromium Browser"
        exit 0
    fi
fi

# Спроба відкрити в Firefox
if command -v firefox >/dev/null 2>&1; then
    echo "🔧 Trying Firefox..."
    if firefox "$FRONTEND_URL" 2>/dev/null &; then
        echo "✅ Opened in Firefox"
        exit 0
    fi
fi

# Fallback: VS Code Simple Browser
echo "🔧 Fallback: Opening in VS Code Simple Browser..."
if code --command simpleBrowser.show --args "$FRONTEND_URL" 2>/dev/null; then
    echo "✅ Opened in VS Code Simple Browser"
else
    echo "❌ Failed to open in any browser"
    echo "📝 Manual URL: $FRONTEND_URL"
    exit 1
fi
