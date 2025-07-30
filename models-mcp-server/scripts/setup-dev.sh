#!/bin/bash

# 🚀 Models MCP Server - Development Environment Setup
# This script automates the complete development environment setup

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_NAME="models-mcp-server"
REQUIRED_GO_VERSION="1.21"
REQUIRED_NODE_VERSION="18"
REQUIRED_DOCKER_VERSION="20.10"

echo -e "${BLUE}🚀 Setting up development environment for ${PROJECT_NAME}${NC}"
echo -e "${BLUE}======================================================${NC}"

# Function to print status messages
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to compare versions
version_ge() {
    printf '%s\n%s\n' "$2" "$1" | sort -V -C
}

# Check operating system
detect_os() {
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        OS="linux"
        DISTRO=$(lsb_release -si 2>/dev/null || echo "Unknown")
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        OS="macos"
        DISTRO="macOS"
    elif [[ "$OSTYPE" == "msys" || "$OSTYPE" == "cygwin" ]]; then
        OS="windows"
        DISTRO="Windows"
    else
        OS="unknown"
        DISTRO="Unknown"
    fi
    
    print_info "Operating System: $DISTRO"
}

# Check and install prerequisites
check_prerequisites() {
    print_info "Checking prerequisites..."
    
    # Check Git
    if command_exists git; then
        GIT_VERSION=$(git --version | cut -d' ' -f3)
        print_status "Git is installed (version $GIT_VERSION)"
    else
        print_error "Git is not installed. Please install Git first."
        exit 1
    fi
    
    # Check Go
    if command_exists go; then
        GO_VERSION=$(go version | cut -d' ' -f3 | sed 's/go//')
        if version_ge "$GO_VERSION" "$REQUIRED_GO_VERSION"; then
            print_status "Go is installed (version $GO_VERSION)"
        else
            print_warning "Go version $GO_VERSION is older than required $REQUIRED_GO_VERSION"
            print_info "Please update Go to version $REQUIRED_GO_VERSION or newer"
        fi
    else
        print_error "Go is not installed. Installing Go..."
        install_go
    fi
    
    # Check Node.js
    if command_exists node; then
        NODE_VERSION=$(node --version | sed 's/v//')
        NODE_MAJOR=$(echo $NODE_VERSION | cut -d'.' -f1)
        if [ "$NODE_MAJOR" -ge "$REQUIRED_NODE_VERSION" ]; then
            print_status "Node.js is installed (version $NODE_VERSION)"
        else
            print_warning "Node.js version $NODE_VERSION is older than required $REQUIRED_NODE_VERSION"
        fi
    else
        print_error "Node.js is not installed. Installing Node.js..."
        install_nodejs
    fi
    
    # Check Docker
    if command_exists docker; then
        DOCKER_VERSION=$(docker --version | cut -d' ' -f3 | sed 's/,//')
        print_status "Docker is installed (version $DOCKER_VERSION)"
        
        # Check if Docker daemon is running
        if docker info >/dev/null 2>&1; then
            print_status "Docker daemon is running"
        else
            print_warning "Docker daemon is not running. Please start Docker."
        fi
    else
        print_warning "Docker is not installed. Some features may not work."
        print_info "To install Docker, visit: https://docs.docker.com/get-docker/"
    fi
    
    # Check Docker Compose
    if command_exists docker-compose || command_exists docker compose; then
        print_status "Docker Compose is available"
    else
        print_warning "Docker Compose is not installed. Some features may not work."
    fi
}

# Install Go (Linux/macOS)
install_go() {
    if [[ "$OS" == "linux" ]]; then
        print_info "Installing Go for Linux..."
        wget -q https://golang.org/dl/go1.21.0.linux-amd64.tar.gz
        sudo rm -rf /usr/local/go
        sudo tar -C /usr/local -xzf go1.21.0.linux-amd64.tar.gz
        echo 'export PATH=$PATH:/usr/local/go/bin' >> ~/.bashrc
        export PATH=$PATH:/usr/local/go/bin
        rm go1.21.0.linux-amd64.tar.gz
        print_status "Go installed successfully"
    elif [[ "$OS" == "macos" ]]; then
        if command_exists brew; then
            brew install go
            print_status "Go installed via Homebrew"
        else
            print_error "Homebrew not found. Please install Go manually from https://golang.org/dl/"
            exit 1
        fi
    fi
}

