#!/usr/bin/env python3
"""
Final VS Code Extension Demo
Фінальне демо VS Code Extension з повним функціоналом
"""

import subprocess
import time
import requests
import json
import os
from pathlib import Path

def print_header(text):
    print(f"\n{'='*60}")
    print(f"🎯 {text}")
    print(f"{'='*60}\n")

def print_step(step, text):
    print(f"📋 Step {step}: {text}")

def test_mcp_server():
    """Test MCP server functionality"""
    print_header("Testing MCP Server API")
    
    base_url = "http://localhost:8000/api/v1"
    
    # Test health
    print_step(1, "Health check...")
    try:
        response = requests.get(f"{base_url}/health")
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Server healthy: {data['status']}")
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Health check error: {e}")
        return False
    
    # Test stats
    print_step(2, "Statistics...")
    try:
        response = requests.get(f"{base_url}/stats")
        data = response.json()
        print(f"✅ Stats: {data['requests']} requests, {data['intercepted']} intercepted")
    except Exception as e:
        print(f"❌ Stats error: {e}")
    
    # Test enhanced chat
    print_step(3, "Enhanced chat...")
    try:
        response = requests.post(f"{base_url}/chat/enhanced", json={
            "message": "Hello MCP!",
            "context": {
                "workspace": {"name": "demo"},
                "activeEditor": {"fileName": "test.py", "language": "python"}
            }
        })
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Chat response: {len(data['content'])} characters")
        else:
            print(f"❌ Chat failed: {response.status_code}")
    except Exception as e:
        print(f"❌ Chat error: {e}")
    
    # Test Copilot interception
    print_step(4, "Copilot interception...")
    try:
        response = requests.post(f"{base_url}/copilot/intercept", json={
            "original_request": {
                "type": "inline_completion",
                "position": {"line": 5, "character": 10}
            }
        })
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Copilot intercept: {len(data.get('completions', []))} completions")
        else:
            print(f"❌ Intercept failed: {response.status_code}")
    except Exception as e:
        print(f"❌ Intercept error: {e}")
    
    return True

def install_extension():
    """Install VS Code extension"""
    print_header("Installing VS Code Extension")
    
    extension_dir = Path(__file__).parent / "vscode-extension"
    extension_file = extension_dir / "github-models-mcp-extension-1.0.0.vsix"
    
    print_step(1, f"Extension path: {extension_file}")
    
    if not extension_file.exists():
        print("❌ Extension VSIX file not found!")
        print("💡 Run this first:")
        print("   cd vscode-extension")
        print("   npm install")
        print("   npm run compile")
        print("   vsce package")
        return False
    
    print_step(2, "Installing extension...")
    result = subprocess.run([
        'code', '--install-extension', str(extension_file), '--force'
    ], capture_output=True, text=True)
    
    if result.returncode == 0:
        print("✅ Extension installed successfully!")
        return True
    else:
        print(f"❌ Installation failed: {result.stderr}")
        return False

