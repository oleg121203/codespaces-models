#!/bin/bash

echo "=== Restarting MCP Server ==="

# Kill existing MCP processes with force
echo "1. Stopping existing MCP processes..."
pkill -9 -f models-mcp-server
sleep 3

# Verify no processes are running
echo "2. Checking for remaining processes..."
REMAINING_PROCESSES=$(pgrep -f models-mcp-server)
if [ -n "$REMAINING_PROCESSES" ]; then
    echo "❌ Some processes still running: $REMAINING_PROCESSES"
    echo "   Killing them forcefully..."
    kill -9 $REMAINING_PROCESSES
    sleep 2
else
    echo "✅ All processes stopped"
fi

# Final check
FINAL_CHECK=$(pgrep -f models-mcp-server)
if [ -n "$FINAL_CHECK" ]; then
    echo "❌ Warning: Some processes still exist: $FINAL_CHECK"
else
    echo "✅ Clean shutdown confirmed"
fi

# Check VS Code extension status
echo "3. MCP Extension status:"
code --list-extensions | grep models-mcp

echo "4. Current configuration:"
grep -A 10 -B 2 "models-mcp" .vscode/settings.json

echo "5. ✅ Ready to restart VS Code or reload window"
echo "   - Press Ctrl+Shift+P and run 'Developer: Reload Window'"
echo "   - Or completely restart VS Code"

echo "6. If problems persist, check VS Code output:"
echo "   - View > Output > Select 'Models MCP' from dropdown"