# Install Node.js
install_nodejs() {
    if [[ "$OS" == "linux" ]]; then
        # Using NodeSource repository
        curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
        sudo apt-get install -y nodejs
        print_status "Node.js installed successfully"
    elif [[ "$OS" == "macos" ]]; then
        if command_exists brew; then
            brew install node
            print_status "Node.js installed via Homebrew"
        else
            print_error "Homebrew not found. Please install Node.js manually"
            exit 1
        fi
    fi
}

# Setup project dependencies
setup_dependencies() {
    print_info "Setting up project dependencies..."
    
    # Go dependencies
    if [ -f "go.mod" ]; then
        print_info "Installing Go dependencies..."
        go mod download
        go mod tidy
        print_status "Go dependencies installed"
    else
        print_warning "go.mod not found. Initializing Go module..."
        go mod init github.com/yourusername/models-mcp-server
        print_status "Go module initialized"
    fi
    
    # Install development tools
    print_info "Installing Go development tools..."
    
    # golangci-lint for linting
    if ! command_exists golangci-lint; then
        curl -sSfL https://raw.githubusercontent.com/golangci/golangci-lint/master/install.sh | sh -s -- -b $(go env GOPATH)/bin v1.54.2
        print_status "golangci-lint installed"
    fi
    
    # govulncheck for security scanning
    go install golang.org/x/vuln/cmd/govulncheck@latest
    
    # Air for hot reloading
    go install github.com/cosmtrek/air@latest
    
    # gofumpt for formatting
    go install mvdan.cc/gofumpt@latest
    
    print_status "Development tools installed"
    
    # Node.js dependencies (if package.json exists)
    if [ -f "package.json" ]; then
        print_info "Installing Node.js dependencies..."
        npm install
        print_status "Node.js dependencies installed"
    fi
}

# Setup development environment files
setup_dev_files() {
    print_info "Setting up development environment files..."
    
    # Create .env.development if it doesn't exist
    if [ ! -f ".env.development" ]; then
        cat > .env.development << 'EOF'
# Development Environment Configuration
GITHUB_TOKEN=your_github_token_here
SERVER_PORT=8080
MCP_PORT=8081
WEBSOCKET_PORT=8082
LOG_LEVEL=debug
DEBUG_MODE=true
CORS_ORIGINS=*
RATE_LIMIT_REQUESTS=10000
RATE_LIMIT_WINDOW=3600
PROMETHEUS_ENABLED=true
PROMETHEUS_PORT=9090
DATABASE_URL=sqlite://./data/dev.db
REDIS_URL=redis://localhost:6379
EOF
        print_status "Created .env.development"
    fi
    
    # Create .air.toml for hot reloading
    if [ ! -f ".air.toml" ]; then
        cat > .air.toml << 'EOF'
root = "."
testdata_dir = "testdata"
tmp_dir = "tmp"

[build]
  args_bin = []
  bin = "./tmp/main"
  cmd = "go build -o ./tmp/main ./cmd/models-mcp-server"
  delay = 1000
  exclude_dir = ["assets", "tmp", "vendor", "testdata", "node_modules"]
  exclude_file = []
  exclude_regex = ["_test.go"]
  exclude_unchanged = false
  follow_symlink = false
  full_bin = ""
  include_dir = []
  include_ext = ["go", "tpl", "tmpl", "html"]
  kill_delay = "0s"
  log = "build-errors.log"
  send_interrupt = false
  stop_on_root = false

[color]
  app = ""
  build = "yellow"
  main = "magenta"
  runner = "green"
  watcher = "cyan"

[log]
  time = false

[misc]
  clean_on_exit = false

[screen]
  clear_on_rebuild = false
EOF
        print_status "Created .air.toml for hot reloading"
    fi
    
    # Create development scripts directory
    mkdir -p scripts/dev
    
    # Create development database setup script
    cat > scripts/dev/setup-db.sh << 'EOF'
#!/bin/bash
# Setup development database

echo "🗄️ Setting up development database..."

# Create data directory
mkdir -p data

# If using PostgreSQL in development
if command -v docker >/dev/null 2>&1; then
    echo "Starting PostgreSQL container for development..."
    docker run --name models-mcp-postgres \
        -e POSTGRES_DB=models_mcp_dev \
        -e POSTGRES_USER=dev \
        -e POSTGRES_PASSWORD=devpass \
        -p 5432:5432 \
        -d postgres:15-alpine
        
    echo "✅ PostgreSQL container started"
    echo "Connection string: postgresql://dev:devpass@localhost:5432/models_mcp_dev"
fi

# If using Redis in development
if command -v docker >/dev/null 2>&1; then
    echo "Starting Redis container for development..."
    docker run --name models-mcp-redis \
        -p 6379:6379 \
        -d redis:7-alpine
        
    echo "✅ Redis container started"
fi

echo "✅ Development database setup complete"
EOF
    chmod +x scripts/dev/setup-db.sh
    
    # Create test script
    cat > scripts/dev/run-tests.sh << 'EOF'
#!/bin/bash
# Run development tests

echo "🧪 Running development tests..."

# Unit tests
echo "Running unit tests..."
go test -v -race -coverprofile=coverage.out ./...

# Generate coverage report
go tool cover -html=coverage.out -o coverage.html

# Security scan
echo "Running security scan..."
govulncheck ./...

# Lint check
echo "Running linter..."
golangci-lint run

echo "✅ All tests completed. Coverage report: coverage.html"
EOF
    chmod +x scripts/dev/run-tests.sh
    
    print_status "Development files created"
}

