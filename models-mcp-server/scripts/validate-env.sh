#!/bin/bash

# 🔍 Models MCP Server - Environment Validation Script
# This script validates the development environment and checks for common issues

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_NAME="models-mcp-server"
REQUIRED_PORTS=(8080 8081 8082 9090)
VALIDATION_SCORE=0
TOTAL_CHECKS=0

echo -e "${BLUE}🔍 Validating development environment for ${PROJECT_NAME}${NC}"
echo -e "${BLUE}========================================================${NC}"

# Function to print status messages
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
    ((VALIDATION_SCORE++))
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

increment_total() {
    ((TOTAL_CHECKS++))
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check if port is available
check_port() {
    local port=$1
    if ! netstat -tuln 2>/dev/null | grep -q ":$port "; then
        return 0  # Port is available
    else
        return 1  # Port is in use
    fi
}

# Check system requirements
check_system_requirements() {
    print_info "Checking system requirements..."
    
    # Check Go installation
    increment_total
    if command_exists go; then
        GO_VERSION=$(go version | cut -d' ' -f3 | sed 's/go//')
        print_status "Go is installed (version $GO_VERSION)"
        
        # Check GOPATH and GOROOT
        if [ -n "$GOPATH" ]; then
            print_status "GOPATH is set: $GOPATH"
        else
            print_warning "GOPATH is not set (using Go modules, this is OK)"
        fi
        
        # Check Go modules
        increment_total
        if [ -f "go.mod" ]; then
            print_status "Go modules are configured"
        else
            print_error "go.mod file not found"
        fi
    else
        print_error "Go is not installed"
    fi
    
    # Check Node.js (if needed)
    increment_total
    if command_exists node; then
        NODE_VERSION=$(node --version)
        print_status "Node.js is installed ($NODE_VERSION)"
    else
        print_warning "Node.js is not installed (may be needed for frontend development)"
    fi
    
    # Check Docker
    increment_total
    if command_exists docker; then
        DOCKER_VERSION=$(docker --version)
        print_status "Docker is installed ($DOCKER_VERSION)"
        
        # Check if Docker daemon is running
        increment_total
        if docker info >/dev/null 2>&1; then
            print_status "Docker daemon is running"
        else
            print_error "Docker daemon is not running"
        fi
    else
        print_warning "Docker is not installed"
    fi
    
    # Check Git
    increment_total
    if command_exists git; then
        GIT_VERSION=$(git --version)
        print_status "Git is installed ($GIT_VERSION)"
        
        # Check Git configuration
        increment_total
        if git config user.name >/dev/null 2>&1 && git config user.email >/dev/null 2>&1; then
            print_status "Git is configured with user name and email"
        else
            print_warning "Git user name or email not configured"
        fi
    else
        print_error "Git is not installed"
    fi
}

# Check development tools
check_development_tools() {
    print_info "Checking development tools..."
    
    # Check linter
    increment_total
    if command_exists golangci-lint; then
        print_status "golangci-lint is installed"
    else
        print_warning "golangci-lint is not installed"
        print_info "Install with: curl -sSfL https://raw.githubusercontent.com/golangci/golangci-lint/master/install.sh | sh -s -- -b \$(go env GOPATH)/bin"
    fi
    
    # Check air for hot reloading
    increment_total
    if command_exists air; then
        print_status "air (hot reload) is installed"
    else
        print_warning "air is not installed"
        print_info "Install with: go install github.com/cosmtrek/air@latest"
    fi
    
    # Check gofumpt for formatting
    increment_total
    if command_exists gofumpt; then
        print_status "gofumpt (formatter) is installed"
    else
        print_warning "gofumpt is not installed"
        print_info "Install with: go install mvdan.cc/gofumpt@latest"
    fi
    
    # Check govulncheck for security
    increment_total
    if command_exists govulncheck; then
        print_status "govulncheck (security scanner) is installed"
    else
        print_warning "govulncheck is not installed"
        print_info "Install with: go install golang.org/x/vuln/cmd/govulncheck@latest"
    fi
}

# Check project structure
check_project_structure() {
    print_info "Checking project structure..."
    
    # Check main directories
    directories=("cmd" "internal" "pkg" "api" "docs" "tests" "scripts")
    for dir in "${directories[@]}"; do
        increment_total
        if [ -d "$dir" ]; then
            print_status "Directory '$dir' exists"
        else
            print_warning "Directory '$dir' not found"
        fi
    done
    
    # Check main files
    files=("go.mod" "go.sum" "README.md" "Dockerfile" "docker-compose.yml")
    for file in "${files[@]}"; do
        increment_total
        if [ -f "$file" ]; then
            print_status "File '$file' exists"
        else
            print_warning "File '$file' not found"
        fi
    done
    
    # Check main application
    increment_total
    if [ -f "cmd/models-mcp-server/main.go" ]; then
        print_status "Main application file exists"
    else
        print_error "Main application file not found"
    fi
}

# Check environment configuration
check_environment_config() {
    print_info "Checking environment configuration..."
    
    # Check environment files
    env_files=(".env.development" ".env.production" ".env.example")
    for file in "${env_files[@]}"; do
        increment_total
        if [ -f "$file" ]; then
            print_status "Environment file '$file' exists"
        else
            print_warning "Environment file '$file' not found"
        fi
    done
    
    # Check GitHub token
    increment_total
    if [ -n "$GITHUB_TOKEN" ]; then
        print_status "GITHUB_TOKEN environment variable is set"
    else
        print_warning "GITHUB_TOKEN environment variable not set"
        print_info "Set it in your .env.development file or export it"
    fi
    
    # Check required ports
    print_info "Checking port availability..."
    for port in "${REQUIRED_PORTS[@]}"; do
        increment_total
        if check_port "$port"; then
            print_status "Port $port is available"
        else
            print_warning "Port $port is in use"
            print_info "Process using port $port: $(lsof -ti :$port 2>/dev/null || echo 'Unknown')"
        fi
    done
}

# Check dependencies
check_dependencies() {
    print_info "Checking Go dependencies..."
    
    # Check if we can download dependencies
    increment_total
    if go mod download 2>/dev/null; then
        print_status "Go dependencies can be downloaded"
    else
        print_error "Failed to download Go dependencies"
    fi
    
    # Check for vulnerability
    increment_total
    if command_exists govulncheck; then
        if govulncheck ./... 2>/dev/null; then
            print_status "No known vulnerabilities found"
        else
            print_warning "Potential vulnerabilities detected"
        fi
    else
        print_info "Skipping vulnerability check (govulncheck not installed)"
    fi
    
    # Check if project builds
    increment_total
    if [ -d "cmd/models-mcp-server" ]; then
        if go build -o /tmp/validation-build ./cmd/models-mcp-server 2>/dev/null; then
            print_status "Project builds successfully"
            rm -f /tmp/validation-build
        else
            print_error "Project build failed"
            print_info "Run 'go build ./cmd/models-mcp-server' for details"
        fi
    fi
}

# Check VS Code configuration
check_vscode_config() {
    print_info "Checking VS Code configuration..."
    
    # Check VS Code files
    vscode_files=(".vscode/settings.json" ".vscode/tasks.json" ".vscode/launch.json" ".vscode/extensions.json")
    for file in "${vscode_files[@]}"; do
        increment_total
        if [ -f "$file" ]; then
            print_status "VS Code file '$file' exists"
        else
            print_warning "VS Code file '$file' not found"
        fi
    done
    
    # Check if VS Code is installed
    increment_total
    if command_exists code; then
        print_status "VS Code is installed and available in PATH"
    else
        print_warning "VS Code command 'code' not found in PATH"
    fi
}

# Check testing setup
check_testing_setup() {
    print_info "Checking testing setup..."
    
    # Check test files
    increment_total
    if find . -name "*_test.go" -type f | grep -q .; then
        TEST_COUNT=$(find . -name "*_test.go" -type f | wc -l)
        print_status "Found $TEST_COUNT test files"
    else
        print_warning "No test files found"
    fi
    
    # Check if tests run
    increment_total
    if go test -v ./... >/dev/null 2>&1; then
        print_status "Tests run successfully"
    else
        print_warning "Some tests are failing"
        print_info "Run 'go test -v ./...' for details"
    fi
    
    # Check test coverage
    increment_total
    if go test -coverprofile=/tmp/coverage.out ./... >/dev/null 2>&1; then
        COVERAGE=$(go tool cover -func=/tmp/coverage.out | tail -1 | awk '{print $3}')
        print_status "Test coverage: $COVERAGE"
        rm -f /tmp/coverage.out
    else
        print_warning "Could not generate test coverage report"
    fi
}

# Run performance check
check_performance() {
    print_info "Running basic performance checks..."
    
    # Check available memory
    increment_total
    if command_exists free; then
        AVAILABLE_MEM=$(free -m | awk 'NR==2{printf "%.0f", $7}')
        if [ "$AVAILABLE_MEM" -gt 1000 ]; then
            print_status "Sufficient memory available (${AVAILABLE_MEM}MB)"
        else
            print_warning "Low memory available (${AVAILABLE_MEM}MB)"
        fi
    else
        print_info "Memory check not available on this system"
    fi
    
    # Check disk space
    increment_total
    AVAILABLE_DISK=$(df . | tail -1 | awk '{print $4}')
    if [ "$AVAILABLE_DISK" -gt 1000000 ]; then  # 1GB in KB
        print_status "Sufficient disk space available"
    else
        print_warning "Low disk space available"
    fi
    
    # Basic CPU check
    increment_total
    if command_exists nproc; then
        CPU_CORES=$(nproc)
        if [ "$CPU_CORES" -ge 2 ]; then
            print_status "Sufficient CPU cores ($CPU_CORES)"
        else
            print_warning "Limited CPU cores ($CPU_CORES)"
        fi
    else
        print_info "CPU check not available on this system"
    fi
}

# Generate validation report
generate_report() {
    echo ""
    echo -e "${BLUE}📊 Validation Report${NC}"
    echo -e "${BLUE}===================${NC}"
    
    PERCENTAGE=$((VALIDATION_SCORE * 100 / TOTAL_CHECKS))
    
    echo "Total Checks: $TOTAL_CHECKS"
    echo "Passed: $VALIDATION_SCORE"
    echo "Score: $PERCENTAGE%"
    echo ""
    
    if [ "$PERCENTAGE" -ge 90 ]; then
        echo -e "${GREEN}🎉 Excellent! Your development environment is well configured.${NC}"
        echo -e "${GREEN}You're ready for productive development!${NC}"
    elif [ "$PERCENTAGE" -ge 75 ]; then
        echo -e "${YELLOW}👍 Good! Your development environment is mostly ready.${NC}"
        echo -e "${YELLOW}Consider addressing the warnings above for optimal experience.${NC}"
    elif [ "$PERCENTAGE" -ge 50 ]; then
        echo -e "${YELLOW}⚠️  Your development environment needs some attention.${NC}"
        echo -e "${YELLOW}Please address the issues above before starting development.${NC}"
    else
        echo -e "${RED}🚨 Your development environment has significant issues.${NC}"
        echo -e "${RED}Please run the setup script: ./scripts/setup-dev.sh${NC}"
    fi
    
    echo ""
    echo -e "${BLUE}💡 Quick fixes:${NC}"
    echo "• Run './scripts/setup-dev.sh' to fix common issues"
    echo "• Set GITHUB_TOKEN in .env.development"
    echo "• Install missing development tools"
    echo "• Ensure Docker is running if you plan to use containers"
    echo ""
    
    if [ "$PERCENTAGE" -ge 75 ]; then
        echo -e "${BLUE}🚀 Ready to start development:${NC}"
        echo "• Run './dev.sh start' to start the development server"
        echo "• Run './dev.sh test' to run tests"
        echo "• Open the project in VS Code for the best experience"
    fi
}

# Main execution
main() {
    check_system_requirements
    check_development_tools
    check_project_structure
    check_environment_config
    check_dependencies
    check_vscode_config
    check_testing_setup
    check_performance
    generate_report
}

# Run main function
main "$@"
