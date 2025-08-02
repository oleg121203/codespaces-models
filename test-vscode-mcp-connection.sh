#!/bin/bash

ec// Use exactly the same command VS Code uses
const child = spawn('/workspaces/codespaces-models/models-mcp-server/models-mcp-server', 
  ['stdio', '--toolsets', 'models,rating'], 
  { 
    stdio: ['pipe', 'pipe', 'pipe'],
    cwd: '/vscode/bin/linux-x64/488a1f239235055e34e673291fb8d8c810886f81',
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      PYTHON_PATH: '/usr/local/python/current'
    }
  });al VS Code MCP Connection Test ==="

# Check if the MCP server is responding to VS Code-style requests
echo "1. Testing MCP server with VS Code-like initialization..."

cd /workspaces/codespaces-models/models-mcp-server

# Create a test client that exactly mimics VS Code behavior
cat > test_vscode_mcp_client.cjs << 'EOF'
const { spawn } = require('child_process');

console.log('🧪 Testing VS Code -> MCP Server connection...');

// Use exactly the same command VS Code uses
const child = spawn('/workspaces/codespaces-models/models-mcp-server/debug-mcp-wrapper.sh', 
  ['stdio', '--toolsets', 'models,rating'], 
  { 
    stdio: ['pipe', 'pipe', 'pipe'],
    cwd: '/vscode/bin/linux-x64/488a1f239235055e34e673291fb8d8c810886f81',
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      PYTHON_PATH: '/usr/local/python/current'
    }
  });

let startTime = Date.now();
let responseReceived = false;

child.stdout.on('data', (data) => {
  const elapsed = Date.now() - startTime;
  console.log(`[${elapsed}ms] 📤 Server response:`, data.toString().trim());
  
  try {
    const response = JSON.parse(data.toString().trim());
    if (response.id === 1 && response.result) {
      responseReceived = true;
      console.log(`[${elapsed}ms] ✅ SUCCESS: Initialize completed successfully!`);
      console.log('🎯 MCP server is responding correctly to VS Code requests');
      child.kill();
      process.exit(0);
    }
  } catch (e) {
    // Not JSON, might be status message
  }
});

child.stderr.on('data', (data) => {
  const elapsed = Date.now() - startTime;
  console.log(`[${elapsed}ms] ⚠️  Server stderr:`, data.toString().trim());
});

child.on('close', (code) => {
  const elapsed = Date.now() - startTime;
  console.log(`[${elapsed}ms] 🛑 Process closed with code: ${code}`);
  
  if (responseReceived) {
    console.log('✅ Test PASSED: MCP server works correctly');
  } else {
    console.log('❌ Test FAILED: No proper response received');
  }
  process.exit(code || 0);
});

child.on('error', (error) => {
  console.log('💥 Failed to start process:', error.message);
  process.exit(1);
});

// Send the exact initialization message VS Code sends
setTimeout(() => {
  console.log(`[${Date.now() - startTime}ms] 📨 Sending VS Code initialization...`);
  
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
}, 1000);

// Wait maximum 2 minutes (like VS Code)
setTimeout(() => {
  if (!responseReceived) {
    console.log('⏰ Test timed out after 120 seconds');
    console.log('❌ This matches the VS Code timeout behavior');
    child.kill();
    process.exit(1);
  }
}, 120000);
EOF

echo "2. Running connection test..."
node test_vscode_mcp_client.cjs

echo "3. Cleaning up..."
rm -f test_vscode_mcp_client.cjs
