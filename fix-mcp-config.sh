#!/bin/bash

echo "=== Fixing MCP Server Configuration ==="
echo

# Check for MCP server configurations in VS Code settings
echo "1. Searching for MCP server configurations..."
find /home/codespace/.vscode-remote -name "settings.json" -exec grep -l "mcpServers\|imagesorcery" {} \; 2>/dev/null

# Check for any references to imagesorcery
echo "2. Searching for imagesorcery references..."
find /home/codespace -name "*.json" -exec grep -l "imagesorcery" {} \; 2>/dev/null

# Show current PATH
echo "3. Current PATH:"
echo $PATH

# Test uvx
echo "4. Testing uvx installation:"
which uvx && uvx --version

echo
echo "=== Solutions ==="
echo "1. Restart VS Code completely (close and reopen)"
echo "2. If error persists, check VS Code settings for 'mcpServers' configuration"
echo "3. Remove any reference to 'imagesorcery' from your settings"
echo "4. Consider using a real image processing package if needed"
