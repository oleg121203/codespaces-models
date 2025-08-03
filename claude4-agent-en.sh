#!/bin/bash

# Claude 4 Agent with MCP Playwright Auto-Testing
# Automatic agent for testing every code fix

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m' # No Color

# Configuration
CONFIG_FILE="/workspaces/codespaces-models/claude4-playwright-config.json"
TEST_DIR="/workspaces/codespaces-models/e2e-tests"
SCREENSHOTS_DIR="$TEST_DIR/screenshots"
REPORTS_DIR="$TEST_DIR/playwright-report"
AGENT_LOG="/tmp/claude4-agent.log"

echo -e "${BLUE}🤖 Starting Claude 4 Agent with MCP Playwright Auto-Testing${NC}"
echo "=================================================================="

# Logging functions
log() {
    local msg="[$(date '+%Y-%m-%d %H:%M:%S')] $1"
    echo -e "${BLUE}$msg${NC}"
    echo "$msg" >> "$AGENT_LOG"
}

error() {
    local msg="[ERROR] $1"
    echo -e "${RED}$msg${NC}" >&2
    echo "$msg" >> "$AGENT_LOG"
}

success() {
    local msg="[SUCCESS] $1"
    echo -e "${GREEN}$msg${NC}"
    echo "$msg" >> "$AGENT_LOG"
}

warning() {
    local msg="[WARNING] $1"
    echo -e "${YELLOW}$msg${NC}"
    echo "$msg" >> "$AGENT_LOG"
}

info() {
    local msg="[INFO] $1"
    echo -e "${PURPLE}$msg${NC}"
    echo "$msg" >> "$AGENT_LOG"
}

# Check dependencies
check_dependencies() {
    log "Checking dependencies..."
    
    local missing_deps=()
    
    if ! command -v npx &> /dev/null; then
        missing_deps+=("npx (Node.js)")
    fi
    
    if ! command -v node &> /dev/null; then
        missing_deps+=("node")
    fi
    
    if [ ! -f "$CONFIG_FILE" ]; then
        missing_deps+=("config file: $CONFIG_FILE")
    fi
    
    if [ ${#missing_deps[@]} -gt 0 ]; then
        error "Missing dependencies:"
        printf '%s\n' "${missing_deps[@]}"
        exit 1
    fi
    
    success "All dependencies found"
}

# Initialize Playwright
init_playwright() {
    log "Initializing Playwright..."
    
    cd "$TEST_DIR"
    
    if [ ! -d "node_modules" ]; then
        log "Installing dependencies..."
        npm install
    fi
    
    # Install browsers if needed
    if ! npx playwright list-files &> /dev/null; then
        log "Installing Playwright browsers..."
        npx playwright install chromium
    fi
    
    # Create required directories
    mkdir -p "$SCREENSHOTS_DIR"
    mkdir -p "$REPORTS_DIR"
    
    success "Playwright initialized"
}

# Start MCP servers
start_mcp_servers() {
    log "Starting MCP servers..."
    
    # Check if servers are already running
    if pgrep -f "server-playwright" > /dev/null; then
        warning "Playwright MCP server already running"
    else
        log "Starting Playwright MCP server..."
        npx @modelcontextprotocol/server-playwright &
        PLAYWRIGHT_PID=$!
        echo $PLAYWRIGHT_PID > /tmp/playwright_mcp.pid
    fi
    
    if pgrep -f "models-mcp-server" > /dev/null; then
        warning "Models MCP server already running"
    else
        log "Starting Models MCP server..."
        /workspaces/codespaces-models/models-mcp-server/models-mcp-server stdio --toolsets models,rating,testing &
        MODELS_PID=$!
        echo $MODELS_PID > /tmp/models_mcp.pid
    fi
    
    sleep 3
    success "MCP servers started"
}

# Run automatic tests
run_auto_tests() {
    local test_type=${1:-"all"}
    local retry_count=${2:-0}
    local max_retries=3
    
    log "Running automatic tests: $test_type (attempt $((retry_count + 1)))"
    
    cd "$TEST_DIR"
    
    local test_command=""
    case $test_type in
        "functional")
            test_command="npx playwright test --project=chromium --grep='functional'"
            ;;
        "visual")
            test_command="npx playwright test --project=chromium --grep='visual'"
            ;;
        "accessibility")
            test_command="npx playwright test --project=chromium --grep='a11y|accessibility'"
            ;;
        "performance")
            test_command="npx playwright test --project=chromium --grep='performance'"
            ;;
        "all")
            test_command="npx playwright test"
            ;;
        *)
            error "Unknown test type: $test_type"
            return 1
            ;;
    esac
    
    # Run tests with proper error handling
    if eval "$test_command"; then
        success "All tests passed successfully ✅"
        return 0
    else
        local exit_code=$?
        error "Some tests failed ❌ (exit code: $exit_code)"
        
        # Retry logic
        if [ $retry_count -lt $max_retries ]; then
            warning "Retrying tests... (attempt $((retry_count + 2))/$((max_retries + 1)))"
            sleep 5
            run_auto_tests "$test_type" $((retry_count + 1))
        else
            error "Max retries reached. Tests still failing."
            return 1
        fi
    fi
}

