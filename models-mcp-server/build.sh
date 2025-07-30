#!/bin/bash

# Build script for Models MCP Server
set -e

# Help function
show_help() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  --skip-tests        Skip running tests during build"
    echo "  --cross-platform    Build for multiple platforms"
    echo "  --help, -h          Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0                  # Standard build with tests"
    echo "  $0 --skip-tests     # Build without running tests"
    echo "  $0 --cross-platform # Build for multiple platforms"
    echo "  $0 --skip-tests --cross-platform # Build for multiple platforms without tests"
}

# Parse command line arguments
SKIP_TESTS=false
CROSS_PLATFORM=false

for arg in "$@"; do
    case $arg in
        --skip-tests)
            SKIP_TESTS=true
            shift
            ;;
        --cross-platform)
            CROSS_PLATFORM=true
            shift
            ;;
        --help|-h)
            show_help
            exit 0
            ;;
        *)
            print_error "Unknown option: $arg"
            show_help
            exit 1
            ;;
    esac
done

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

echo "🔧 Building Models MCP Server..."

# Check Go version
print_status "Checking Go version..."
if ! command -v go &> /dev/null; then
    print_error "Go is not installed. Please install Go 1.21 or later."
    exit 1
fi

GO_VERSION=$(go version | awk '{print $3}' | sed 's/go//')
REQUIRED_VERSION="1.21"

# Simple version comparison (works for semantic versioning)
if ! printf '%s\n' "$REQUIRED_VERSION" "$GO_VERSION" | sort -V | head -n1 | grep -q "^$REQUIRED_VERSION$"; then
    print_warning "Go version $GO_VERSION might be too old. Recommended: $REQUIRED_VERSION or later."
fi

print_status "Found Go version: $GO_VERSION"

# Set build variables
BUILD_DIR="./bin"
BINARY_NAME="models-mcp-server"
VERSION=$(git describe --tags --always --dirty 2>/dev/null || echo "dev")
BUILD_TIME=$(date -u '+%Y-%m-%d %H:%M:%S UTC')
COMMIT_HASH=$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")

print_status "Build version: $VERSION"
print_status "Commit hash: $COMMIT_HASH"

# Create build directory
mkdir -p "$BUILD_DIR"

# Set build flags
LDFLAGS="-X 'main.Version=$VERSION' -X 'main.BuildTime=$BUILD_TIME' -X 'main.CommitHash=$COMMIT_HASH'"

# Clean previous builds
print_status "Cleaning previous builds..."
rm -f "$BUILD_DIR/$BINARY_NAME"*

# Download dependencies
print_status "Downloading dependencies..."
go mod download

# Verify dependencies
print_status "Verifying dependencies..."
go mod verify

# Run tests (optional)
if [ "$SKIP_TESTS" = false ]; then
    print_status "Running tests..."
    if ! go test ./... -v; then
        print_error "Tests failed! Use --skip-tests to bypass."
        exit 1
    fi
else
    print_status "Skipping tests as requested..."
fi

# Build for current platform
print_status "Building for current platform..."
CGO_ENABLED=0 go build \
    -ldflags "$LDFLAGS" \
    -o "$BUILD_DIR/$BINARY_NAME" \
    ./cmd/models-mcp-server

# Verify the build
if [ -f "$BUILD_DIR/$BINARY_NAME" ]; then
    print_status "Build successful! Binary created: $BUILD_DIR/$BINARY_NAME"

    # Get binary size
    BINARY_SIZE=$(du -h "$BUILD_DIR/$BINARY_NAME" | cut -f1)
    print_status "Binary size: $BINARY_SIZE"

    # Test the binary
    print_status "Testing binary..."
    if "$BUILD_DIR/$BINARY_NAME" --version &> /dev/null; then
        print_status "Binary test passed!"
    else
        print_warning "Binary test failed, but build completed"
    fi
else
    print_error "Build failed! Binary not found."
    exit 1
fi

# Build for multiple platforms (optional)
if [ "$CROSS_PLATFORM" = true ]; then
    print_status "Building for multiple platforms..."

    # Define target platforms
    platforms=(
        "linux/amd64"
        "linux/arm64"
        "darwin/amd64"
        "darwin/arm64"
        "windows/amd64"
    )

    for platform in "${platforms[@]}"; do
        IFS='/' read -r os arch <<< "$platform"
        output_name="$BUILD_DIR/${BINARY_NAME}-${os}-${arch}"

        if [ "$os" = "windows" ]; then
            output_name="${output_name}.exe"
        fi

        print_status "Building for $os/$arch..."

        if ! GOOS=$os GOARCH=$arch CGO_ENABLED=0 go build \
            -ldflags "$LDFLAGS" \
            -o "$output_name" \
            ./cmd/models-mcp-server 2>/dev/null; then
            print_warning "✗ $os/$arch build failed"
            continue
        fi

        if [ -f "$output_name" ]; then
            size=$(du -h "$output_name" | cut -f1)
            print_status "✓ $os/$arch build complete ($size)"
        else
            print_warning "✗ $os/$arch build failed"
        fi
    done
fi

# Create installation script
print_status "Creating installation script..."
cat > "$BUILD_DIR/install.sh" << 'EOF'
#!/bin/bash

# Installation script for Models MCP Server
set -e

INSTALL_DIR="${INSTALL_DIR:-/usr/local/bin}"
BINARY_NAME="models-mcp-server"

