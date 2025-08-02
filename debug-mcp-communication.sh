#!/bin/bash

echo "=== MCP Communication Debug ==="

# Test exact same communication as VS Code
echo "1. Testing exact VS Code communication pattern..."

cd /workspaces/codespaces-models/models-mcp-server

# Create test script that mimics VS Code behavior
cat > test_vscode_communication.cjs << 'EOF'
const { spawn } = require('child_process');

console.log('Starting MCP server...');
const child = spawn('./models-mcp-server', ['stdio', '--toolsets', 'models,rating'], {
  stdio: ['pipe', 'pipe', 'pipe']
});

let receivedData = '';
let startTime = Date.now();

child.stdout.on('data', (data) => {
  receivedData += data.toString();
  console.log(`[${Date.now() - startTime}ms] Received:`, data.toString().trim());
  
  // Look for JSON response
  const lines = receivedData.split('\n');
  for (const line of lines) {
    if (line.trim().startsWith('{')) {
      try {
        const response = JSON.parse(line.trim());
        console.log(`[${Date.now() - startTime}ms] Parsed JSON:`, JSON.stringify(response, null, 2));
        
        if (response.id === 1 && response.result) {
          console.log('✅ SUCCESS: Received initialize response');
          child.kill();
          process.exit(0);
        }
      } catch (e) {
        // Not JSON, ignore
      }
    }
  }
});

child.stderr.on('data', (data) => {
  console.log(`[${Date.now() - startTime}ms] Error:`, data.toString().trim());
});

child.on('close', (code) => {
  console.log(`Server closed with code: ${code}`);
  process.exit(code || 0);
});

child.on('error', (error) => {
  console.log('Failed to start server:', error.message);
  process.exit(1);
});

// Wait for server to start
setTimeout(() => {
  console.log(`[${Date.now() - startTime}ms] Sending initialize message...`);
  
  const initMessage = {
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
  };
  
  const messageStr = JSON.stringify(initMessage) + '\n';
  console.log(`[${Date.now() - startTime}ms] Sending:`, messageStr.trim());
  
  child.stdin.write(messageStr);
}, 1000);

// Timeout after 35 seconds (like VS Code)
setTimeout(() => {
  console.log('❌ TIMEOUT: No response received within 35 seconds');
  child.kill();
  process.exit(1);
}, 35000);
EOF

echo "2. Running communication test..."
node test_vscode_communication.cjs

echo "3. Cleaning up..."
rm -f test_vscode_communication.cjs