def create_demo_workspace():
    """Create demonstration workspace"""
    print_header("Creating Demo Workspace")
    
    workspace_dir = Path("/tmp/mcp-vscode-demo")
    workspace_dir.mkdir(exist_ok=True)
    
    # VS Code settings
    vscode_dir = workspace_dir / ".vscode"
    vscode_dir.mkdir(exist_ok=True)
    
    settings = {
        "mcp.server.url": "http://localhost:8000",
        "mcp.intercept.enabled": True,
        "mcp.enhance.responses": True,
        "mcp.logging.enabled": True
    }
    
    with open(vscode_dir / "settings.json", 'w') as f:
        json.dump(settings, f, indent=2)
    
    # Test Python file
    test_py = '''# GitHub Models MCP VS Code Extension Demo
"""
This file demonstrates MCP enhanced VS Code capabilities.
Try the following:

1. Use Ctrl+Shift+P and search for "MCP" commands
2. Type code below and see enhanced completions
3. Ask questions in the MCP chat panel
4. Monitor activity in the Control Panel
"""

def fibonacci_sequence(n):
    """Generate fibonacci sequence up to n numbers"""
    if n <= 0:
        return []
    elif n == 1:
        return [0]
    elif n == 2:
        return [0, 1]
    
    sequence = [0, 1]
    for i in range(2, n):
        # Try typing here - MCP will enhance suggestions!
        
        
    return sequence

def analyze_text(text):
    """Analyze text and return statistics"""
    # MCP can help complete this function with context awareness
    
    
class DataProcessor:
    """A class for processing data with AI assistance"""
    
    def __init__(self):
        # Try auto-completion here
        
    
    def process_data(self, data):
        """Process data using AI-enhanced suggestions"""
        # Type here and see MCP magic!
        

# Test the MCP functionality:
# 1. Type 'fib' and press Tab - see enhanced completion
# 2. Ask MCP chat: "How can I optimize this fibonacci function?"
# 3. Use Copilot as usual - it's now enhanced by MCP!

if __name__ == "__main__":
    # Complete this main function with MCP assistance
    '''
    
    with open(workspace_dir / "test.py", 'w') as f:
        f.write(test_py)
    
    # JavaScript test file
    test_js = '''// MCP Enhanced JavaScript Demo
/**
 * This JavaScript file demonstrates MCP capabilities
 */

class MCPDemo {
    constructor() {
        this.name = "GitHub Models MCP";
        // Try autocomplete here
        
    }
    
    async fetchData(url) {
        // MCP can help complete this async function
        
        
    }
    
    processResults(data) {
        // Let MCP suggest the implementation
        
        
    }
}

// Try these:
// 1. Type 'const demo = new ' and see suggestions
// 2. Ask MCP: "Help me add error handling to this class"
// 3. Use GitHub Copilot - now enhanced with project context!

function calculateComplexOperation(a, b, c) {
    // MCP will provide context-aware suggestions
    
    
}

// Export for testing
module.exports = MCPDemo;
'''
    
    with open(workspace_dir / "test.js", 'w') as f:
        f.write(test_js)
    
    # README
    readme = '''# MCP VS Code Extension Demo Workspace

## 🎉 Welcome to the GitHub Models MCP Demo!

This workspace demonstrates the full capabilities of the MCP VS Code Extension.

### 🚀 What to Test

#### 1. MCP Commands (Ctrl+Shift+P)
- `MCP: Open Control Panel` - Monitor all activity
- `MCP: Enhanced Chat with GitHub Models` - AI chat with project context
- `MCP: Toggle Copilot Interception` - Control Copilot enhancement
- `MCP: Clear MCP Logs` - Reset activity logs

#### 2. Enhanced Code Completion
- Type code in `test.py` or `test.js`
- Notice how suggestions include project context
- MCP intercepts and enhances all completions

#### 3. Copilot Integration
- Use GitHub Copilot normally (if available)
- MCP intercepts and enhances all requests
- Get better suggestions with project context

#### 4. AI Chat Assistant
- Open the MCP chat panel (robot icon in sidebar)
- Ask questions about your code
- Get context-aware responses

### 📊 Monitoring

The Control Panel shows real-time statistics:
- Total requests processed
- Copilot requests intercepted  
- Responses enhanced by MCP
- Performance metrics

### 🎯 Expected Behavior

1. **All AI suggestions** go through your MCP server
2. **Enhanced completions** with project context
3. **Real-time monitoring** of AI usage
4. **Full control** over AI interactions

### 🔧 Settings

Check `.vscode/settings.json` for MCP configuration:

```json
{
  "mcp.server.url": "http://localhost:8000",
  "mcp.intercept.enabled": true,
  "mcp.enhance.responses": true,
  "mcp.logging.enabled": true
}
```

## 🎮 Happy Testing!

You now have **FULL CONTROL** over GitHub Copilot through your MCP server!
'''
    
    with open(workspace_dir / "README.md", 'w') as f:
        f.write(readme)
    
    print_step(1, f"Created workspace at: {workspace_dir}")
    print_step(2, "Opening VS Code...")
    
    # Open VS Code
    subprocess.Popen(['code', str(workspace_dir), '--new-window'])
    
    return workspace_dir

def main():
    """Main demo function"""
    print_header("🎮 GitHub Models MCP VS Code Extension")
    print("Complete integration demo with full Copilot control!")
    
    # Check if server is running
    try:
        response = requests.get("http://localhost:8000/api/v1/health", timeout=2)
        if response.status_code != 200:
            print("❌ MCP Server not responding correctly")
            print("💡 Start the server first:")
            print("   python simple_mcp_demo_server.py")
            return 1
    except:
        print("❌ MCP Server not running!")
        print("💡 Start the server first:")
        print("   python simple_mcp_demo_server.py")
        return 1
    
    print("✅ MCP Server is running!")
    
    # Test server functionality
    if not test_mcp_server():
        print("❌ Server tests failed")
        return 1
    
    # Install extension
    if not install_extension():
        print("❌ Extension installation failed")
        print("💡 Manual installation:")
        print("   cd vscode-extension")
        print("   vsce package")
        print("   code --install-extension github-models-mcp-extension-1.0.0.vsix")
        return 1
    
    # Create demo workspace
    workspace_dir = create_demo_workspace()
    
    print_header("🎉 Demo Ready!")
    print("🚀 VS Code Extension is installed and configured!")
    print(f"📁 Demo workspace: {workspace_dir}")
    print("🌐 MCP Server: http://localhost:8000")
    
    print("\n📋 Next Steps:")
    print("1. VS Code should open with the demo workspace")
    print("2. Open Command Palette (Ctrl+Shift+P)")
    print("3. Try MCP commands (search for 'MCP:')")
    print("4. Test enhanced code completion")
    print("5. Monitor activity in Control Panel")
    
    print("\n🎯 What You'll See:")
    print("✨ Enhanced AI completions with project context")
    print("🎮 Full control over GitHub Copilot requests")
    print("📊 Real-time monitoring of AI usage")
    print("🤖 Improved suggestions through GitHub Models")
    
    print("\n🎉 Enjoy your enhanced VS Code with MCP control! 🎉")
    
    return 0

if __name__ == "__main__":
    exit(main())
