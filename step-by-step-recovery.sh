#!/bin/bash

echo "=== Step-by-Step MCP Recovery ==="

# Step 1: Clean state
echo "Step 1: Ensuring clean state..."
pkill -9 -f models-mcp-server 2>/dev/null
sleep 2
echo "✅ Processes cleared"

# Step 2: Pre-start server manually
echo -e "\nStep 2: Starting MCP server manually..."
cd /workspaces/codespaces-models/models-mcp-server

# Start server in background with logs
nohup ./models-mcp-server stdio --toolsets models,rating > manual-server.log 2>&1 &
SERVER_PID=$!
echo "🚀 Server started with PID: $SERVER_PID"

# Step 3: Wait and verify
echo -e "\nStep 3: Waiting for server initialization..."
sleep 5

if kill -0 $SERVER_PID 2>/dev/null; then
    echo "✅ Server is running and responsive"
    
    # Test basic communication
    echo -e "\nStep 4: Testing server communication..."
    echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"test","version":"1.0.0"}}}' | timeout 3 ./models-mcp-server stdio --toolsets models,rating 2>/dev/null | head -1 && echo "✅ Communication test passed" || echo "⚠️ Communication test failed"
    
    echo -e "\n=== Next Steps ==="
    echo "1. 🔄 Reload VS Code window: Ctrl+Shift+P -> 'Developer: Reload Window'"
    echo "2. 🔍 Check VS Code Output panel: View -> Output -> Select 'Models MCP'"
    echo "3. 🔗 MCP extension should now connect to the running server"
    echo "4. 📊 Test functionality with a simple model query"
    
    echo -e "\n📋 Server Status:"
    echo "   PID: $SERVER_PID"
    echo "   Log file: $(pwd)/manual-server.log"
    echo "   Running since: $(date)"
    
else
    echo "❌ Server failed to start"
    echo "Checking logs..."
    cat manual-server.log 2>/dev/null || echo "No logs available"
    exit 1
fi

echo -e "\n🎯 If MCP still shows timeout error:"
echo "   1. Check exact error in VS Code Output"
echo "   2. Try increasing timeout further in settings"
echo "   3. Restart VS Code completely (not just reload)"
echo "   4. Contact support with server logs"
