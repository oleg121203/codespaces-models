# 🧪 Test Commands for Copilot Enhanced v2.0.1

## ✅ Команди для тестування:

### 1. 🚀 Basic Commands
```
Ctrl+Shift+P → "Copilot Enhanced: Open Enhanced Chat"
Ctrl+Shift+P → "Copilot Enhanced: Switch to Enhanced Mode"  
Ctrl+Shift+P → "Copilot Enhanced: Switch to Original Copilot"
```

### 2. ⌨️ Keyboard Shortcuts
```
Ctrl+Shift+E         → Open Enhanced Chat
Ctrl+Shift+M         → Select Model
Ctrl+Shift+A         → Select Agent
Ctrl+Shift+F         → Fastest Model (Llama 3.1 8B)
Ctrl+Shift+G         → GPT-4o
Ctrl+Shift+Alt+A     → Analyze Code (with selected text)
```

### 3. 🤖 Model Commands
```
Ctrl+Shift+P → "Copilot Enhanced: Select AI Model"
Ctrl+Shift+P → "Copilot Enhanced: Use Fastest Model (Llama 3.1 8B)"
Ctrl+Shift+P → "Copilot Enhanced: Use Most Powerful Model (Llama 3.1 405B)"
Ctrl+Shift+P → "Copilot Enhanced: Use GPT-4o"
```

### 4. 👤 Agent Commands
```
Ctrl+Shift+P → "Copilot Enhanced: Select Agent"
```

### 5. 🔍 Code Analysis
```
1. Select some code
2. Ctrl+Shift+P → "Copilot Enhanced: Analyze Code"
3. Or use Ctrl+Shift+Alt+A
```

### 6. ⚙️ Settings
```
Ctrl+Shift+P → "Copilot Enhanced: Open MCP Settings"
```

## 🎯 Expected Results:

### ✅ Working Commands Should:
- Show success messages
- Open Enhanced Chat panel
- Display model/agent selection dialogs
- Create status bar items
- Show activity bar icon

### ❌ If Commands Don't Work:
```
1. Check VS Code Developer Console:
   Help → Toggle Developer Tools → Console

2. Reload Window:
   Ctrl+Shift+P → "Developer: Reload Window"

3. Check Extension Status:
   Ctrl+Shift+X → Search "Copilot MCP Enhanced"
   Should show "Enabled" status

4. Check Output Panel:
   View → Output → Select "Copilot MCP Enhanced"
```

## 🔧 Troubleshooting Steps:

### Step 1: Verify Installation
```bash
code --list-extensions | grep copilot-mcp
# Should show: undefined.copilot-mcp-enhanced-2.0.1
```

### Step 2: Force Reload
```
Ctrl+Shift+P → "Developer: Reload Window With Extensions Disabled"
Then: "Developer: Reload Window"
```

### Step 3: Check Logs
```
F1 → "Developer: Show Output"
Select "Copilot MCP Enhanced" from dropdown
Look for activation messages
```

### Step 4: Manual Activation
```
Ctrl+Shift+P → "Developer: Show Running Extensions"
Find "Copilot MCP Enhanced" 
Should show "Active" status
```

## 📋 Success Indicators:

1. **Welcome Message**: Shows "🚀 Copilot Enhanced v2.0 is ready!"
2. **Status Bar**: Shows "🚀 Enhanced | 🤖 Model | 👤 Agent"
3. **Activity Bar**: Shows "🚀 Copilot Enhanced" icon
4. **Commands Work**: All commands respond without "not found" errors
5. **Chat Panel**: Opens with tabs and selectors

## 🎉 When Everything Works:

You should see:
- Enhanced Chat panel with Original/Enhanced tabs
- Model selector dropdown (16 AI models)
- Agent selector dropdown
- Status bar indicators
- All keyboard shortcuts working
- All commands in Command Palette

**Ready for seamless AI development experience! 🚀**
