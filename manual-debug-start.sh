#!/bin/bash

echo "=== Manual MCP Server Debug Start ==="

# Kill any existing servers
pkill -f models-mcp-server 2>/dev/null
sleep 3

cd /workspaces/codespaces-models/models-mcp-server

echo "1. Starting MCP server with full logging..."
LOG_FILE="./manual-debug.log"
echo "=== Manual Debug Session: $(date) ===" > "$LOG_FILE"

# Start server with comprehensive logging
stdbuf -i0 -o0 -e0 ./models-mcp-server stdio --toolsets models,rating --enable-command-logging 2>&1 | tee -a "$LOG_FILE" &
SERVER_PID=$!

echo "✅ Server started with PID: $SERVER_PID"
echo "📋 Log file: $LOG_FILE"

# Monitor for 10 seconds
echo "🔍 Monitoring server for 10 seconds..."
sleep 10

if kill -0 $SERVER_PID 2>/dev/null; then
    echo "✅ Server is running and stable"
    echo "💡 Now try VS Code reload: Ctrl+Shift+P -> 'Developer: Reload Window'"
    echo "📊 Monitor logs: tail -f $LOG_FILE"
else
    echo "❌ Server stopped unexpectedly"
    echo "📋 Last logs:"
    tail -20 "$LOG_FILE"
fi

echo ""
echo "🛑 To stop server: kill $SERVER_PID"
