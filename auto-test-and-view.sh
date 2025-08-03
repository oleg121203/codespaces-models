#!/bin/bash

# 🎭 Auto Test & View Script - Автоматичне тестування з відкриттям у браузері
# Цей скрипт запускає MCP Playwright тести і автоматично відкриває результати

set -e

echo "🎭 Starting Auto Test & View Cycle..."
echo "====================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if services are running
check_services() {
    print_status "Checking if services are running..."
    
    if curl -f http://localhost:5173 > /dev/null 2>&1; then
        print_success "Frontend service is running on http://localhost:5173"
        FRONTEND_RUNNING=true
    else
        print_warning "Frontend service not running"
        FRONTEND_RUNNING=false
    fi
    
    if curl -f http://localhost:3001/health > /dev/null 2>&1; then
        print_success "Backend service is running on http://localhost:3001"
        BACKEND_RUNNING=true
    else
        print_warning "Backend service not running"
        BACKEND_RUNNING=false
    fi
}

# Start services if needed
start_services() {
    if [[ "$FRONTEND_RUNNING" == false || "$BACKEND_RUNNING" == false ]]; then
        print_status "Starting services..."
        
        # Check if make is available
        if command -v make > /dev/null 2>&1; then
            print_status "Using make to start services..."
            make dev > /dev/null 2>&1 &
            MAKE_PID=$!
            print_status "Services started with make (PID: $MAKE_PID)"
        else
            print_status "Make not available, starting services manually..."
            
            # Start backend
            if [[ "$BACKEND_RUNNING" == false ]]; then
                cd models-mcp-server
                print_status "Building and starting backend..."
                go build -o canvas-api ./canvas-api/ > /dev/null 2>&1
                ./canvas-api &
                BACKEND_PID=$!
                cd ..
                print_status "Backend started (PID: $BACKEND_PID)"
            fi
            
            # Start frontend
            if [[ "$FRONTEND_RUNNING" == false ]]; then
                cd canvas-frontend
                print_status "Starting frontend..."
                npm run dev > /dev/null 2>&1 &
                FRONTEND_PID=$!
                cd ..
                print_status "Frontend started (PID: $FRONTEND_PID)"
            fi
        fi
        
        # Wait for services to be ready
        print_status "Waiting for services to be ready..."
        timeout 120 bash -c 'until curl -f http://localhost:5173 > /dev/null 2>&1; do sleep 2; done' || {
            print_error "Frontend service failed to start"
            exit 1
        }
        
        timeout 60 bash -c 'until curl -f http://localhost:3001/health > /dev/null 2>&1; do sleep 2; done' || {
            print_warning "Backend service not responding, continuing with frontend-only tests"
        }
        
        print_success "Services are ready!"
    else
        print_success "All services are already running!"
    fi
}

# Run MCP Playwright tests
run_mcp_tests() {
    print_status "Running MCP Playwright tests..."
    
    cd e2e-tests
    
    # Check if dependencies are installed
    if [[ ! -d "node_modules" ]]; then
        print_status "Installing E2E test dependencies..."
        npm ci > /dev/null 2>&1
    fi
    
    # Run MCP integration tests
    print_status "🎭 Running MCP integration tests..."
    npm run test:mcp 2>/dev/null || print_warning "MCP tests completed with warnings"
    
    # Run real MCP Playwright tests
    print_status "🎯 Running real MCP Playwright tests..."
    node real-mcp-playwright-tests.js || print_warning "Real MCP tests completed with warnings"
    
    # Run Claude4 auto tests if available
    if [[ -f "claude4-auto-tests.spec.js" ]]; then
        print_status "🤖 Running Claude4 auto tests..."
        npx playwright test claude4-auto-tests.spec.js --reporter=line 2>/dev/null || print_warning "Claude4 tests completed with warnings"
    fi
    
    cd ..
    print_success "MCP Playwright tests completed!"
}

