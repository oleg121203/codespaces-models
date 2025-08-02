#!/bin/bash

echo "=== Manual MCP Extension Activation ==="

# Kill any existing VS Code instances that might be blocking
echo "1. Checking current workspace setup..."
pwd

echo
echo "2. Creating a minimal test to trigger extension activation..."

# Create a simple TypeScript file that might trigger MCP
cat > /workspaces/codespaces-models/test-mcp.ts << 'EOF'
// This file should trigger the MCP extension
console.log("Testing MCP extension activation");

// Try to use some AI model functionality
const models = {
  test: "trigger mcp"
};
EOF

echo "3. Checking if the extension is actually active..."

# Let's check the VS Code extension host logs for our extension
echo "Extension host log directories:"
ls -la /home/codespace/.vscode-remote/data/logs/*/exthost*/ 2>/dev/null | head -5

echo
echo "4. Attempting to manually restart VS Code server..."

# Get the main VS Code server PID
VSCODE_PID=$(ps aux | grep "server-main.js" | grep -v grep | awk '{print $2}' | head -1)
echo "VS Code server PID: $VSCODE_PID"

# Try a different approach - create a workspace settings file that should force reload
echo "5. Creating workspace configuration to force extension reload..."

# Backup existing settings
cp /workspaces/codespaces-models/.vscode/settings.json /workspaces/codespaces-models/.vscode/settings.json.backup

# Add a trigger setting
cat > /workspaces/codespaces-models/.vscode/settings.json << 'EOF'
{
  "css.validate": false,
  "less.validate": false,
  "scss.validate": false,
  "postcss.validate": false,
  "tailwindCSS.includeLanguages": {
    "html": "html",
    "javascript": "javascript",
    "javascriptreact": "javascriptreact",
    "typescript": "typescript",
    "typescriptreact": "typescriptreact"
  },
  "tailwindCSS.experimental.classRegex": [
    "class(Name)?\\s*=\\s*[\"'`]([^\"'`]*)[\"'`]",
    "className\\s*=\\s*[\"'`]([^\"'`]*)[\"'`]"
  ],
  "files.associations": {
    "*.css": "postcss"
  },
  "editor.quickSuggestions": {
    "strings": true
  },
  "css.customData": [".vscode/css_custom_data.json"],
  "css.lint.unknownAtRules": "ignore",
  "scss.lint.unknownAtRules": "ignore",
  "less.lint.unknownAtRules": "ignore",
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit"
  },
  "[javascript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[javascriptreact]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[typescript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[typescriptreact]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[json]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "models-mcp.serverPath": "/workspaces/codespaces-models/models-mcp-server/debug-mcp-wrapper.sh",
  "models-mcp.autoStart": true,
  "models-mcp.logLevel": "debug",
  "models-mcp.serverArgs": ["stdio", "--toolsets", "models,rating"],
  "models-mcp.initializationTimeout": 120000,
  "models-mcp.requestTimeout": 60000,
  "models-mcp.enabled": true
}
EOF

echo "6. Waiting for configuration reload..."
sleep 5

echo "7. Checking MCP server status after configuration change..."
if pgrep -f "models-mcp-server" >/dev/null; then
    echo "✅ MCP server is running"
    ps aux | grep "models-mcp-server" | grep -v grep
else
    echo "❌ MCP server is not running"
fi

echo
echo "8. Checking for any new communication in debug log..."
if [[ -f "/workspaces/codespaces-models/models-mcp-server/debug-stdio.log" ]]; then
    echo "Recent debug log entries (last 10 lines):"
    tail -10 /workspaces/codespaces-models/models-mcp-server/debug-stdio.log
else
    echo "No debug log found"
fi

echo
echo "9. Final status: Extension activation attempt complete"

# Restore original settings
cp /workspaces/codespaces-models/.vscode/settings.json.backup /workspaces/codespaces-models/.vscode/settings.json

rm -f /workspaces/codespaces-models/test-mcp.ts
rm -f /workspaces/codespaces-models/.vscode/settings.json.backup

echo "=== Activation Test Complete ==="