# Setup VS Code configuration
setup_vscode() {
    print_info "Setting up VS Code configuration..."
    
    mkdir -p .vscode
    
    # VS Code settings
    cat > .vscode/settings.json << 'EOF'
{
    "go.toolsManagement.checkForUpdates": "local",
    "go.useLanguageServer": true,
    "go.gocodeAutoBuild": false,
    "go.lintOnSave": "package",
    "go.vetOnSave": "package",
    "go.buildOnSave": "package",
    "go.testOnSave": false,
    "go.coverOnSave": false,
    "go.formatTool": "gofumpt",
    "go.lintTool": "golangci-lint",
    "go.generateTestsFlags": ["-exported"],
    "editor.formatOnSave": true,
    "editor.codeActionsOnSave": {
        "source.organizeImports": true
    },
    "files.eol": "\n",
    "files.insertFinalNewline": true,
    "files.trimTrailingWhitespace": true,
    "typescript.preferences.quoteStyle": "single",
    "javascript.preferences.quoteStyle": "single"
}
EOF
    
    # VS Code tasks
    cat > .vscode/tasks.json << 'EOF'
{
    "version": "2.0.0",
    "tasks": [
        {
            "label": "build",
            "type": "shell",
            "command": "go",
            "args": ["build", "-o", "bin/models-mcp-server", "./cmd/models-mcp-server"],
            "group": {
                "kind": "build",
                "isDefault": true
            },
            "presentation": {
                "echo": true,
                "reveal": "silent",
                "focus": false,
                "panel": "shared"
            },
            "problemMatcher": "$go"
        },
        {
            "label": "run",
            "type": "shell",
            "command": "./bin/models-mcp-server",
            "group": "build",
            "dependsOn": "build",
            "presentation": {
                "echo": true,
                "reveal": "always",
                "focus": false,
                "panel": "new"
            }
        },
        {
            "label": "test",
            "type": "shell",
            "command": "go",
            "args": ["test", "-v", "./..."],
            "group": {
                "kind": "test",
                "isDefault": true
            },
            "presentation": {
                "echo": true,
                "reveal": "always",
                "focus": false,
                "panel": "shared"
            },
            "problemMatcher": "$go"
        },
        {
            "label": "hot-reload",
            "type": "shell",
            "command": "air",
            "group": "build",
            "presentation": {
                "echo": true,
                "reveal": "always",
                "focus": false,
                "panel": "new"
            }
        }
    ]
}
EOF
    
    # VS Code launch configuration
    cat > .vscode/launch.json << 'EOF'
{
    "version": "0.2.0",
    "configurations": [
        {
            "name": "Launch Server",
            "type": "go",
            "request": "launch",
            "mode": "auto",
            "program": "${workspaceFolder}/cmd/models-mcp-server",
            "env": {
                "GITHUB_TOKEN": "${env:GITHUB_TOKEN}",
                "LOG_LEVEL": "debug",
                "DEBUG_MODE": "true"
            },
            "args": []
        },
        {
            "name": "Debug Tests",
            "type": "go",
            "request": "launch",
            "mode": "test",
            "program": "${workspaceFolder}",
            "env": {},
            "args": ["-test.v"]
        }
    ]
}
EOF
    
    # VS Code extensions recommendations
    cat > .vscode/extensions.json << 'EOF'
{
    "recommendations": [
        "golang.go",
        "ms-vscode.vscode-typescript-next",
        "bradlc.vscode-tailwindcss",
        "ms-vscode.vscode-json",
        "redhat.vscode-yaml",
        "ms-vscode-remote.remote-containers",
        "ms-azuretools.vscode-docker",
        "humao.rest-client",
        "github.copilot"
    ]
}
EOF
    
    print_status "VS Code configuration created"
}

