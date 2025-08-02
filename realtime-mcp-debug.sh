#!/bin/bash

echo "=== Real-time MCP Debugging ==="

# Clean up any existing processes
pkill -f models-mcp-server 2>/dev/null
sleep 2

# Start monitoring in background
echo "🔍 Starting real-time MCP monitoring..."

LOG_FILE="/workspaces/codespaces-models/models-mcp-server/debug-stdio.log"
rm -f "$LOG_FILE"

echo "📊 Open multiple terminals and run these commands:"
echo ""
echo "Terminal 1 - Monitor MCP logs:"
echo "tail -f /workspaces/codespaces-models/models-mcp-server/debug-stdio.log"
echo ""
echo "Terminal 2 - Monitor VS Code extension logs:"
echo "code --list-extensions | grep mcp && echo 'Extension installed'"
echo ""
echo "Terminal 3 - Monitor processes:"
echo "watch -n 1 'ps aux | grep -E \"(mcp|models)\" | grep -v grep'"

echo ""
echo "🚀 Alternative debugging approach - Manual server start:"

# Create manual start script
cat > /workspaces/codespaces-models/manual-debug-start.sh << 'EOF'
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
EOF

chmod +x /workspaces/codespaces-models/manual-debug-start.sh

echo ""
echo "📋 Debug options created:"
echo "   1. Run: bash manual-debug-start.sh"
echo "   2. Or reload VS Code and monitor: tail -f $LOG_FILE"

echo ""
echo "🔧 Quick diagnosis:"

# Test server directly
echo "Testing MCP server directly..."
timeout 10 /workspaces/codespaces-models/models-mcp-server/models-mcp-server health 2>&1 && echo "✅ Health check passed" || echo "❌ Health check failed"

echo ""
echo "💡 Root cause analysis:"
echo "   • 30s timeout was too aggressive"
echo "   • Environment may need 120s for reliable startup"
echo "   • Debug wrapper will show exact VS Code communication"

echo ""
echo "🎯 Next steps:"
echo "   1. Run manual debug start for controlled testing"
echo "   2. Or reload VS Code with debug wrapper active"
echo "   3. Monitor logs to see where initialization fails"