# Monitor file changes
monitor_changes() {
    log "Starting file change monitoring..."
    
    # Check if inotifywait is available
    if ! command -v inotifywait &> /dev/null; then
        warning "inotifywait not found. Installing inotify-tools..."
        if command -v apk &> /dev/null; then
            apk add --no-cache inotify-tools
        elif command -v apt-get &> /dev/null; then
            apt-get update && apt-get install -y inotify-tools
        else
            error "Cannot install inotify-tools. File monitoring disabled."
            return 1
        fi
    fi
    
    # Monitor specific file types and directories
    inotifywait -m -r -e modify,create,delete \
        --include '\.(js|jsx|ts|tsx|html|css|json|md)$' \
        --exclude '(node_modules|\.git|playwright-report|screenshots|test-results)' \
        /workspaces/codespaces-models/ 2>/dev/null | while read -r path action file; do
        
        # Skip certain files
        if [[ "$file" =~ \.(log|tmp|lock|pid)$ ]]; then
            continue
        fi
        
        info "File change detected: $path$file ($action)"
        
        # Small delay to ensure file write is complete
        sleep 2
        
        # Run tests after change
        log "Running auto-tests after file change..."
        if run_auto_tests "functional"; then
            success "Auto-tests after change passed ✅"
        else
            warning "Auto-tests after change failed ⚠️"
            generate_failure_report "$path$file"
        fi
    done
}

