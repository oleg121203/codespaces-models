# 🤖 Codespaces Models - AI Model Management Platform

Welcome to the **Codespaces Models** project! This is a comprehensive AI model management platform that provides MCP (Model Context Protocol) servers for seamless integration with AI models and development tools.

## 🏗️ Project Architecture

This is a **mono-repository** containing multiple integrated services:

```
codespaces-models/
├── 🐹 models-mcp-server/      # Primary MCP server for model management
├── 🐹 github-mcp-server/      # GitHub integration MCP server  
├── 📚 cookbooks/              # Usage examples and tutorials
├── 🎯 samples/                # Sample implementations
├── 📄 docs/                   # Project documentation
└── 🔧 .github/                # Centralized CI/CD workflows
```

## 🚀 Quick Start

### 🐳 Development Environment

```bash
# Clone the repository
git clone https://github.com/oleg121203/codespaces-models.git
cd codespaces-models

# Start all services
docker-compose -f docker-compose.dev.yml up -d

# Verify services are running
docker-compose ps
```

### 🧪 Testing

```bash
# Test models-mcp-server
cd models-mcp-server
go test ./...

# Test github-mcp-server  
cd ../github-mcp-server
go test ./...

# Test VS Code extension
cd ../models-mcp-server/vscode-extension
npm test
```

## 🎯 Key Features

### 🐹 Models MCP Server
- **AI Model Management**: Support for 20+ GitHub Models
- **Real-time Collaboration**: WebSocket-based canvas editing
- **Vector Storage**: Qdrant integration for embeddings
- **Caching**: Multi-layer Redis caching
- **REST API**: Complete RESTful interface
- **WebSocket API**: Real-time updates

### 🐹 GitHub MCP Server
- **GitHub Integration**: Full GitHub API support
- **Repository Management**: Code analysis and interaction
- **Issue Tracking**: Automated issue management
- **Pull Request Automation**: AI-powered PR assistance

### 📦 VS Code Extension
- **Copilot Integration**: Enhanced AI assistance
- **Model Selection**: Smart model recommendation
- **Context Awareness**: Project-specific AI interactions

## 🔧 Technology Stack

| Component | Technology | Purpose |
|-----------|------------|---------|
| **Backend** | Go 1.23+ | High-performance servers |
| **Database** | Redis + Qdrant | Caching + Vector storage |
| **API** | REST + WebSocket | Synchronous + Real-time |
| **Frontend** | TypeScript | VS Code extension |
| **Orchestration** | Docker + K8s | Container deployment |
| **CI/CD** | GitHub Actions | Automated workflows |

## 📋 Documentation

| Document | Purpose |
|----------|---------|
| [🔧 Workflows Guide](./.github/README.md) | GitHub Actions workflows |
| [📋 Development Instructions](./.github/instructions/README.md) | Development guidelines |
| [🐹 Models MCP Server](./.github/instructions/MODELS_MCP_SERVER_DEVELOPMENT.md) | Server-specific instructions |
| [🚀 Deployment Guide](./.github/instructions/DEPLOYMENT_SETUP.md) | Production deployment |

## 🔄 Development Workflow

### 1. 📖 Setup Development Environment
```bash
# Install dependencies
cd models-mcp-server && go mod download
cd vscode-extension && npm install
```

### 2. 🧪 Run Tests
```bash
# All tests via GitHub Actions locally
act -j test-models-mcp-server
act -j test-github-mcp-server  
act -j test-vscode-extension
```

### 3. 🚀 Deploy
```bash
# Manual deployment trigger
gh workflow run deploy-production.yml \
  -f environment=staging \
  -f version=latest
```

## 🛡️ Security & Quality

- ✅ **Automated Security Scanning**: OWASP, Trivy, CodeQL
- ✅ **Dependency Management**: Automated updates with testing
- ✅ **Code Quality**: Linting, formatting, test coverage
- ✅ **Secret Detection**: TruffleHog integration

## 🌍 Production Deployment

### 🐳 Docker Images
```bash
# Pull latest images
docker pull ghcr.io/oleg121203/codespaces-models/models-mcp-server:latest
docker pull ghcr.io/oleg121203/codespaces-models/github-mcp-server:latest
```

### ☸️ Kubernetes
```bash
# Deploy to Kubernetes
kubectl apply -f models-mcp-server/deployments/kubernetes/
```

### 🚀 Manual Deployment
Use the GitHub Actions workflow for production deployment:
1. Go to **Actions** → **Manual Production Deployment**
2. Select environment (staging/production)
3. Specify version tag
4. Run workflow