# Create development scripts
create_dev_scripts() {
    print_info "Creating development scripts..."
    
    # Main development script
    cat > dev.sh << 'EOF'
#!/bin/bash
# Main development script

set -e

case "$1" in
    "start")
        echo "🚀 Starting development server with hot reload..."
        air
        ;;
    "build")
        echo "🏗️ Building application..."
        go build -o bin/models-mcp-server ./cmd/models-mcp-server
        echo "✅ Build complete: bin/models-mcp-server"
        ;;
    "test")
        echo "🧪 Running tests..."
        ./scripts/dev/run-tests.sh
        ;;
    "lint")
        echo "🔍 Running linter..."
        golangci-lint run
        ;;
    "fmt")
        echo "✨ Formatting code..."
        gofumpt -w .
        ;;
    "db")
        echo "🗄️ Setting up database..."
        ./scripts/dev/setup-db.sh
        ;;
    "clean")
        echo "🧹 Cleaning build artifacts..."
        rm -rf bin/ tmp/ coverage.out coverage.html
        ;;
    *)
        echo "Usage: $0 {start|build|test|lint|fmt|db|clean}"
        echo ""
        echo "Commands:"
        echo "  start  - Start development server with hot reload"
        echo "  build  - Build the application"
        echo "  test   - Run all tests"
        echo "  lint   - Run linter"
        echo "  fmt    - Format code"
        echo "  db     - Setup development database"
        echo "  clean  - Clean build artifacts"
        exit 1
        ;;
esac
EOF
    chmod +x dev.sh
    
    print_status "Development scripts created"
}

# Final setup and validation
validate_setup() {
    print_info "Validating development environment setup..."
    
    # Check if we can build the project
    if [ -d "cmd/models-mcp-server" ]; then
        print_info "Attempting to build the project..."
        if go build -o tmp/test-build ./cmd/models-mcp-server 2>/dev/null; then
            print_status "Project builds successfully"
            rm -f tmp/test-build
        else
            print_warning "Project build failed. You may need to implement missing dependencies."
        fi
    fi
    
    # Check available commands
    echo ""
    print_info "Available development commands:"
    echo "  ./dev.sh start   - Start development server with hot reload"
    echo "  ./dev.sh build   - Build the application"
    echo "  ./dev.sh test    - Run all tests"
    echo "  ./dev.sh lint    - Run linter"
    echo "  ./dev.sh fmt     - Format code"
    echo "  ./dev.sh db      - Setup development database"
    echo "  ./dev.sh clean   - Clean build artifacts"
    echo ""
    
    print_status "Development environment setup complete!"
}

# Main execution
main() {
    detect_os
    check_prerequisites
    setup_dependencies
    setup_dev_files
    setup_vscode
    create_dev_scripts
    validate_setup
    
    echo ""
    echo -e "${GREEN}🎉 Development environment setup completed successfully!${NC}"
    echo ""
    echo -e "${BLUE}Next steps:${NC}"
    echo "1. Set your GitHub token in .env.development"
    echo "2. Run './dev.sh db' to setup development database"
    echo "3. Run './dev.sh start' to start the development server"
    echo "4. Open the project in VS Code for the best development experience"
    echo ""
    echo -e "${YELLOW}Happy coding! 🚀${NC}"
}

# Run main function
main "$@"
