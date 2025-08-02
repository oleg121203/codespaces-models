#!/bin/bash

echo "=== VS Code MCP Extension Activation Diagnostics ==="

# First, let's check if the extension is properly activated
echo "1. Checking current VS Code processes..."
ps aux | grep -E "(code|electron)" | grep -v grep

echo
echo "2. Starting background log monitoring..."

# Monitor the debug wrapper log in background
tail -f /workspaces/codespaces-models/models-mcp-server/debug.log 2>/dev/null &
TAIL_PID=$!

echo "3. Creating VS Code command to force MCP activation..."

# Create a workspace file that should trigger the extension
cat > /workspaces/codespaces-models/.vscode/tasks.json << 'EOF'
{
    "version": "2.0.0",
    "tasks": [
        {
            "label": "Test MCP Connection",
            "type": "shell",
            "command": "echo",
            "args": ["Testing MCP Extension..."],
            "group": "test"
        }
    ]
}
EOF

echo "4. Reloading VS Code workspace to trigger extension activation..."

# This should trigger extension activation
code --reload --force /workspaces/codespaces-models

echo "5. Waiting 30 seconds for extension activation..."
sleep 30

echo "6. Checking if MCP server received any connections..."
if pgrep -f "models-mcp-server" >/dev/null; then
    echo "✅ MCP server is still running"
    
    # Check debug log for activity
    if [[ -f "/workspaces/codespaces-models/models-mcp-server/debug.log" ]]; then
        echo "📋 Recent debug log entries:"
        tail -10 /workspaces/codespaces-models/models-mcp-server/debug.log
    else
        echo "⚠️  No debug log found"
    fi
else
    echo "❌ MCP server is not running"
fi

# Clean up
kill $TAIL_PID 2>/dev/null

echo
echo "7. Manual extension activation test..."

# Try to manually trigger the extension through VS Code command
code --command "workbench.action.showCommands" &
VSCODE_PID=$!

sleep 5

echo "8. Final status check..."
echo "Current VS Code processes:"
ps aux | grep -E "(code|electron)" | grep -v grep | wc -l

# Check if MCP is working by looking for any JSON-RPC traffic
if [[ -f "/workspaces/codespaces-models/models-mcp-server/debug.log" ]]; then
    JSON_COUNT=$(grep -c "jsonrpc" /workspaces/codespaces-models/models-mcp-server/debug.log 2>/dev/null || echo "0")
    echo "JSON-RPC messages seen: $JSON_COUNT"
    
    if [[ $JSON_COUNT -gt 0 ]]; then
        echo "✅ MCP extension appears to be communicating!"
    else
        echo "❌ No JSON-RPC communication detected"
    fi
fi

echo "=== Diagnostics Complete ==="
