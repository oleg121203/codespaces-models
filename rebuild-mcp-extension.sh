#!/bin/bash

echo "=== Complete MCP Extension Rebuild & Reinstall ==="

# Step 1: Remove existing extension
echo "1. Removing existing MCP extension..."
code --uninstall-extension models-mcp.models-mcp-copilot || echo "Extension not found or already removed"

# Wait for uninstall
sleep 3

# Step 2: Check extension directory structure
echo "2. Checking VS Code extension structure..."
ls -la /workspaces/codespaces-models/models-mcp-server/vscode-extension/ 2>/dev/null || echo "Extension directory not found"

# Step 3: Navigate to extension directory and rebuild
echo "3. Checking if extension source exists..."
if [ -d "/workspaces/codespaces-models/models-mcp-server/vscode-extension" ]; then
    echo "✅ Found VS Code extension source"
    cd /workspaces/codespaces-models/models-mcp-server/vscode-extension
    
    echo "4. Checking package.json..."
    if [ -f "package.json" ]; then
        echo "✅ Found package.json"
        cat package.json | grep -E "(name|version|main)" | head -5
        
        echo "5. Installing dependencies..."
        npm install || echo "npm install failed"
        
        echo "6. Building extension..."
        npm run compile || npm run build || echo "Build command not found, trying direct compilation"
        
        echo "7. Packaging extension..."
        if command -v vsce &> /dev/null; then
            vsce package
        else
            echo "Installing vsce..."
            npm install -g vsce
            vsce package
        fi
        
        # Find the generated .vsix file
        VSIX_FILE=$(ls -t *.vsix 2>/dev/null | head -1)
        if [ -n "$VSIX_FILE" ]; then
            echo "8. Installing packaged extension: $VSIX_FILE"
            code --install-extension "$VSIX_FILE" --force
        else
            echo "❌ No .vsix file found, trying alternative installation..."
            echo "9. Installing from source directory..."
            code --install-extension . || echo "Failed to install from source"
        fi
    else
        echo "❌ No package.json found in extension directory"
    fi
else
    echo "❌ Extension source directory not found"
    echo "Searching for extension files..."
    find /workspaces/codespaces-models -name "*.vsix" -o -name "package.json" | grep -v node_modules | head -10
fi

# Step 4: Verify installation
echo "10. Verifying installation..."
sleep 3
code --list-extensions | grep -i mcp

# Step 5: Reset configuration
echo "11. Updating configuration with original server path..."
cd /workspaces/codespaces-models

# Backup current settings
cp .vscode/settings.json .vscode/settings.json.pre-rebuild

# Create clean MCP configuration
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
  "models-mcp.serverPath": "/workspaces/codespaces-models/models-mcp-server/models-mcp-server",
  "models-mcp.autoStart": true,
  "models-mcp.logLevel": "debug",
  "models-mcp.serverArgs": ["stdio", "--toolsets", "models,rating"],
  "models-mcp.initializationTimeout": 120000,
  "models-mcp.requestTimeout": 60000
}
EOF

echo "12. ✅ Configuration updated with clean settings"

echo ""
echo "=== Final Steps ==="
echo "🔄 1. Restart VS Code completely (not just reload)"
echo "🔍 2. Check if MCP extension appears in Extensions panel"
echo "📊 3. Test MCP functionality"
echo "🛠️  4. If still fails, check VS Code Output panel for errors"

echo ""
echo "📋 Troubleshooting info:"
echo "   • Extension source: /workspaces/codespaces-models/models-mcp-server/vscode-extension"
echo "   • Current config: /workspaces/codespaces-models/.vscode/settings.json" 
echo "   • Backup config: /workspaces/codespaces-models/.vscode/settings.json.pre-rebuild"
