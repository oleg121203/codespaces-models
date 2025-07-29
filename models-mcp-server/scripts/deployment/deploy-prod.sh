#!/bin/bash
# Deploy to production environment

set -e

echo "🚀 Deploying to production environment..."

# Ensure we're on main branch
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)
if [ "$CURRENT_BRANCH" != "main" ]; then
    echo "❌ Production deployments must be from main branch!"
    echo "Current branch: $CURRENT_BRANCH"
    exit 1
fi

# Ensure working directory is clean
if [ -n "$(git status --porcelain)" ]; then
    echo "❌ Working directory is not clean!"
    echo "Please commit or stash changes before deploying to production."
    exit 1
fi

# Load production environment variables
if [ ! -f .env.production ]; then
    echo "❌ .env.production file not found!"
    exit 1
fi

source .env.production

# Confirm production deployment
echo "⚠️  You are about to deploy to PRODUCTION!"
echo "Branch: $CURRENT_BRANCH"
echo "Commit: $(git rev-parse --short HEAD)"
read -p "Are you sure you want to continue? (yes/no): " -r
if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
    echo "Deployment cancelled."
    exit 1
fi

# Build and tag Docker images
echo "🔨 Building production Docker images..."
docker build -f deployments/docker/Dockerfile.api -t models-api-server:$(git rev-parse --short HEAD) .
docker build -f deployments/docker/Dockerfile.worker -t models-worker:$(git rev-parse --short HEAD) .

# Push images to registry
echo "📤 Pushing images to production registry..."
docker tag models-api-server:$(git rev-parse --short HEAD) $DOCKER_REGISTRY/models-api-server:$(git rev-parse --short HEAD)
docker tag models-worker:$(git rev-parse --short HEAD) $DOCKER_REGISTRY/models-worker:$(git rev-parse --short HEAD)
docker tag models-api-server:$(git rev-parse --short HEAD) $DOCKER_REGISTRY/models-api-server:latest
docker tag models-worker:$(git rev-parse --short HEAD) $DOCKER_REGISTRY/models-worker:latest

docker push $DOCKER_REGISTRY/models-api-server:$(git rev-parse --short HEAD)
docker push $DOCKER_REGISTRY/models-worker:$(git rev-parse --short HEAD)
docker push $DOCKER_REGISTRY/models-api-server:latest
docker push $DOCKER_REGISTRY/models-worker:latest

# Deploy using Helm
echo "⛵ Deploying with Helm..."
helm upgrade --install models-mcp-server deployments/helm/ \
    --namespace production \
    --values deployments/helm/values-prod.yaml \
    --set image.tag=$(git rev-parse --short HEAD) \
    --wait

echo "✅ Production deployment complete!"
echo "🏷️  Deployed version: $(git rev-parse --short HEAD)"
