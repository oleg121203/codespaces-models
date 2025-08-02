#!/bin/bash

echo "=== Testing MCP Connection ==="

# Test basic JSON-RPC communication
echo "1. Testing JSON-RPC communication..."

# Create a simple test script
cat > /tmp/test_mcp.js << 'EOF'
const { spawn } = require('child_process');

const child = spawn('/workspaces/codespaces-models/models-mcp-server/models-mcp-server', 
  ['stdio', '--toolsets', 'models,rating'], 
  { stdio: ['pipe', 'pipe', 'pipe'] });

let responseCount = 0;
const expectedResponses = 3;

child.stdout.on('data', (data) => {
  console.log('Response:', data.toString().trim());
  responseCount++;
  
  if (responseCount >= expectedResponses) {
    child.kill();
    console.log('✅ All tests completed successfully');
    process.exit(0);
  }
});

child.stderr.on('data', (data) => {
  console.log('Error:', data.toString());
});

child.on('close', (code) => {
  console.log(`Server exited with code: ${code}`);
  process.exit(code || 0);
});

// Send test messages
setTimeout(() => {
  console.log('Sending initialize...');
  child.stdin.write(JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "test", version: "1.0.0" }
    }
  }) + '\n');
}, 100);

setTimeout(() => {
  console.log('Sending tools/list...');
  child.stdin.write(JSON.stringify({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/list"
  }) + '\n');
}, 2000);

setTimeout(() => {
  console.log('Sending prompts/list...');
  child.stdin.write(JSON.stringify({
    jsonrpc: "2.0",
    id: 3,
    method: "prompts/list"
  }) + '\n');
}, 4000);

// Timeout after 10 seconds
setTimeout(() => {
  console.log('❌ Test timed out');
  child.kill();
  process.exit(1);
}, 10000);
EOF

# Run the test
echo "2. Running MCP communication test..."
node /tmp/test_mcp.js

echo "3. Cleaning up..."
rm -f /tmp/test_mcp.js
