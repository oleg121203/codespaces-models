#!/bin/bash
# Deploy to development environment

set -e

echo "🚀 Deploying to development environment..."

# Load environment variables
if [ -f .env.dev ]; then
    source .env.dev
else
    echo "⚠️  .env.dev not found, using default .env"
    source .env
fi

# Build the application
echo "🔨 Building application..."
make build

# Deploy using Docker Compose
echo "🐳 Deploying with Docker Compose..."
docker-compose -f deployments/docker/docker-compose.dev.yml up -d

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 15

# Run health checks
echo "🏥 Running health checks..."
./scripts/monitoring/check-health.sh

echo "✅ Development deployment complete!"
echo "🌐 API Server: http://localhost:8080"
echo "🔌 MCP Server: stdio://localhost:3000"
