#!/bin/bash

echo "=== Advanced MCP Troubleshooting ==="

# Test if the issue is with buffering or line endings
echo "1. Creating unbuffered MCP wrapper..."
cat > unbuffered-mcp-wrapper.sh << 'EOF'
#!/bin/bash

# Force unbuffered I/O and line flushing
exec stdbuf -i0 -o0 -e0 /workspaces/codespaces-models/models-mcp-server/models-mcp-server "$@"
EOF
chmod +x unbuffered-mcp-wrapper.sh

echo "2. Creating simplified test configuration..."
cat > test-mcp-config.json << 'EOF'
{
  "models-mcp.serverPath": "/workspaces/codespaces-models/models-mcp-server/unbuffered-mcp-wrapper.sh",
  "models-mcp.autoStart": true,
  "models-mcp.logLevel": "debug",
  "models-mcp.serverArgs": ["stdio", "--toolsets", "models"],
  "models-mcp.initializationTimeout": 120000,
  "models-mcp.requestTimeout": 60000
}
EOF

echo "3. Testing manual connection simulation..."
cat > simulate-vscode.cjs << 'EOF'
const { spawn } = require('child_process');

console.log('🧪 Simulating VS Code behavior exactly...');

const child = spawn('/workspaces/codespaces-models/models-mcp-server/models-mcp-server', 
  ['stdio', '--toolsets', 'models,rating'], 
  { 
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, FORCE_COLOR: '0' }
  });

let responseReceived = false;
let startTime = Date.now();

child.stdout.on('data', (data) => {
  const elapsed = Date.now() - startTime;
  console.log(`[${elapsed}ms] 📤 Server output:`, data.toString().trim());
  
  try {
    const response = JSON.parse(data.toString().trim());
    if (response.id === 1 && response.result) {
      responseReceived = true;
      console.log(`[${elapsed}ms] ✅ SUCCESS: Initialize response received!`);
      
      // Send a follow-up request
      setTimeout(() => {
        console.log(`[${Date.now() - startTime}ms] 📨 Sending tools/list...`);
        const toolsMessage = JSON.stringify({
          jsonrpc: "2.0",
          id: 2,
          method: "tools/list"
        }) + '\n';
        child.stdin.write(toolsMessage);
      }, 500);
    } else if (response.id === 2) {
      console.log(`[${elapsed}ms] ✅ Tools list received!`);
      child.kill();
      process.exit(0);
    }
  } catch (e) {
    // Not JSON, ignore
  }
});

child.stderr.on('data', (data) => {
  const elapsed = Date.now() - startTime;
  console.log(`[${elapsed}ms] ⚠️  Server stderr:`, data.toString().trim());
});

child.on('close', (code) => {
  const elapsed = Date.now() - startTime;
  console.log(`[${elapsed}ms] 🛑 Server closed with code: ${code}`);
  
  if (responseReceived) {
    console.log('✅ Test PASSED: MCP server responds correctly');
  } else {
    console.log('❌ Test FAILED: No response received');
  }
  process.exit(code || 0);
});

child.on('error', (error) => {
  console.log('💥 Failed to start server:', error.message);
  process.exit(1);
});

// Send initialize after server starts
setTimeout(() => {
  console.log(`[${Date.now() - startTime}ms] 📨 Sending initialize...`);
  
  const initMessage = JSON.stringify({
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize",
    "params": {
      "protocolVersion": "2024-11-05",
      "capabilities": {
        "tools": {}
      },
      "clientInfo": {
        "name": "models-mcp-copilot",
        "version": "0.1.0"
      }
    }
  }) + '\n';
  
  child.stdin.write(initMessage);
}, 100);

// Timeout after 65 seconds (longer than VS Code)
setTimeout(() => {
  console.log('⏰ Test timed out after 65 seconds');
  child.kill();
  process.exit(1);
}, 65000);
EOF

echo "4. Running comprehensive test..."
node simulate-vscode.cjs

echo ""
echo "📋 Next steps based on test results:"
echo "   ✅ If test PASSED: Issue is VS Code-specific, use debug wrapper"
echo "   ❌ If test FAILED: Issue is with MCP server, need to rebuild"
echo ""
echo "5. 🔧 If issues persist, try:"
echo "   • Use test-mcp-config.json settings"
echo "   • Restart VS Code completely"
echo "   • Check VS Code extension logs"
