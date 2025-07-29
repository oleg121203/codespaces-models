#!/bin/bash
# Health check script

set -e

echo "🏥 Running health checks..."

# Default endpoints
API_BASE_URL=${API_BASE_URL:-"http://localhost:8080"}
MCP_PORT=${MCP_PORT:-"3000"}

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to check HTTP endpoint
check_http_endpoint() {
    local url=$1
    local name=$2
    
    echo -n "Checking $name... "
    
    if curl -s -f "$url" > /dev/null; then
        echo -e "${GREEN}✅ OK${NC}"
        return 0
    else
        echo -e "${RED}❌ FAILED${NC}"
        return 1
    fi
}

# Function to check TCP port
check_tcp_port() {
    local host=$1
    local port=$2
    local name=$3
    
    echo -n "Checking $name on $host:$port... "
    
    if nc -z "$host" "$port" 2>/dev/null; then
        echo -e "${GREEN}✅ OK${NC}"
        return 0
    else
        echo -e "${RED}❌ FAILED${NC}"
        return 1
    fi
}

# Check API endpoints
echo "🌐 Checking API endpoints..."
check_http_endpoint "$API_BASE_URL/health" "API Health"
check_http_endpoint "$API_BASE_URL/api/v1/models" "Models API"
check_http_endpoint "$API_BASE_URL/api/v1/ratings" "Ratings API"
check_http_endpoint "$API_BASE_URL/api/v1/canvas" "Canvas API"

# Check MCP server
echo ""
echo "🔌 Checking MCP server..."
check_tcp_port "localhost" "$MCP_PORT" "MCP Server"

# Check database connections
echo ""
echo "🗄️ Checking database connections..."
if [ ! -z "$POSTGRES_HOST" ]; then
    check_tcp_port "$POSTGRES_HOST" "${POSTGRES_PORT:-5432}" "PostgreSQL"
fi

if [ ! -z "$REDIS_HOST" ]; then
    check_tcp_port "$REDIS_HOST" "${REDIS_PORT:-6379}" "Redis"
fi

if [ ! -z "$QDRANT_HOST" ]; then
    check_tcp_port "$QDRANT_HOST" "${QDRANT_PORT:-6333}" "Qdrant"
fi

echo ""
echo "✅ Health check complete!"