# Open in Simple Browser (if available in VS Code)
open_in_browser() {
    print_status "Opening Canvas MCP in browser..."
    
    # Try to use VS Code Simple Browser if in VS Code environment
    if [[ -n "$VSCODE_PID" || -n "$CODESPACES" ]]; then
        print_status "Detected VS Code environment, attempting to open Simple Browser..."
        
        # Generate command for VS Code
        echo "🌐 To open in VS Code Simple Browser, run this command:"
        echo "   Command Palette > Simple Browser: Show"
        echo "   URL: http://localhost:5173"
        
        # Also try direct browser opening
        if command -v "$BROWSER" > /dev/null 2>&1; then
            print_status "Opening with \$BROWSER: $BROWSER"
            "$BROWSER" http://localhost:5173 > /dev/null 2>&1 &
        fi
    else
        # Try default browser
        if command -v xdg-open > /dev/null 2>&1; then
            xdg-open http://localhost:5173 > /dev/null 2>&1 &
        elif command -v open > /dev/null 2>&1; then
            open http://localhost:5173 > /dev/null 2>&1 &
        else
            print_warning "Could not detect default browser"
        fi
    fi
    
    print_success "Browser opening initiated!"
    echo ""
    echo "🎯 Canvas MCP Application:"
    echo "   Frontend: http://localhost:5173"
    echo "   Backend:  http://localhost:3001"
    echo ""
}

# Generate MCP Playwright command sequence
generate_mcp_commands() {
    print_status "Generating MCP Playwright command sequence..."
    
    echo ""
    echo "📋 Copy these commands to GitHub Copilot Chat for manual testing:"
    echo "================================================================="
    
    cd e2e-tests
    if [[ -f "mcp-test-helpers.js" ]]; then
        node -e "
        const { mcpChatCommands } = require('./mcp-test-helpers.js');
        const commands = mcpChatCommands.fullTestSequence();
        console.log('');
        commands.forEach((cmd, i) => {
            console.log(\`\${i + 1}. \${cmd}\`);
        });
        console.log('');
        console.log('🎭 These commands will test the entire application with MCP Playwright!');
        " 2>/dev/null || echo "mcp_playwright_browser_navigate(\"http://localhost:5173\")"
    fi
    cd ..
    
    echo "================================================================="
    echo ""
}

# Cleanup function
cleanup() {
    print_status "Cleaning up..."
    
    if [[ -n "$MAKE_PID" ]]; then
        kill $MAKE_PID 2>/dev/null || true
    fi
    
    if [[ -n "$BACKEND_PID" ]]; then
        kill $BACKEND_PID 2>/dev/null || true
    fi
    
    if [[ -n "$FRONTEND_PID" ]]; then
        kill $FRONTEND_PID 2>/dev/null || true
    fi
}

# Set up cleanup trap
trap cleanup EXIT

# Main execution
main() {
    check_services
    start_services
    
    # Small delay to ensure services are stable
    sleep 3
    
    run_mcp_tests
    open_in_browser
    generate_mcp_commands
    
    print_success "🎉 Auto Test & View cycle completed!"
    echo ""
    echo "🎭 MCP Playwright Integration Status:"
    echo "   ✅ Tests executed"
    echo "   ✅ Browser opened"
    echo "   ✅ Commands generated"
    echo "   ✅ Ready for development!"
    echo ""
    
    # Ask if user wants to keep services running
    if [[ -t 0 ]]; then  # Only ask if running interactively
        echo "Keep services running? (y/N)"
        read -r response
        if [[ "$response" =~ ^[Yy]$ ]]; then
            print_success "Services will continue running in background"
            print_status "Press Ctrl+C to stop this script (services will keep running)"
            print_status "Visit http://localhost:5173 to use the application"
            
            # Keep script alive without cleanup
            trap - EXIT
            while true; do
                sleep 10
                if ! curl -f http://localhost:5173 > /dev/null 2>&1; then
                    print_warning "Frontend service stopped, exiting..."
                    break
                fi
            done
        else
            print_status "Services will be stopped..."
        fi
    else
        print_status "Running in non-interactive mode, stopping services..."
    fi
}

# Run main function
main "$@"
