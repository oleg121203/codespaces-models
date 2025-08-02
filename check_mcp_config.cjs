const fs = require("fs");
const path = require("path");
const { spawn, exec } = require("child_process");

// Possible MCP config locations
const locations = [
  `${process.env.HOME}/.vscode-remote/data/Machine/settings.json`,
  `${process.env.HOME}/.vscode-remote/data/User/settings.json`,
  ".vscode/settings.json",
  "settings.json",
];

console.log("=== MCP Server Diagnostic Tool ===\n");

// Check if MCP server binary exists and is executable
function checkMCPServer() {
  console.log("1. Checking MCP server binary...");
  const serverPath =
    "/workspaces/codespaces-models/models-mcp-server/models-mcp-server";

  if (fs.existsSync(serverPath)) {
    console.log("✅ MCP server binary found");
    try {
      const stats = fs.statSync(serverPath);
      console.log(`   Size: ${stats.size} bytes`);
      console.log(
        `   Executable: ${stats.mode & parseInt("111", 8) ? "Yes" : "No"}`
      );
      console.log(`   Modified: ${stats.mtime}`);
    } catch (error) {
      console.log(`❌ Error checking binary: ${error.message}`);
    }
  } else {
    console.log("❌ MCP server binary not found");
  }
}

// Test MCP server health
function testMCPHealth() {
  console.log("\n2. Testing MCP server health...");
  return new Promise((resolve) => {
    exec(
      "cd /workspaces/codespaces-models/models-mcp-server && ./models-mcp-server health",
      (error, stdout, stderr) => {
        if (error) {
          console.log(`❌ Health check failed: ${error.message}`);
          if (stderr) console.log(`   Error: ${stderr}`);
        } else {
          console.log(`✅ Health check: ${stdout.trim()}`);
        }
        resolve();
      }
    );
  });
}

// Check running processes
function checkProcesses() {
  console.log("\n3. Checking running MCP processes...");
  return new Promise((resolve) => {
    exec(
      'ps aux | grep -E "(mcp|models)" | grep -v grep',
      (error, stdout, stderr) => {
        if (stdout.trim()) {
          console.log("✅ Found running processes:");
          stdout
            .trim()
            .split("\n")
            .forEach((line) => {
              console.log(`   ${line}`);
            });
        } else {
          console.log("❌ No MCP processes running");
        }
        resolve();
      }
    );
  });
}

// Check VS Code extensions
function checkExtensions() {
  console.log("\n4. Checking VS Code extensions...");
  return new Promise((resolve) => {
    exec("code --list-extensions | grep -i mcp", (error, stdout, stderr) => {
      if (stdout.trim()) {
        console.log("✅ Found MCP extensions:");
        stdout
          .trim()
          .split("\n")
          .forEach((line) => {
            console.log(`   ${line}`);
          });
      } else {
        console.log("❌ No MCP extensions found");
      }
      resolve();
    });
  });
}

// Check configuration files
function checkConfigurations() {
  console.log("\n5. Checking MCP configuration in possible locations...");
  locations.forEach((loc) => {
    if (fs.existsSync(loc)) {
      console.log(`\n📁 Found: ${loc}`);
      try {
        const content = fs.readFileSync(loc, "utf8");
        if (content.includes("mcp") || content.includes("MCP")) {
          console.log("✅ Contains MCP configuration");
          // Extract MCP related parts
          const lines = content.split("\n");
          const mcpLines = lines.filter((line, index) => {
            return (
              line.toLowerCase().includes("mcp") ||
              lines[index - 1]?.toLowerCase().includes("mcp") ||
              lines[index + 1]?.toLowerCase().includes("mcp")
            );
          });
          console.log("MCP-related lines:");
          mcpLines.forEach((line) => console.log("  " + line));
        } else {
          console.log("❌ No MCP configuration found");
        }
      } catch (error) {
        console.log(`❌ Error reading file: ${error.message}`);
      }
    } else {
      console.log(`❌ Not found: ${loc}`);
    }
  });
}

// Test MCP server startup
function testMCPStartup() {
  console.log("\n6. Testing MCP server startup...");
  return new Promise((resolve) => {
    const child = spawn(
      "/workspaces/codespaces-models/models-mcp-server/models-mcp-server",
      ["stdio", "--toolsets", "models,rating"],
      {
        stdio: ["pipe", "pipe", "pipe"],
        timeout: 5000,
      }
    );

    let output = "";
    let errorOutput = "";

    child.stdout.on("data", (data) => {
      output += data.toString();
    });

    child.stderr.on("data", (data) => {
      errorOutput += data.toString();
    });

    const timeout = setTimeout(() => {
      child.kill();
      console.log("⚠️  Server startup test timed out (5s)");
      if (output) console.log(`   Output: ${output}`);
      if (errorOutput) console.log(`   Error: ${errorOutput}`);
      resolve();
    }, 5000);

    child.on("close", (code) => {
      clearTimeout(timeout);
      if (code === 0) {
        console.log("✅ Server started successfully");
      } else {
        console.log(`❌ Server exited with code: ${code}`);
      }
      if (output) console.log(`   Output: ${output}`);
      if (errorOutput) console.log(`   Error: ${errorOutput}`);
      resolve();
    });

    child.on("error", (error) => {
      clearTimeout(timeout);
      console.log(`❌ Failed to start server: ${error.message}`);
      resolve();
    });

    // Send initialize message
    setTimeout(() => {
      try {
        const initMessage =
          JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "initialize",
            params: {
              protocolVersion: "2024-11-05",
              capabilities: {},
              clientInfo: {
                name: "test-client",
                version: "1.0.0",
              },
            },
          }) + "\n";
        child.stdin.write(initMessage);
      } catch (error) {
        console.log(`❌ Failed to send initialize: ${error.message}`);
      }
    }, 1000);
  });
}

// Suggest fixes
function suggestFixes() {
  console.log("\n=== Suggested Fixes ===");
  console.log("1. 🔄 Restart VS Code completely");
  console.log("2. 🔧 Check VS Code MCP extension is installed and enabled");
  console.log("3. 📝 Verify MCP server configuration in settings.json");
  console.log(
    "4. 🏗️  Rebuild MCP server if needed: cd models-mcp-server && go build"
  );
  console.log("5. 🔍 Check logs in VS Code Output panel (MCP section)");
  console.log("6. ⏱️  Increase timeout in MCP extension settings");
  console.log(
    "7. 🚀 Try manual server start: ./models-mcp-server stdio --toolsets models,rating"
  );
}

// Main execution
async function main() {
  checkMCPServer();
  await testMCPHealth();
  await checkProcesses();
  await checkExtensions();
  checkConfigurations();
  await testMCPStartup();
  suggestFixes();
}

main().catch(console.error);
