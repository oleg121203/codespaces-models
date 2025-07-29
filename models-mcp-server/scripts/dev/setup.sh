#!/bin/bash
# Development environment setup script

set -e

echo "🚀 Setting up development environment for Models MCP Server..."

# Check if Go is installed
if ! command -v go &> /dev/null; then
    echo "❌ Go is not installed. Please install Go 1.21 or later."
    exit 1
fi

# Check Go version
GO_VERSION=$(go version | cut -d' ' -f3 | sed 's/go//')
echo "✅ Go version: $GO_VERSION"

# Install dependencies
echo "📦 Installing Go dependencies..."
go mod download
go mod tidy

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file from example..."
    cp .env.example .env
    echo "⚠️  Please update .env file with your actual configuration values"
fi

# Build the project
echo "🔨 Building project..."
make build

# Install development tools
echo "🛠️  Installing development tools..."
go install github.com/golangci/golangci-lint/cmd/golangci-lint@latest
go install golang.org/x/tools/cmd/goimports@latest
go install github.com/vektra/mockery/v2@latest

echo "✅ Development environment setup complete!"
echo ""
echo "Next steps:"
echo "1. Update .env file with your configuration"
echo "2. Run 'make dev' to start development server"
echo "3. Run 'make test' to run tests"