## 🆘 Support & Contributing

### 🐛 Issues
- **Bug Reports**: Use GitHub Issues with bug template
- **Feature Requests**: Use GitHub Issues with feature template
- **Security Issues**: Contact maintainers directly

### 🤝 Contributing
1. **Fork** the repository
2. **Create** feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** changes (`git commit -m 'Add amazing feature'`)
4. **Push** to branch (`git push origin feature/amazing-feature`)
5. **Open** Pull Request

### 📞 Getting Help
1. 📖 Check the documentation in `.github/instructions/`
2. 🔍 Search existing GitHub Issues
3. � Create a new issue with details
4. 📧 Contact maintainers for urgent issues

## 📊 Project Status

| Component | Status | Coverage | Version |
|-----------|--------|----------|---------|
| Models MCP Server | ✅ Production Ready | 85%+ | v1.0+ |
| GitHub MCP Server | ✅ Production Ready | 80%+ | v1.0+ |
| VS Code Extension | ✅ Beta | 75%+ | v0.9+ |
| Documentation | 🔄 In Progress | - | - |

## 🎯 Roadmap

- 🔄 **Q1 2024**: Enhanced VS Code integration
- 🔄 **Q2 2024**: Additional AI model providers
- 🔄 **Q3 2024**: Advanced collaboration features
- 🔄 **Q4 2024**: Enterprise security features

---

**📝 Made with ❤️ by the Codespaces Models team**b Models - Limited Public Beta

Welcome to your shiny new Codespace for interacting with GitHub Models! We've got everything fired up and ready for you to explore AI Models hosted on Azure AI.

The git history is a nearly-blank canvas; there's a single initial commit with the contents you're seeing right now - where you go from here is up to you!

Everything you do here is contained within this one codespace. There is no repository on GitHub yet. When you’re ready, you can click "Publish Branch" and we’ll create your repository and push up your project. If you were just exploring and have no further need for this code, you can simply delete your codespace and it's gone forever.

For more information about the Models available on GitHub Models, check out the [Marketplace](https://github.com/marketplace/models).

When bringing your application to scale, you must provision resources and authenticate from Azure, not GitHub. Learn more about deploying models to meet your use case with Azure AI.

## Getting Started

There are a few basic examples that are ready for you to run. You can find them in the [samples directory](samples/README.md). If you want to jump straight to your favorite language, you can find the examples in the following directories:

- [JavaScript](samples/js/README.md)
- [Python](samples/python/README.md)
- [cURL](samples/curl/README.md)

If you are already familiar with the GitHub Models service, you can start by running our Cookbook examples. You can find them in the [cookbooks directory](cookbooks/README.md). Here are the direct links to the available languages (at this point only Python):

- [Python](cookbooks/python/README.md)

## Development Plan

A step-by-step plan for integrating the GitHub MCP server with Copilot Chat is
available in [DEVPLAN.md](DEVPLAN.md).

## Using Chat Copilot with the GitHub MCP Server

This repository includes a helper configuration for running the GitHub MCP
server locally and connecting it to Copilot Chat.

1. Copy `.env-sample` to `.env` and replace the token value with your GitHub
   Personal Access Token.
2. Start the MCP server with `./scripts/run_mcp_server.sh` (Docker must be
   installed).
3. Open Copilot Chat in VS Code and ensure agent mode is enabled. The provided
   `.vscode/mcp.json` lets Copilot connect to the local server and exposes the
   GitHub tools.

With the server running you can experiment with any of the models from the
`samples` folder directly from Copilot Chat.

## Disclosures

Remember when interacting with a model you are experimenting with AI, so content mistakes are possible.  

The feature is subject to various limits (including requests per minute, requests per day, tokens per request, and concurrent requests) and is not designed for production use cases.

GitHub Models uses [Azure AI Content Safety](https://azure.microsoft.com/en-us/products/ai-services/ai-content-safety). These filters cannot be turned off as part of the GitHub Models experience. If you decide to employ models through a paid service, please configure your content filters to meet your requirements.

This service is under GitHub’s [Pre-release Terms](https://docs.github.com/en/site-policy/github-terms/github-pre-release-license-terms). Your use of the GitHub Models is subject to the following [Product Terms](https://www.microsoft.com/licensing/terms/productoffering/MicrosoftAzure/allprograms) and [Privacy Statement](https://www.microsoft.com/licensing/terms/product/PrivacyandSecurityTerms/MCA). Content within this Repository may be subject to additional license terms.
