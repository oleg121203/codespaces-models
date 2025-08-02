#!/bin/bash

echo "=== Creating MCP Debug Wrapper ==="

# Create a wrapper script that logs all stdio communication
cat > debug-mcp-wrapper.sh << 'EOF'
#!/bin/bash

LOG_FILE="/workspaces/codespaces-models/models-mcp-server/debug-stdio.log"
echo "=== MCP Debug Session Started: $(date) ===" >> "$LOG_FILE"
echo "Command: $0 $@" >> "$LOG_FILE"
echo "PWD: $(pwd)" >> "$LOG_FILE"
echo "Environment:" >> "$LOG_FILE"
env | grep -E "(PATH|NODE|MCP)" >> "$LOG_FILE"
echo "===========================================" >> "$LOG_FILE"

# Use stdbuf to ensure line buffering and tee to log all I/O
exec stdbuf -i0 -o0 -e0 /workspaces/codespaces-models/models-mcp-server/models-mcp-server "$@" 2>&1 | tee -a "$LOG_FILE"
EOF

chmod +x debug-mcp-wrapper.sh

echo "✅ Debug wrapper created"
echo "📝 Updating VS Code configuration to use debug wrapper..."

# Backup current config
cp /workspaces/codespaces-models/.vscode/settings.json /workspaces/codespaces-models/.vscode/settings.json.backup

# Update config to use debug wrapper
cd /workspaces/codespaces-models
cat > .vscode/settings.json << 'EOF'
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
  "models-mcp.initializationTimeout": 60000,
  "models-mcp.requestTimeout": 30000
}
EOF

echo "✅ Configuration updated to use debug wrapper"
echo ""
echo "🔄 Now reload VS Code window: Ctrl+Shift+P -> 'Developer: Reload Window'"
echo "🔍 After reload, check debug log: tail -f models-mcp-server/debug-stdio.log"
echo "📊 This will show exact VS Code <-> MCP communication"
