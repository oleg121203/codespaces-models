# 📋 Development Instructions

This directory contains development guidelines and instructions for the **codespaces-models** project.

## 📁 Available Instructions

| Document | Purpose | Scope |
|----------|---------|-------|
| [`MODELS_MCP_SERVER_DEVELOPMENT.md`](./MODELS_MCP_SERVER_DEVELOPMENT.md) | 🐹 Models MCP Server specific instructions | models-mcp-server/ |
| [`DEPLOYMENT_SETUP.md`](./DEPLOYMENT_SETUP.md) | 🚀 Deployment configuration guide | Production setup |

## 🎯 General Development Guidelines

### 🔧 Project Structure
This is a **mono-repository** containing multiple related projects:

```
codespaces-models/
├── 🐹 models-mcp-server/      # Primary MCP server (Go)
├── 🐹 github-mcp-server/      # GitHub integration MCP server (Go)
├── 📚 cookbooks/              # Usage examples and tutorials
├── 🎯 samples/                # Sample implementations
└── 📄 Documentation files
```

### 🛠️ Development Workflow

1. **📖 Read project-specific instructions** in the relevant subfolder
2. **🔍 Check existing code** and follow established patterns
3. **🧪 Write tests** for new functionality
4. **📝 Update documentation** when needed
5. **✅ Ensure CI passes** before submitting PRs

### 🧪 Testing Strategy

- **Unit Tests**: Test individual components in isolation
- **Integration Tests**: Test component interactions
- **End-to-End Tests**: Test complete user workflows
- **Performance Tests**: Validate system performance under load

### 📦 Dependency Management

- **Go Projects**: Use `go mod` for dependency management
- **Node.js Projects**: Use `npm` with lock files
- **Docker**: Pin base image versions
- **Security**: Regular dependency updates via automated PRs

### 🔒 Security Guidelines

- **Code Scanning**: Automated via GitHub Actions
- **Dependency Scanning**: OWASP dependency check
- **Secret Detection**: TruffleHog integration
- **Container Security**: Trivy scanning

### 📋 Code Style

#### Go Projects
```bash
# Format code
go fmt ./...

# Lint code  
golangci-lint run

# Test with race detection
go test -race ./...
```

#### TypeScript/JavaScript Projects
```bash
# Format and lint
npm run lint

# Build
npm run compile

# Test
npm test
```

### 🚀 Release Process

1. **🏷️ Create version tag**: Follow semantic versioning (v1.2.3)
2. **📋 Update CHANGELOG**: Document what changed
3. **🧪 Verify CI passes**: All tests and security checks
4. **🚀 Create GitHub release**: Automated via workflows
5. **📦 Deploy**: Use deployment workflows

### 🆘 Getting Help

1. **📖 Check relevant documentation** in this directory
2. **🔍 Search existing issues** in the repository
3. **💬 Create a new issue** with detailed description
4. **📧 Contact maintainers** if urgent

## 🎯 Project-Specific Guidelines

### Models MCP Server
- **Language**: Go 1.23+
- **Architecture**: Microservices with MCP protocol
- **Database**: Redis + Qdrant vector store
- **Testing**: Unit + integration tests required
- **Documentation**: Keep `DEVPLAN1.md` updated

### GitHub MCP Server  
- **Language**: Go 1.23+
- **Integration**: GitHub API client
- **Authentication**: GitHub tokens
- **Rate Limiting**: Respect GitHub API limits

### VS Code Extension
- **Language**: TypeScript
- **Framework**: VS Code Extension API
- **Build**: TypeScript compilation
- **Testing**: VS Code test framework

## 🔄 Continuous Integration

All projects use centralized GitHub Actions workflows:

- **🔧 CI**: Automated testing and building
- **🚀 CD**: Automated deployment
- **🔒 Security**: Regular security scanning
- **📦 Dependencies**: Automated dependency updates

See [../.github/README.md](../.github/README.md) for workflow details.

## 📊 Monitoring & Observability

- **📈 Metrics**: Prometheus integration
- **📋 Logging**: Structured logging with levels
- **🔍 Tracing**: OpenTelemetry support
- **🚨 Alerting**: Grafana dashboards

## 🌍 Environment Setup

### Development Environment
```bash
# Clone repository
git clone https://github.com/oleg121203/codespaces-models.git
cd codespaces-models

# Start development environment
docker-compose -f docker-compose.dev.yml up -d

# Setup Go environment
cd models-mcp-server
go mod download

# Setup Node.js environment  
cd vscode-extension
npm install
```

### Production Environment
See [`DEPLOYMENT_SETUP.md`](./DEPLOYMENT_SETUP.md) for production deployment instructions.

---

**📝 Note**: Keep this documentation updated when adding new projects or changing development processes.
