#!/bin/bash
# Deploy to staging environment

set -e

echo "🚀 Deploying to staging environment..."

# Load staging environment variables
if [ ! -f .env.staging ]; then
    echo "❌ .env.staging file not found!"
    exit 1
fi

source .env.staging

# Build and tag Docker images
echo "🔨 Building Docker images..."
docker build -f deployments/docker/Dockerfile.api -t models-api-server:staging .
docker build -f deployments/docker/Dockerfile.worker -t models-worker:staging .

# Push images to registry (if configured)
if [ ! -z "$DOCKER_REGISTRY" ]; then
    echo "📤 Pushing images to registry..."
    docker tag models-api-server:staging $DOCKER_REGISTRY/models-api-server:staging
    docker tag models-worker:staging $DOCKER_REGISTRY/models-worker:staging
    docker push $DOCKER_REGISTRY/models-api-server:staging
    docker push $DOCKER_REGISTRY/models-worker:staging
fi

# Deploy using Kubernetes (if configured)
if command -v kubectl &> /dev/null && [ ! -z "$KUBE_CONTEXT" ]; then
    echo "☸️  Deploying to Kubernetes..."
    kubectl config use-context $KUBE_CONTEXT
    kubectl apply -f deployments/kubernetes/
else
    # Deploy using Docker Compose
    echo "🐳 Deploying with Docker Compose..."
    docker-compose -f deployments/docker/docker-compose.staging.yml up -d
fi

echo "✅ Staging deployment complete!"
