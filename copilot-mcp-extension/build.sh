#!/bin/bash

echo "🚀 Building Copilot MCP Enhanced Extension..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is required but not installed"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is required but not installed"
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Install VS Code extension tools if not present
if ! command -v vsce &> /dev/null; then
    echo "📦 Installing VS Code Extension Manager..."
    npm install -g vsce
fi

# Compile TypeScript
echo "🔨 Compiling TypeScript..."
npm run compile

if [ $? -ne 0 ]; then
    echo "❌ TypeScript compilation failed"
    exit 1
fi

# Run linting
echo "🧹 Running linter..."
npm run lint

if [ $? -ne 0 ]; then
    echo "⚠️ Linting issues found, but continuing..."
fi

# Create dist directory if it doesn't exist
mkdir -p dist

# Package the extension
echo "📦 Packaging extension..."
vsce package --out dist/

if [ $? -ne 0 ]; then
    echo "❌ Extension packaging failed"
    exit 1
fi

# Get the generated .vsix file name
VSIX_FILE=$(ls dist/*.vsix | head -1)

if [ -z "$VSIX_FILE" ]; then
    echo "❌ No .vsix file found"
    exit 1
fi

echo "✅ Extension built successfully: $VSIX_FILE"

# Offer to install the extension
read -p "🔄 Do you want to install the extension locally? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "📥 Installing extension locally..."
    code --install-extension "$VSIX_FILE" --force
    
    if [ $? -eq 0 ]; then
        echo "✅ Extension installed successfully!"
        echo "🔄 Please reload VS Code to activate the extension"
        
        read -p "🔄 Do you want to reload VS Code now? (y/n): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            echo "🔄 Reloading VS Code..."
            code --reload-window
        fi
    else
        echo "❌ Extension installation failed"
        exit 1
    fi
fi

echo "🎉 Build completed successfully!"
echo "📁 Extension package: $VSIX_FILE"
echo "📋 To manually install: code --install-extension $VSIX_FILE"
