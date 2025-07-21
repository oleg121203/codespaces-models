#!/usr/bin/env python3
"""
Quick Demo Script for GitHub Models MCP Server with VS Code Integration
Швидкий демо-скрипт для тестування MCP сервера з VS Code інтеграцією
"""

import asyncio
import sys
import os
import subprocess
import time
import json
import requests
from pathlib import Path

# Add the MCP server to Python path
sys.path.insert(0, str(Path(__file__).parent))

def print_header(text):
    """Print formatted header"""
    print(f"\n{'='*60}")
    print(f"🎯 {text}")
    print(f"{'='*60}\n")

def print_step(step, text):
    """Print formatted step"""
    print(f"📋 Step {step}: {text}")

def check_prerequisites():
    """Check if all prerequisites are met"""
    print_header("Checking Prerequisites")
    
    # Check Python
    print_step(1, "Checking Python...")
    python_version = sys.version_info
    if python_version.major >= 3 and python_version.minor >= 8:
        print(f"✅ Python {python_version.major}.{python_version.minor}.{python_version.micro}")
    else:
        print(f"❌ Python 3.8+ required, found {python_version.major}.{python_version.minor}")
        return False
    
    # Check VS Code
    print_step(2, "Checking VS Code...")
    try:
        result = subprocess.run(['code', '--version'], capture_output=True, text=True)
        if result.returncode == 0:
            version = result.stdout.strip().split('\n')[0]
            print(f"✅ VS Code {version}")
        else:
            print("❌ VS Code not found in PATH")
            return False
    except FileNotFoundError:
        print("❌ VS Code not found")
        return False
    
    # Check Node.js
    print_step(3, "Checking Node.js...")
    try:
        result = subprocess.run(['node', '--version'], capture_output=True, text=True)
        if result.returncode == 0:
            version = result.stdout.strip()
            print(f"✅ Node.js {version}")
        else:
            print("❌ Node.js not found")
            return False
    except FileNotFoundError:
        print("❌ Node.js not found")
        return False
    
    return True

