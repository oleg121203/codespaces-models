#!/bin/bash

# 🚀 GitHub-based Production Deployment Script for Models MCP Server
# This script prepares deployment using GitHub Actions and Container Registry

set -euo pipefail

# Configuration
GITHUB_REPO="${GITHUB_REPOSITORY:-$(git remote get-url origin | sed 's/.*github.com[:/]\([^.]*\).*/\1/')}"
GITHUB_OWNER="${GITHUB_ACTOR:-$(echo $GITHUB_REPO | cut -d'/' -f1)}"
REPO_NAME="$(echo $GITHUB_REPO | cut -d'/' -f2)"
ENVIRONMENT="${ENVIRONMENT:-production}"
REGISTRY="ghcr.io"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

error() {
    echo -e "${RED}[ERROR] $1${NC}" >&2
}

warning() {
    echo -e "${YELLOW}[WARNING] $1${NC}"
}

info() {
    echo -e "${BLUE}[INFO] $1${NC}"
}

# Check prerequisites
check_prerequisites() {
    log "🔍 Checking prerequisites..."
    
    # Check if required tools are installed
    command -v git >/dev/null 2>&1 || { error "Git is required but not installed."; exit 1; }
    command -v docker >/dev/null 2>&1 || { error "Docker is required but not installed."; exit 1; }
    command -v gh >/dev/null 2>&1 || { error "GitHub CLI is required but not installed."; exit 1; }
    
    # Check if we're in a git repository
    if ! git rev-parse --git-dir >/dev/null 2>&1; then
        error "Not in a git repository"
        exit 1
    fi
    
    # Check GitHub authentication
    if ! gh auth status >/dev/null 2>&1; then
        error "GitHub CLI not authenticated. Run: gh auth login"
        exit 1
    fi
    
    # Check if repository exists on GitHub
    if ! gh repo view "$GITHUB_REPO" >/dev/null 2>&1; then
        error "Repository $GITHUB_REPO not found on GitHub"
        exit 1
    fi
    
    log "✅ Prerequisites check passed"
}

# Setup GitHub repository for deployment
setup_github_repo() {
    log "⚙️ Setting up GitHub repository for deployment..."
    
    # Enable GitHub Pages
    info "Enabling GitHub Pages..."
    gh api repos/$GITHUB_REPO --method PATCH --field "has_pages=true" >/dev/null 2>&1 || true
    
    # Enable GitHub Packages
    info "Enabling GitHub Container Registry..."
    gh api repos/$GITHUB_REPO --method PATCH --field "has_packages=true" >/dev/null 2>&1 || true
    
    # Create production environment
    info "Creating production environment..."
    gh api repos/$GITHUB_REPO/environments/production --method PUT --field "wait_timer=0" >/dev/null 2>&1 || true
    
    log "✅ GitHub repository configured for deployment"
}

# Build and test locally
build_and_test() {
    log "🏗️ Building and testing locally..."
    
    # Check if Dockerfile exists
    if [ ! -f "models-mcp-server/Dockerfile" ]; then
        error "Dockerfile not found in models-mcp-server/"
        exit 1
    fi
    
    # Build Docker image
    info "Building Docker image..."
    docker build -t models-mcp-server:local models-mcp-server/
    
    # Run basic tests
    info "Running basic tests..."
    docker run --rm models-mcp-server:local npm test || warning "Tests failed or not configured"
    
    log "✅ Local build and test completed"
}

