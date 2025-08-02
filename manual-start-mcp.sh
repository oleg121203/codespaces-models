#!/bin/bash

echo "=== Manual MCP Server Start ==="

# Set environment
export MCP_SERVER_LOG_LEVEL=debug
export MCP_SERVER_TIMEOUT=30

# Start server with proper logging
echo "Starting MCP server manually..."
cd /workspaces/codespaces-models/models-mcp-server

# Create log file
./models-mcp-server stdio --toolsets models,rating --log-file ./manual-start.log 2>&1 &
SERVER_PID=$!

echo "Server started with PID: $SERVER_PID"
echo "Log file: $(pwd)/manual-start.log"

# Wait a bit and check if it's running
sleep 3
if kill -0 $SERVER_PID 2>/dev/null; then
    echo "✅ Server is running"
    echo "Now restart VS Code or reload window"
    echo "The server should be picked up automatically"
else
    echo "❌ Server failed to start"
    if [ -f manual-start.log ]; then
        echo "Log content:"
        cat manual-start.log
    fi
fi
