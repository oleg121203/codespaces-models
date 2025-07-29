# Makefile for Models MCP Server

# Variables
BINARY_NAME = models-mcp-server
BUILD_DIR = ./bin
GO_FILES = $(shell find . -name '*.go' -type f)
VERSION := $(shell git describe --tags --always --dirty 2>/dev/null || echo "dev")
COMMIT_HASH := $(shell git rev-parse --short HEAD 2>/dev/null || echo "unknown")
BUILD_TIME := $(shell date -u '+%Y-%m-%d %H:%M:%S UTC')

# Build flags
LDFLAGS = -X 'main.Version=$(VERSION)' -X 'main.BuildTime=$(BUILD_TIME)' -X 'main.CommitHash=$(COMMIT_HASH)'

# Default target
.PHONY: all
all: build

# Build the binary
.PHONY: build
build: $(BUILD_DIR)/$(BINARY_NAME)

$(BUILD_DIR)/$(BINARY_NAME): $(GO_FILES) go.mod go.sum
	@echo "🔧 Building $(BINARY_NAME)..."
	@mkdir -p $(BUILD_DIR)
	CGO_ENABLED=0 go build -ldflags "$(LDFLAGS)" -o $(BUILD_DIR)/$(BINARY_NAME) ./cmd/models-mcp-server
	@echo "✅ Build complete: $(BUILD_DIR)/$(BINARY_NAME)"

# Build for all platforms
.PHONY: build-all
build-all:
	@echo "🌍 Building for all platforms..."
	@./build.sh --cross-platform

# Run tests
.PHONY: test
test:
	@echo "🧪 Running tests..."
	go test ./... -v

# Run tests with coverage
.PHONY: test-coverage
test-coverage:
	@echo "🧪 Running tests with coverage..."
	go test ./... -v -coverprofile=coverage.out
	go tool cover -html=coverage.out -o coverage.html
	@echo "📊 Coverage report: coverage.html"

# Lint code
.PHONY: lint
lint:
	@echo "🔍 Linting code..."
	@if command -v golangci-lint > /dev/null; then \
		golangci-lint run; \
	else \
		echo "⚠️  golangci-lint not found. Install with: go install github.com/golangci/golangci-lint/cmd/golangci-lint@latest"; \
		go vet ./...; \
		go fmt ./...; \
	fi

# Format code
.PHONY: fmt
fmt:
	@echo "🎨 Formatting code..."
	go fmt ./...
	go mod tidy

# Clean build artifacts
.PHONY: clean
clean:
	@echo "🧹 Cleaning build artifacts..."
	rm -rf $(BUILD_DIR)
	rm -f coverage.out coverage.html

# Install dependencies
.PHONY: deps
deps:
	@echo "📦 Installing dependencies..."
	go mod download
	go mod verify

# Update dependencies
.PHONY: deps-update
deps-update:
	@echo "🔄 Updating dependencies..."
	go get -u ./...
	go mod tidy

# Run the server in stdio mode
.PHONY: run
run: build
	@echo "🚀 Starting MCP server..."
	$(BUILD_DIR)/$(BINARY_NAME) stdio

# Run with example configuration
.PHONY: run-example
run-example: build
	@echo "🚀 Starting MCP server with example config..."
	@if [ ! -f .env ]; then \
		echo "📝 Creating .env from example..."; \
		cp $(BUILD_DIR)/config.example.env .env; \
		echo "⚠️  Please edit .env with your API tokens"; \
	fi
	$(BUILD_DIR)/$(BINARY_NAME) stdio

# Install locally
.PHONY: install
install: build
	@echo "📥 Installing $(BINARY_NAME)..."
	@INSTALL_DIR=~/.local/bin $(BUILD_DIR)/install.sh

# Install system-wide (requires sudo)
.PHONY: install-system
install-system: build
	@echo "📥 Installing $(BINARY_NAME) system-wide..."
	sudo $(BUILD_DIR)/install.sh

# Development setup
.PHONY: dev-setup
dev-setup:
	@echo "🛠️  Setting up development environment..."
	@if ! command -v golangci-lint > /dev/null; then \
		echo "📦 Installing golangci-lint..."; \
		go install github.com/golangci/golangci-lint/cmd/golangci-lint@latest; \
	fi
	@if ! command -v air > /dev/null; then \
		echo "📦 Installing air (live reload)..."; \
		go install github.com/cosmtrek/air@latest; \
	fi
	@echo "✅ Development environment ready!"

