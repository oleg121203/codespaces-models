#!/bin/bash

echo "=== Testing VS Code Extension Activation ==="

# Check if extension is actually loading by looking for it in the extension host
echo "1. Checking extension host processes..."
ps aux | grep "extensionHost" | grep -v grep

echo
echo "2. Searching for MCP-related processes..."
ps aux | grep -i mcp | grep -v grep

echo
echo "3. Creating a simple command palette test..."

# Create a test file that might trigger the extension
echo 'console.log("Testing MCP extension...");' > /workspaces/codespaces-models/test-mcp-trigger.js

echo "4. Checking if extension shows up in VS Code logs..."

# Try to find any VS Code log directories
echo "VS Code log directories:"
find /home/codespace -name "*vscode*" -type d 2>/dev/null | grep -i log | head -5

# Check if there are any MCP-related log files
echo
echo "5. Looking for MCP-related files in VS Code data..."
find /home/codespace/.vscode-remote -name "*mcp*" -o -name "*models*" 2>/dev/null

echo
echo "6. Testing if we can manually start the MCP server with exact VS Code environment..."

# Kill any existing MCP servers first
pkill -f "models-mcp-server" 2>/dev/null || true
sleep 2

# Start with exact VS Code environment
cd /vscode/bin/linux-x64/488a1f239235055e34e673291fb8d8c810886f81
export ELECTRON_RUN_AS_NODE=1
export PYTHON_PATH=/usr/local/python/current

echo "Starting MCP server with VS Code environment..."
timeout 10s /workspaces/codespaces-models/models-mcp-server/debug-mcp-wrapper.sh stdio --toolsets models,rating &
MCP_PID=$!

sleep 3

echo "MCP server process status:"
if ps -p $MCP_PID >/dev/null 2>&1; then
    echo "✅ MCP server is running (PID: $MCP_PID)"
else
    echo "❌ MCP server failed to start"
fi

# Clean up
kill $MCP_PID 2>/dev/null || true

echo
echo "7. Final extension check..."
code --list-extensions | grep -E "(models|mcp)"

echo "=== Test Complete ==="
