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
