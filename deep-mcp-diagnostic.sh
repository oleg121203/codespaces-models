#!/bin/bash

echo "=== Deep MCP Diagnostic ==="

# 1. Check VS Code process and extensions
echo "1. VS Code process information:"
ps aux | grep -E "(code|electron)" | grep -v grep | head -5

echo -e "\n2. VS Code extension details:"
code --list-extensions --show-versions | grep -i mcp

echo -e "\n3. VS Code settings verification:"
echo "Local settings (.vscode/settings.json):"
if [ -f .vscode/settings.json ]; then
    grep -A 10 -B 2 "models-mcp" .vscode/settings.json
else
    echo "❌ No local settings found"
fi

echo -e "\nUser settings:"
USER_SETTINGS="$HOME/.vscode-remote/data/User/settings.json"
if [ -f "$USER_SETTINGS" ]; then
    grep -A 10 -B 2 "models-mcp\|mcp" "$USER_SETTINGS" || echo "No MCP settings in user config"
else
    echo "❌ No user settings found"
fi

echo -e "\n4. MCP server detailed test:"
cd /workspaces/codespaces-models/models-mcp-server

# Test direct execution
echo "Testing direct execution..."
timeout 5 ./models-mcp-server --version 2>&1

echo -e "\n5. Environment check:"
echo "PATH: $PATH"
echo "NODE_PATH: $NODE_PATH"
echo "Current working directory: $(pwd)"

echo -e "\n6. File permissions:"
ls -la models-mcp-server

echo -e "\n7. System resources:"
echo "Memory usage:"
free -h
echo "Disk space:"
df -h . | tail -1

echo -e "\n8. Network/socket check:"
netstat -tulpn | grep -E ":1234|:8080|models-mcp" || echo "No MCP network listeners found"

echo -e "\n=== Potential Issues & Solutions ==="
echo "🔍 Possible causes of 'Request timeout: initialize':"
echo "   1. VS Code extension trying to connect before server is ready"
echo "   2. Firewall/security blocking stdio communication"  
echo "   3. Resource constraints (memory/CPU)"
echo "   4. Conflicting processes or ports"
echo "   5. VS Code workspace not properly detecting MCP config"

echo -e "\n💡 Try these solutions in order:"
echo "   1. Close VS Code completely, wait 10 seconds, reopen"
echo "   2. Disable autoStart, start server manually, then reload VS Code"
echo "   3. Check VS Code Output panel for detailed error messages"
echo "   4. Try safe mode: code --disable-extensions, then re-enable MCP only"