# Live reload for development
.PHONY: dev
dev:
	@if command -v air > /dev/null; then \
		echo "🔥 Starting live reload server..."; \
		air; \
	else \
		echo "⚠️  air not found. Install with: make dev-setup"; \
		make run; \
	fi

# Generate documentation
.PHONY: docs
docs:
	@echo "📚 Generating documentation..."
	@if command -v godoc > /dev/null; then \
		echo "🌐 Starting documentation server on http://localhost:6060"; \
		godoc -http=:6060; \
	else \
		echo "⚠️  godoc not found. Install with: go install golang.org/x/tools/cmd/godoc@latest"; \
	fi

# Security audit
.PHONY: audit
audit:
	@echo "🔒 Running security audit..."
	@if command -v gosec > /dev/null; then \
		gosec ./...; \
	else \
		echo "⚠️  gosec not found. Install with: go install github.com/securecodewarrior/gosec/v2/cmd/gosec@latest"; \
	fi
	@echo "🔍 Checking for vulnerabilities..."
	go list -json -deps ./... | nancy sleuth

# Benchmark tests
.PHONY: bench
bench:
	@echo "⚡ Running benchmarks..."
	go test -bench=. -benchmem ./...

# Profile the application
.PHONY: profile
profile: build
	@echo "📊 Starting server with profiling..."
	$(BUILD_DIR)/$(BINARY_NAME) stdio --profile

# Check version
.PHONY: version
version:
	@echo "Version: $(VERSION)"
	@echo "Commit: $(COMMIT_HASH)"
	@echo "Build Time: $(BUILD_TIME)"

# Create release
.PHONY: release
release:
	@echo "🚢 Creating release..."
	@if [ -z "$(TAG)" ]; then \
		echo "❌ TAG is required. Usage: make release TAG=v1.0.0"; \
		exit 1; \
	fi
	@git tag -a $(TAG) -m "Release $(TAG)"
	@git push origin $(TAG)
	@./build.sh --cross-platform
	@echo "✅ Release $(TAG) created!"

# Docker build
.PHONY: docker
docker:
	@echo "🐳 Building Docker image..."
	docker build -t models-mcp-server:$(VERSION) .
	docker tag models-mcp-server:$(VERSION) models-mcp-server:latest

# Docker run
.PHONY: docker-run
docker-run: docker
	@echo "🐳 Running Docker container..."
	docker run -it --rm \
		-e MODELS_MCP_TOKENS_GITHUB \
		-e MODELS_MCP_TOKENS_OPENAI \
		models-mcp-server:latest

# Help
.PHONY: help
help:
	@echo "Models MCP Server - Available targets:"
	@echo ""
	@echo "🔧 Build:"
	@echo "  build         Build the binary"
	@echo "  build-all     Build for all platforms"
	@echo "  clean         Clean build artifacts"
	@echo ""
	@echo "🧪 Test & Quality:"
	@echo "  test          Run tests"
	@echo "  test-coverage Run tests with coverage"
	@echo "  lint          Lint code"
	@echo "  fmt           Format code"
	@echo "  audit         Security audit"
	@echo "  bench         Run benchmarks"
	@echo ""
	@echo "🚀 Run:"
	@echo "  run           Run the server"
	@echo "  run-example   Run with example config"
	@echo "  dev           Run with live reload"
	@echo ""
	@echo "📦 Dependencies:"
	@echo "  deps          Install dependencies"
	@echo "  deps-update   Update dependencies"
	@echo ""
	@echo "📥 Install:"
	@echo "  install       Install to ~/.local/bin"
	@echo "  install-system Install system-wide (sudo)"
	@echo ""
	@echo "🛠️  Development:"
	@echo "  dev-setup     Setup development environment"
	@echo "  docs          Generate documentation"
	@echo "  profile       Run with profiling"
	@echo ""
	@echo "🚢 Release:"
	@echo "  version       Show version info"
	@echo "  release       Create release (requires TAG=v1.0.0)"
	@echo ""
	@echo "🐳 Docker:"
	@echo "  docker        Build Docker image"
	@echo "  docker-run    Run Docker container"