# Generate failure report
generate_failure_report() {
    local failed_file=${1:-"unknown"}
    local timestamp=$(date +%Y%m%d-%H%M%S)
    local report_file="$REPORTS_DIR/failure-report-$timestamp.html"
    
    log "Generating failure report: $report_file"
    
    cat > "$report_file" << EOF
<!DOCTYPE html>
<html>
<head>
    <title>Claude 4 Auto-Testing Failure Report</title>
    <meta charset="UTF-8">
    <style>
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            margin: 0; 
            background-color: #f5f5f5; 
        }
        .header { 
            background: linear-gradient(135deg, #f44336, #d32f2f); 
            color: white; 
            padding: 20px; 
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .content { 
            padding: 20px; 
            max-width: 1200px; 
            margin: 0 auto; 
            background: white;
            margin-top: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .status-failed { 
            background: #ffebee; 
            border-left: 4px solid #f44336; 
            padding: 15px; 
            margin: 20px 0; 
        }
        .recommendations { 
            background: #e3f2fd; 
            border-left: 4px solid #2196f3; 
            padding: 15px; 
            margin: 20px 0; 
        }
        .code { 
            background: #f5f5f5; 
            padding: 10px; 
            border-radius: 4px; 
            font-family: 'Courier New', monospace; 
        }
        .timestamp { 
            color: #666; 
            font-size: 0.9em; 
        }
        .button {
            background: #2196f3;
            color: white;
            padding: 10px 20px;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            text-decoration: none;
            display: inline-block;
            margin: 10px 5px;
        }
        .button:hover { background: #1976d2; }
    </style>
</head>
<body>
    <div class="header">
        <h1>🚨 Claude 4 Agent - Test Failure Report</h1>
        <p class="timestamp">Generated: $(date)</p>
    </div>
    <div class="content">
        <div class="status-failed">
            <h2>❌ Test Status: FAILED</h2>
            <p><strong>Failed after change to:</strong> <code>$failed_file</code></p>
            <p><strong>Timestamp:</strong> $(date)</p>
        </div>
        
        <h2>📋 Test Results</h2>
        <p>Tests failed after detecting file changes. Please review the following:</p>
        
        <div class="recommendations">
            <h3>🔧 Recommended Actions</h3>
            <ol>
                <li>Check console errors in browser developer tools</li>
                <li>Review screenshots of failed tests</li>
                <li>Run tests in debug mode: <code class="code">npx playwright test --debug</code></li>
                <li>Validate HTML structure and accessibility</li>
                <li>Check network requests for API failures</li>
            </ol>
        </div>
        
        <h3>🛠️ Quick Actions</h3>
        <a href="#" class="button" onclick="window.location.reload()">Refresh Report</a>
        <a href="../" class="button">View Test Results</a>
        
        <h3>📊 System Information</h3>
        <div class="code">
            Browser: Chromium<br>
            Node.js: $(node --version 2>/dev/null || echo "Unknown")<br>
            Playwright: $(npx playwright --version 2>/dev/null || echo "Unknown")<br>
            OS: $(uname -s) $(uname -r)<br>
        </div>
    </div>
</body>
</html>
EOF
    
    success "Failure report generated: $report_file"
    
    # Also create a simple text log
    echo "$(date): Test failure after change to $failed_file" >> "$REPORTS_DIR/failure-log.txt"
}

# Health check function
health_check() {
    log "Performing health check..."
    
    # Check MCP servers
    if [ -f /tmp/playwright_mcp.pid ] && kill -0 $(cat /tmp/playwright_mcp.pid) 2>/dev/null; then
        success "Playwright MCP server is running"
    else
        warning "Playwright MCP server is not running"
        return 1
    fi
    
    if [ -f /tmp/models_mcp.pid ] && kill -0 $(cat /tmp/models_mcp.pid) 2>/dev/null; then
        success "Models MCP server is running"
    else
        warning "Models MCP server is not running"
        return 1
    fi
    
    # Check Playwright installation
    if npx playwright list-files &> /dev/null; then
        success "Playwright browsers are installed"
    else
        warning "Playwright browsers are not installed"
        return 1
    fi
    
    success "Health check passed"
    return 0
}

# Cleanup function
cleanup() {
    log "Shutting down Claude 4 Agent..."
    
    # Stop MCP servers
    if [ -f /tmp/playwright_mcp.pid ]; then
        local pid=$(cat /tmp/playwright_mcp.pid)
        if kill -0 "$pid" 2>/dev/null; then
            log "Stopping Playwright MCP server (PID: $pid)"
            kill "$pid" 2>/dev/null || true
        fi
        rm -f /tmp/playwright_mcp.pid
    fi
    
    if [ -f /tmp/models_mcp.pid ]; then
        local pid=$(cat /tmp/models_mcp.pid)
        if kill -0 "$pid" 2>/dev/null; then
            log "Stopping Models MCP server (PID: $pid)"
            kill "$pid" 2>/dev/null || true
        fi
        rm -f /tmp/models_mcp.pid
    fi
    
    # Stop any background monitoring
    jobs -p | xargs -r kill 2>/dev/null || true
    
    success "Agent shutdown complete"
}

# Setup signal handlers for cleanup
trap cleanup EXIT INT TERM

# Main function
main() {
    log "Starting Claude 4 Agent with MCP Playwright Auto-Testing"
    log "Config file: $CONFIG_FILE"
    log "Test directory: $TEST_DIR"
    
    # Initialize everything
    check_dependencies
    init_playwright
    start_mcp_servers
    
    # Initial health check
    if ! health_check; then
        error "Initial health check failed. Exiting."
        exit 1
    fi
    
    # Run initial tests
    log "Running initial test suite..."
    if run_auto_tests "all"; then
        success "Initial tests passed successfully ✅"
    else
        warning "Some initial tests failed ⚠️"
        generate_failure_report "initial-run"
    fi
    
    # Start monitoring
    success "🚀 Claude 4 Agent is ready and monitoring!"
    log "File change monitoring is active..."
    log "Agent log: $AGENT_LOG"
    
    # Run monitoring in background and periodic health checks
    monitor_changes &
    MONITOR_PID=$!
    
    # Keep the agent running with periodic health checks
    while true; do
        sleep 30
        
        if ! health_check >/dev/null 2>&1; then
            warning "Health check failed. Attempting recovery..."
            
            # Try to restart MCP servers
            start_mcp_servers
            
            # If monitor process died, restart it
            if ! kill -0 $MONITOR_PID 2>/dev/null; then
                warning "Monitor process died. Restarting..."
                monitor_changes &
                MONITOR_PID=$!
            fi
        fi
    done
}

# Command handling
case "${1:-start}" in
    "start")
        main
        ;;
    "test")
        check_dependencies
        init_playwright
        run_auto_tests "${2:-all}"
        ;;
    "health")
        check_dependencies
        health_check
        ;;
    "report")
        generate_failure_report "${2:-manual-generation}"
        ;;
    "stop")
        cleanup
        ;;
    "install")
        log "Installing dependencies..."
        check_dependencies
        init_playwright
        success "Installation complete"
        ;;
    *)
        echo "Usage: $0 {start|test|health|report|stop|install}"
        echo ""
        echo "Commands:"
        echo "  start           - Start the agent with automatic testing"
        echo "  test [type]     - Run tests [functional|visual|accessibility|performance|all]"
        echo "  health          - Check system health"
        echo "  report [file]   - Generate failure report"
        echo "  stop            - Stop all processes"
        echo "  install         - Install and setup dependencies"
        echo ""
        echo "Examples:"
        echo "  $0 start              # Start the agent"
        echo "  $0 test functional    # Run only functional tests"
        echo "  $0 health             # Check if everything is running"
        exit 1
        ;;
esac