echo "Installing Models MCP Server to $INSTALL_DIR..."

# Check if running as root for system-wide installation
if [ "$INSTALL_DIR" = "/usr/local/bin" ] && [ "$EUID" -ne 0 ]; then
    echo "Note: Installing to $INSTALL_DIR requires sudo privileges"
    echo "Run with sudo or set INSTALL_DIR to a user-writable directory"
    echo "Example: INSTALL_DIR=~/.local/bin ./install.sh"
    exit 1
fi

# Create install directory if it doesn't exist
mkdir -p "$INSTALL_DIR"

# Copy binary
cp "./$BINARY_NAME" "$INSTALL_DIR/$BINARY_NAME"
chmod +x "$INSTALL_DIR/$BINARY_NAME"

echo "Installation complete!"
echo ""
echo "Verify installation:"
echo "  $BINARY_NAME --version"
echo ""
echo "Get started:"
echo "  $BINARY_NAME --help"
EOF

chmod +x "$BUILD_DIR/install.sh"

# Create example configuration
print_status "Creating example configuration..."
cat > "$BUILD_DIR/config.example.env" << 'EOF'
# Models MCP Server Configuration
# Copy this file to .env and update with your values

# API Tokens (at least one required)
MODELS_MCP_TOKENS_GITHUB=your_github_token_here
MODELS_MCP_TOKENS_OPENAI=your_openai_api_key_here
MODELS_MCP_TOKENS_ANTHROPIC=your_anthropic_api_key_here
MODELS_MCP_TOKENS_MISTRAL=your_mistral_api_key_here

# Server Configuration
MODELS_MCP_DEFAULT_MODEL=gpt-4o-mini
MODELS_MCP_MODEL_AUTO_SELECTION=true
MODELS_MCP_ENABLE_RATING_SYSTEM=true
MODELS_MCP_RATING_STORE_PATH=./rating_store.json

# Toolsets to enable (comma-separated)
MODELS_MCP_TOOLSETS=models,multimodal,rating,validation

# Model Endpoints (optional - uses defaults if not specified)
MODELS_MCP_MODEL_ENDPOINTS_GITHUB=https://models.inference.ai.azure.com
MODELS_MCP_MODEL_ENDPOINTS_OPENAI=https://api.openai.com/v1
MODELS_MCP_MODEL_ENDPOINTS_ANTHROPIC=https://api.anthropic.com
MODELS_MCP_MODEL_ENDPOINTS_MISTRAL=https://api.mistral.ai/v1

# Advanced Configuration
MODELS_MCP_LOG_LEVEL=info
MODELS_MCP_CACHE_ENABLED=true
MODELS_MCP_CACHE_TTL=3600
MODELS_MCP_MAX_CONCURRENT_REQUESTS=10
EOF

# Create systemd service file (Linux)
if [ "$(uname)" = "Linux" ]; then
    print_status "Creating systemd service file..."
    cat > "$BUILD_DIR/models-mcp-server.service" << EOF
[Unit]
Description=Models MCP Server
After=network.target

[Service]
Type=simple
User=models-mcp
Group=models-mcp
ExecStart=/usr/local/bin/models-mcp-server stdio
Restart=always
RestartSec=5
WorkingDirectory=/var/lib/models-mcp
Environment=MODELS_MCP_TOKENS_GITHUB=your_github_token_here
Environment=MODELS_MCP_DEFAULT_MODEL=gpt-4o-mini
Environment=MODELS_MCP_TOOLSETS=models,multimodal,rating,validation

# Security settings
NoNewPrivileges=yes
ProtectHome=yes
ProtectSystem=strict
ReadWritePaths=/var/lib/models-mcp
PrivateTmp=yes
ProtectControlGroups=yes
ProtectKernelModules=yes
ProtectKernelTunables=yes
RestrictRealtime=yes
RestrictSUIDSGID=yes

[Install]
WantedBy=multi-user.target
EOF
fi

# Generate checksum
print_status "Generating checksums..."
cd "$BUILD_DIR"
if command -v sha256sum &> /dev/null; then
    sha256sum "$BINARY_NAME"* > checksums.txt
    print_status "SHA256 checksums saved to $BUILD_DIR/checksums.txt"
elif command -v shasum &> /dev/null; then
    shasum -a 256 "$BINARY_NAME"* > checksums.txt
    print_status "SHA256 checksums saved to $BUILD_DIR/checksums.txt"
fi
cd - > /dev/null

print_status "Build complete! 🎉"
echo ""
echo "📁 Build artifacts:"
echo "   • Binary: $BUILD_DIR/$BINARY_NAME"
echo "   • Installation script: $BUILD_DIR/install.sh"
echo "   • Example config: $BUILD_DIR/config.example.env"
if [ -f "$BUILD_DIR/models-mcp-server.service" ]; then
    echo "   • Systemd service: $BUILD_DIR/models-mcp-server.service"
fi
if [ -f "$BUILD_DIR/checksums.txt" ]; then
    echo "   • Checksums: $BUILD_DIR/checksums.txt"
fi
echo ""
echo "🚀 Quick start:"
echo "   1. Copy $BUILD_DIR/config.example.env to .env and configure"
echo "   2. Run: $BUILD_DIR/$BINARY_NAME stdio"
echo ""
echo "📖 Documentation:"
echo "   • README.md - Full documentation"
echo "   • examples/ - Usage examples"
