# GitHub Models - Models MCP Server

Welcome to the Models MCP Server project! This is an enterprise-grade AI model management platform with real-time collaborative features.

## 🚀 Project Status

### ✅ Completed Features
- Enterprise MCP Server implementation
- Real-time collaborative canvas editing
- WebSocket-based collaboration
- GitHub Models integration (20+ models)
- VS Code Copilot Chat integration
- Docker containerization
- Kubernetes deployment manifests
- GitHub Actions CI/CD pipelines
- Comprehensive documentation

### ⚠️ Setup Required

**GitHub Pages**: Documentation deployment is currently disabled. To enable:
1. Go to Repository Settings > Pages
2. Select "GitHub Actions" as source
3. See `GITHUB_PAGES_SETUP.md` for detailed instructions

**AWS Integration**: Cloud deployment features are ready but require AWS credentials configuration in repository secrets.

## 📁 Project Structure

- `models-mcp-server/` - Main server implementation
- `github-mcp-server/` - GitHub integration server
- `docs/` - Project documentation
- `.github/workflows/` - CI/CD pipelines

## 🛠️ Quick Start

```bash
# Start development environment
docker-compose up -d

# Run tests
cd models-mcp-server && go test ./...

# Build documentation
cd models-mcp-server/docs && npm run build
```b Models - Limited Public Beta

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

## Disclosures

Remember when interacting with a model you are experimenting with AI, so content mistakes are possible.  

The feature is subject to various limits (including requests per minute, requests per day, tokens per request, and concurrent requests) and is not designed for production use cases.

GitHub Models uses [Azure AI Content Safety](https://azure.microsoft.com/en-us/products/ai-services/ai-content-safety). These filters cannot be turned off as part of the GitHub Models experience. If you decide to employ models through a paid service, please configure your content filters to meet your requirements.

This service is under GitHub’s [Pre-release Terms](https://docs.github.com/en/site-policy/github-terms/github-pre-release-license-terms). Your use of the GitHub Models is subject to the following [Product Terms](https://www.microsoft.com/licensing/terms/productoffering/MicrosoftAzure/allprograms) and [Privacy Statement](https://www.microsoft.com/licensing/terms/product/PrivacyandSecurityTerms/MCA). Content within this Repository may be subject to additional license terms.