def start_mcp_server():
    """Start the MCP server"""
    print_header("Starting MCP Server")
    
    print_step(1, "Launching MCP Server...")
    
    # Change to MCP server directory
    mcp_dir = Path(__file__).parent / "github-models-mcp-server"
    os.chdir(mcp_dir)
    
    # Start server in background
    process = subprocess.Popen([
        sys.executable, "-m", "github_models_mcp.gui.core.app"
    ], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    
    # Wait for server to start
    print_step(2, "Waiting for server startup...")
    for i in range(30):
        try:
            response = requests.get("http://localhost:8000/api/v1/health", timeout=1)
            if response.status_code == 200:
                print(f"✅ MCP Server started successfully!")
                return process
        except:
            pass
        time.sleep(1)
        print(f"   Attempt {i+1}/30...")
    
    print("❌ Failed to start MCP Server")
    process.terminate()
    return None

def test_mcp_api():
    """Test MCP API endpoints"""
    print_header("Testing MCP API")
    
    base_url = "http://localhost:8000/api/v1"
    
    # Test health
    print_step(1, "Testing health endpoint...")
    try:
        response = requests.get(f"{base_url}/health")
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Health check passed: {data['status']}")
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Health check error: {e}")
        return False
    
    # Test stats
    print_step(2, "Testing stats endpoint...")
    try:
        response = requests.get(f"{base_url}/stats")
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Stats retrieved: {data.get('requests', 0)} requests")
        else:
            print(f"❌ Stats failed: {response.status_code}")
    except Exception as e:
        print(f"❌ Stats error: {e}")
    
    # Test models
    print_step(3, "Testing models endpoint...")
    try:
        response = requests.get(f"{base_url}/models")
        if response.status_code == 200:
            data = response.json()
            models = data.get('models', [])
            print(f"✅ Available models: {', '.join(models)}")
        else:
            print(f"❌ Models failed: {response.status_code}")
    except Exception as e:
        print(f"❌ Models error: {e}")
    
    return True

def install_vscode_extension():
    """Install VS Code extension"""
    print_header("Installing VS Code Extension")
    
    extension_dir = Path(__file__).parent / "vscode-extension"
    extension_file = extension_dir / "github-models-mcp-extension-1.0.0.vsix"
    
    if not extension_file.exists():
        print_step(1, "Creating extension package...")
        os.chdir(extension_dir)
        result = subprocess.run(['vsce', 'package'], capture_output=True, text=True)
        if result.returncode != 0:
            print(f"❌ Failed to create extension package: {result.stderr}")
            return False
        print("✅ Extension package created")
    
    print_step(2, "Installing extension in VS Code...")
    result = subprocess.run([
        'code', '--install-extension', str(extension_file), '--force'
    ], capture_output=True, text=True)
    
    if result.returncode == 0:
        print("✅ Extension installed successfully")
        return True
    else:
        print(f"❌ Extension installation failed: {result.stderr}")
        return False

def create_test_workspace():
    """Create test workspace"""
    print_header("Creating Test Workspace")
    
    workspace_dir = Path("/tmp/mcp-vscode-demo")
    workspace_dir.mkdir(exist_ok=True)
    
    # Create test files
    test_files = {
        "test.py": '''# GitHub Models MCP Test File
"""
Test file for GitHub Models MCP VS Code Extension
This file demonstrates the integration capabilities.
"""

def hello_mcp():
    """Test function for MCP completion"""
    print("Hello from GitHub Models MCP!")
    
def calculate_fibonacci(n):
    """Calculate fibonacci sequence"""
    if n <= 1:
        return n
    return calculate_fibonacci(n-1) + calculate_fibonacci(n-2)

# Try typing here and test MCP enhanced completions:

''',
        "test.js": '''// GitHub Models MCP Test JavaScript File
/**
 * Test file for GitHub Models MCP VS Code Extension
 * Demonstrates JavaScript support and enhanced completions
 */

function greetUser(name) {
    console.log(`Hello, ${name}! Welcome to MCP enhanced VS Code!`);
}

class MCPDemo {
    constructor() {
        this.name = "GitHub Models MCP";
    }
    
    showCapabilities() {
        return [
            "Enhanced code completion",
            "Copilot interception",
            "Context-aware suggestions",
            "Real-time AI assistance"
        ];
    }
}

// Try typing here and test MCP features:

''',
        "README.md": '''# GitHub Models MCP VS Code Extension Demo

Welcome to the GitHub Models MCP VS Code Extension demo workspace!

## 🚀 Features Tested

### 1. Enhanced Chat
- Open the MCP chat panel in the sidebar
- Ask questions about your code
- Get context-aware responses

### 2. Copilot Interception  
- Use GitHub Copilot as usual
- MCP server enhances and intercepts requests
- Get improved suggestions with project context

### 3. Control Panel
- Open Command Palette (`Ctrl+Shift+P`)
- Run "MCP: Open Control Panel"
- Monitor requests, stats, and logs

### 4. Available Commands

```
Ctrl+Shift+P → "MCP: Enhanced Chat with GitHub Models"
Ctrl+Shift+P → "MCP: Open Control Panel" 
Ctrl+Shift+P → "MCP: Toggle Copilot Interception"
Ctrl+Shift+P → "MCP: Clear MCP Logs"
```

## 📊 Testing Instructions

1. **Test Enhanced Chat**: 
   - Click the robot icon in the Activity Bar
   - Type: "Explain this code" and select some code
   
2. **Test Copilot Interception**:
   - Start typing in `test.py` or `test.js`
   - Notice enhanced suggestions
   
3. **Monitor Activity**:
   - Check the Control Panel for real-time stats
   - View logs of intercepted requests

## 🎯 What to Expect

- ✨ Better code completions with project context
- 🎮 Full control over Copilot requests  
- 📊 Real-time monitoring and analytics
- 🤖 Enhanced AI assistance through GitHub Models

Enjoy testing your MCP VS Code Extension! 🎉
''',
        ".vscode/settings.json": json.dumps({
            "mcp.server.url": "http://localhost:8000",
            "mcp.intercept.enabled": True,
            "mcp.enhance.responses": True,
            "mcp.logging.enabled": True,
            "editor.suggestOnTriggerCharacters": True,
            "editor.quickSuggestions": {
                "other": True,
                "comments": True,
                "strings": True
            }
        }, indent=2)
    }
    
    print_step(1, f"Creating workspace at {workspace_dir}")
    
    # Create .vscode directory
    vscode_dir = workspace_dir / ".vscode"
    vscode_dir.mkdir(exist_ok=True)
    
    for filename, content in test_files.items():
        filepath = workspace_dir / filename
        filepath.parent.mkdir(exist_ok=True)
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"   ✅ Created {filename}")
    
    print_step(2, "Opening workspace in VS Code...")
    os.chdir(workspace_dir)
    subprocess.Popen(['code', '.', '--new-window'])
    
    return workspace_dir

def main():
    """Main demo function"""
    print_header("GitHub Models MCP VS Code Extension Demo")
    print("🎯 This demo will set up and test the full MCP VS Code integration")
    
    # Check prerequisites
    if not check_prerequisites():
        print("\n❌ Prerequisites not met. Please install missing dependencies.")
        return 1
    
    # Start MCP server
    server_process = start_mcp_server()
    if not server_process:
        print("\n❌ Failed to start MCP server.")
        return 1
    
    try:
        # Test API
        if not test_mcp_api():
            print("\n❌ API tests failed.")
            return 1
        
        # Install extension
        if not install_vscode_extension():
            print("\n❌ Extension installation failed.")
            return 1
        
        # Create test workspace
        workspace_dir = create_test_workspace()
        
        print_header("Demo Complete!")
        print("🎉 VS Code Extension Demo is ready!")
        print(f"📁 Test workspace: {workspace_dir}")
        print("🌐 MCP Server: http://localhost:8000")
        print("\n📋 Next Steps:")
        print("1. VS Code should open with the test workspace")
        print("2. Try the MCP commands in Command Palette (Ctrl+Shift+P)")
        print("3. Test enhanced chat and Copilot interception")
        print("4. Monitor activity in the Control Panel")
        print("\n⚠️  Press Ctrl+C to stop the MCP server when done")
        
        # Keep server running
        try:
            server_process.wait()
        except KeyboardInterrupt:
            print("\n🛑 Stopping MCP server...")
            server_process.terminate()
            server_process.wait()
            print("✅ Demo stopped successfully")
            
    except Exception as e:
        print(f"\n❌ Demo error: {e}")
        server_process.terminate()
        return 1
    
    return 0

if __name__ == "__main__":
    sys.exit(main())
