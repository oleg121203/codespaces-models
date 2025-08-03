# 🔧 GitHub Workflows Structure

This document describes the GitHub Actions workflows structure for the **codespaces-models** project.

## 📁 Workflow Organization

All workflows are centralized in the **root** `.github/workflows/` directory to avoid duplication and ensure consistency across all subprojects.

### 🗂️ Current Workflows

| Workflow                                                     | Purpose                         | Trigger            | Status    |
| ------------------------------------------------------------ | ------------------------------- | ------------------ | --------- |
| [`ci.yml`](./workflows/ci.yml)                               | 🔧 Continuous Integration + E2E | Push, PR           | ✅ Active |
| [`e2e-playwright.yml`](./workflows/e2e-playwright.yml)       | 🎭 E2E Testing with Playwright  | Push, PR, Manual   | ✅ Active |
| [`cd.yml`](./workflows/cd.yml)                               | 🚀 Continuous Deployment        | Main push, Tags    | ✅ Active |
| [`security.yml`](./workflows/security.yml)                   | 🔒 Security Scanning            | Schedule, Push, PR | ✅ Active |
| [`dependency-update.yml`](./workflows/dependency-update.yml) | 📦 Dependency Updates           | Schedule, Manual   | ✅ Active |
| [`deploy-production.yml`](./workflows/deploy-production.yml) | 🚀 Manual Production Deploy     | Manual trigger     | ✅ Active |

## 🎯 Workflow Responsibilities

### 🔧 Continuous Integration (`ci.yml`)

- **Scope**: All subprojects + Frontend E2E testing
- **Tested Components**:
  - 🐹 **models-mcp-server** (Go server)
  - � **github-mcp-server** (Go server)
  - �📦 **VS Code Extension** (TypeScript)
  - 🎯 **Canvas Frontend** (React + Vite)
  - 🎭 **E2E Tests** (MCP Playwright integration)
- **Security**: Code scanning, linting, vulnerability checks
- **Quality**: Unit tests, integration tests, E2E tests, code coverage
- **Browser Testing**: Automated UI testing with MCP Playwright

### 🎭 E2E Testing with Playwright (`e2e-playwright.yml`)

- **Framework**: MCP Playwright integration for Alpine Linux compatibility
- **Test Suites**:
  - 🎭 **MCP Integration Tests**: GitHub Copilot Chat compatibility
  - 🤖 **Claude4 Auto Tests**: Automated agent testing
  - 📱 **Responsive Design**: Multi-viewport testing
  - 📸 **Visual Regression**: Screenshot comparisons
  - ⚡ **Performance**: Load time and responsiveness
- **Capabilities**:
  - Parallel test execution across different test types
  - Screenshot capture on failures
  - Performance metrics collection
  - Simple Browser integration for visual verification
- **Alpine Linux Optimized**: Full compatibility with dev container environment

### 🚀 Continuous Deployment (`cd.yml`)

- **Staging**: Auto-deploy from `main` branch
- **Production**: Deploy on version tags (`v*`)
- **Docker Images**: Multi-platform builds (amd64, arm64)
- **Artifacts**: Binary releases for multiple platforms

### 🔒 Security Scanning (`security.yml`)

- **Dependencies**: OWASP dependency check
- **Secrets**: TruffleHog secret detection
- **Containers**: Trivy vulnerability scanning
- **Code**: CodeQL analysis for Go and JavaScript
- **Licenses**: License compliance checking

### 📦 Dependency Updates (`dependency-update.yml`)

- **Go Modules**: Weekly updates with test validation
- **NPM Packages**: Security fixes and updates
- **Docker Images**: Base image update checks
- **Security**: Automated vulnerability remediation

### 🚀 Manual Production Deployment (`deploy-production.yml`)

- **Environment**: Production or Staging
- **Version Control**: Deploy specific tags/versions
- **Health Checks**: Post-deployment validation

## 🏗️ Project Structure Support

The workflows are designed to handle our multi-project structure:

```
/
├── 🐹 models-mcp-server/      # Primary Go project
├── 🐹 github-mcp-server/      # Secondary Go project
├── 📚 cookbooks/              # Documentation & examples
├── 🎯 samples/                # Sample code & demos
└── 📄 docs/                   # Project documentation
```

## 🔀 Workflow Dependencies

```mermaid
graph TD
    A[Push/PR] --> B[ci.yml]
    B --> C{Tests Pass?}
    C -->|Yes| D[cd.yml]
    C -->|No| E[❌ Fail]
    D --> F[Build Images]
    F --> G[Deploy Staging]

    H[Schedule] --> I[security.yml]
    H --> J[dependency-update.yml]

    K[Manual] --> L[deploy-production.yml]

    style B fill:#e1f5fe
    style I fill:#fff3e0
    style L fill:#f3e5f5
```

## 🛡️ Security & Quality Standards

### 🔒 Security Requirements

- ✅ All dependencies scanned for vulnerabilities
- ✅ Secrets detection on every commit
- ✅ Container images scanned before deployment
- ✅ CodeQL analysis for static security analysis

### 🧪 Quality Gates

- ✅ Unit tests must pass (>80% coverage target)
- ✅ Integration tests for all services
- ✅ Linting enforced (golangci-lint, ESLint)
- ✅ Code formatting validation

### 📦 Build Standards

- ✅ Multi-platform Docker builds (linux/amd64, linux/arm64)
- ✅ Reproducible builds with version tags
- ✅ Automated binary releases
- ✅ Health checks for all deployments

## 🔧 Workflow Customization

### Environment Variables

Common environment variables used across workflows:

```yaml
env:
  GO_VERSION: "1.23" # Go version for all builds
  NODE_VERSION: "20" # Node.js version for VS Code extension
  REGISTRY: ghcr.io # Container registry
```

### Secrets Required

Make sure these secrets are configured in your repository:

- `GITHUB_TOKEN` - Automatically provided by GitHub
- `SONAR_TOKEN` - For SonarCloud analysis (optional)

## 📋 Maintenance

### Regular Tasks

- 🔄 Review dependency update PRs weekly
- 🔍 Monitor security scan results
- 📊 Check build performance and optimization opportunities
- 🏷️ Create releases with proper semantic versioning

### Updating Workflows

1. Always test changes in a feature branch first
2. Use proper semantic versioning for action updates
3. Update this README when adding new workflows
4. Monitor workflow execution times and optimize if needed

## 🆘 Troubleshooting

### Common Issues

- **Build Failures**: Check Go module compatibility and dependency versions
- **Security Alerts**: Review and update vulnerable dependencies
- **Deployment Issues**: Verify environment configuration and secrets
- **Test Failures**: Ensure all services are properly mocked/configured

### Getting Help

1. Check workflow logs in GitHub Actions tab
2. Review this documentation
3. Check project-specific README files
4. Create an issue with workflow logs attached