# Create deployment configuration
create_deployment_config() {
    log "📝 Creating deployment configuration..."
    
    # Create docker-compose for local development
    cat > docker-compose.dev.yml << EOF
version: '3.8'

services:
  models-mcp-server:
    build: ./models-mcp-server
    ports:
      - "8080:8080"
    environment:
      - NODE_ENV=development
      - LOG_LEVEL=debug
      - REDIS_URL=redis://redis:6379
      - QDRANT_URL=http://qdrant:6333
    volumes:
      - ./models-mcp-server:/app
      - /app/node_modules
    depends_on:
      - redis
      - qdrant
    restart: unless-stopped
    
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes
    volumes:
      - redis_dev_data:/data
      
  qdrant:
    image: qdrant/qdrant:latest
    ports:
      - "6333:6333"
    volumes:
      - qdrant_dev_data:/qdrant/storage
    environment:
      - QDRANT__SERVICE__HTTP_PORT=6333

volumes:
  redis_dev_data:
  qdrant_dev_data:
EOF

    # Create production docker-compose template
    cat > docker-compose.prod.template.yml << EOF
version: '3.8'

services:
  models-mcp-server:
    image: ghcr.io/${GITHUB_REPO}/models-mcp-server:latest
    restart: unless-stopped
    ports:
      - "8080:8080"
    environment:
      - NODE_ENV=production
      - LOG_LEVEL=info
      - REDIS_URL=\${REDIS_URL:-redis://redis:6379}
      - QDRANT_URL=\${QDRANT_URL:-http://qdrant:6333}
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8080/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
      
  redis:
    image: redis:7-alpine
    restart: unless-stopped
    command: redis-server --appendonly yes --maxmemory 512mb --maxmemory-policy allkeys-lru
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 30s
      timeout: 10s
      retries: 3
      
  qdrant:
    image: qdrant/qdrant:latest
    restart: unless-stopped
    ports:
      - "6333:6333"
    volumes:
      - qdrant_data:/qdrant/storage
    environment:
      - QDRANT__SERVICE__HTTP_PORT=6333
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:6333/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      
  watchtower:
    image: containrrr/watchtower
    restart: unless-stopped
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
    environment:
      - WATCHTOWER_POLL_INTERVAL=300
      - WATCHTOWER_CLEANUP=true
      - WATCHTOWER_INCLUDE_STOPPED=true
      - WATCHTOWER_SCOPE=models-mcp
    labels:
      - com.centurylinklabs.watchtower.scope=models-mcp

volumes:
  redis_data:
  qdrant_data:

networks:
  default:
    name: models-mcp-network
EOF

    # Create deployment instructions
    cat > DEPLOYMENT.md << EOF
# 🚀 GitHub-based Deployment Guide

## Overview

This project uses GitHub Actions for CI/CD and GitHub Container Registry for storing Docker images.

## Deployment Process

### 1. Automatic Deployment (Recommended)

Every push to \`main\` branch triggers automatic deployment:

1. **Build**: Docker image is built and pushed to GitHub Container Registry
2. **Test**: Automated tests are run
3. **Deploy**: Documentation is deployed to GitHub Pages
4. **Notify**: Deployment status is reported

### 2. Manual Deployment

To trigger manual deployment:

\`\`\`bash
gh workflow run "🚀 Production Deployment" --ref main
\`\`\`

### 3. Server Deployment

To deploy on your server:

\`\`\`bash
# 1. Download the production compose file
curl -o docker-compose.yml https://raw.githubusercontent.com/${GITHUB_REPO}/main/docker-compose.prod.template.yml

# 2. Set environment variables (optional)
export REDIS_URL="redis://your-redis-server:6379"
export QDRANT_URL="http://your-qdrant-server:6333"

# 3. Start the services
docker-compose up -d

# 4. Check status
docker-compose ps
docker-compose logs -f models-mcp-server
\`\`\`

## URLs

- **GitHub Repository**: https://github.com/${GITHUB_REPO}
- **Container Registry**: https://github.com/${GITHUB_REPO}/pkgs/container/models-mcp-server
- **Documentation**: https://${GITHUB_OWNER}.github.io/${REPO_NAME}
- **API Endpoint**: http://localhost:8080 (when deployed locally)

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| \`NODE_ENV\` | Environment mode | \`production\` |
| \`LOG_LEVEL\` | Logging level | \`info\` |
| \`REDIS_URL\` | Redis connection URL | \`redis://redis:6379\` |
| \`QDRANT_URL\` | Qdrant connection URL | \`http://qdrant:6333\` |

## Health Checks

- **API Health**: \`GET /health\`
- **Metrics**: \`GET /metrics\`
- **Status**: \`GET /status\`

## Scaling

To scale the application:

\`\`\`bash
docker-compose up -d --scale models-mcp-server=3
\`\`\`

## Monitoring

- **Watchtower**: Automatically updates containers
- **Health Checks**: Built-in Docker health checks
- **Logs**: \`docker-compose logs -f\`

## Troubleshooting

### Common Issues

1. **Container not starting**: Check logs with \`docker-compose logs models-mcp-server\`
2. **Database connection issues**: Verify Redis/Qdrant are running
3. **Port conflicts**: Change ports in docker-compose.yml
4. **Image not found**: Ensure image is public or authenticate with GitHub

### Debugging

\`\`\`bash
# Check container status
docker-compose ps

# View logs
docker-compose logs -f models-mcp-server

# Execute commands in container
docker-compose exec models-mcp-server sh

# Restart services
docker-compose restart models-mcp-server
\`\`\`
EOF

    log "✅ Deployment configuration created"
}

# Trigger GitHub deployment
trigger_deployment() {
    log "🚀 Triggering GitHub deployment..."
    
    # Check if we have uncommitted changes
    if [ -n "$(git status --porcelain)" ]; then
        info "Found uncommitted changes, committing them..."
        git add .
        git commit -m "feat: update deployment configuration for GitHub"
    fi
    
    # Push to main branch
    info "Pushing to main branch..."
    git push origin main
    
    # Trigger workflow manually as well
    info "Triggering workflow manually..."
    gh workflow run "🚀 Production Deployment" --ref main || warning "Manual workflow trigger failed"
    
    log "✅ Deployment triggered successfully"
}

# Show deployment status
show_status() {
    log "📊 Deployment Status"
    
    # Show recent workflow runs
    info "Recent workflow runs:"
    gh run list --limit 5 || warning "Could not fetch workflow runs"
    
    # Show package info
    info "Container images:"
    gh api repos/$GITHUB_REPO/packages?package_type=container | jq -r '.[] | "- \(.name):\(.version_count) versions"' 2>/dev/null || warning "Could not fetch package info"
    
    # Show Pages URL
    info "Documentation URL: https://${GITHUB_OWNER}.github.io/${REPO_NAME}"
    
    log "✅ Status check completed"
}

# Main deployment function
main() {
    log "🚀 Starting GitHub-based Production Deployment of Models MCP Server"
    
    # Check if running in correct directory
    if [ ! -f "models-mcp-server/package.json" ] && [ ! -f "models-mcp-server/Dockerfile" ]; then
        error "Please run this script from the project root directory with models-mcp-server/ subdirectory"
        exit 1
    fi
    
    case "${1:-all}" in
        "check")
            check_prerequisites
            ;;
        "setup")
            check_prerequisites
            setup_github_repo
            ;;
        "build")
            check_prerequisites
            build_and_test
            ;;
        "config")
            create_deployment_config
            ;;
        "deploy")
            check_prerequisites
            trigger_deployment
            ;;
        "status")
            check_prerequisites
            show_status
            ;;
        "all"|*)
            check_prerequisites
            setup_github_repo
            build_and_test
            create_deployment_config
            trigger_deployment
            show_status
            ;;
    esac
    
    log "🎉 GitHub deployment process completed!"
    log ""
    log "📋 Deployment Summary:"
    log "   Repository: https://github.com/${GITHUB_REPO}"
    log "   Container Registry: https://github.com/${GITHUB_REPO}/pkgs/container/models-mcp-server"
    log "   Documentation: https://${GITHUB_OWNER}.github.io/${REPO_NAME}"
    log "   Environment: ${ENVIRONMENT}"
    log ""
    log "🔧 Next steps:"
    log "   1. Configure your production server with docker-compose.prod.template.yml"
    log "   2. Set up monitoring and logging"
    log "   3. Configure custom domain if needed"
    log "   4. Run health checks and load tests"
    log ""
    log "📚 For detailed instructions, see DEPLOYMENT.md"
}

# Show usage if help requested
if [[ "${1:-}" == "--help" ]] || [[ "${1:-}" == "-h" ]]; then
    echo "🚀 GitHub-based Production Deployment Script"
    echo ""
    echo "Usage: $0 [command]"
    echo ""
    echo "Commands:"
    echo "  check   - Check prerequisites only"
    echo "  setup   - Setup GitHub repository"
    echo "  build   - Build and test locally"
    echo "  config  - Create deployment configuration"
    echo "  deploy  - Trigger GitHub deployment"
    echo "  status  - Show deployment status"
    echo "  all     - Run all steps (default)"
    echo "  --help  - Show this help"
    echo ""
    echo "Examples:"
    echo "  $0              # Run full deployment"
    echo "  $0 check        # Just check prerequisites"
    echo "  $0 build        # Build and test locally"
    echo "  $0 deploy       # Trigger deployment"
    exit 0
fi

# Run main function
main "$@"
