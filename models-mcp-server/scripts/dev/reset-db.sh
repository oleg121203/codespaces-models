#!/bin/bash
# Reset development database script

set -e

echo "🗄️  Resetting development database..."

# Check if database configuration exists
if [ ! -f .env ]; then
    echo "❌ .env file not found. Please run setup.sh first."
    exit 1
fi

# Load environment variables
source .env

# Reset database (if using Docker)
if command -v docker &> /dev/null; then
    echo "🐳 Stopping and removing existing database containers..."
    docker-compose down -v
    
    echo "🚀 Starting fresh database containers..."
    docker-compose up -d postgres redis qdrant
    
    # Wait for services to be ready
    echo "⏳ Waiting for services to be ready..."
    sleep 10
fi

# Run database migrations
echo "📊 Running database migrations..."
go run cmd/models-api-server/main.go migrate

# Seed initial data
echo "🌱 Seeding initial data..."
go run scripts/migration/seed-models.sh

echo "✅ Development database reset complete!"
