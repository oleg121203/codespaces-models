# 🐳 Docker Deployment Guide

## Overview

This guide covers deploying the Models MCP Server using Docker containers for production environments.

## 📋 Prerequisites

- Docker 20.10+ installed
- Docker Compose 2.0+ installed  
- At least 2GB RAM available
- GitHub Models API access configured

## 🚀 Quick Start

### 1. Clone and Build

```bash
# Clone the repository
git clone <repository-url>
cd models-mcp-server

# Build the Docker image
docker build -t models-mcp-server:latest .

# Or use the provided build script
./build.sh
```

### 2. Environment Configuration

Create a `.env` file:

```bash
# GitHub Models Configuration
GITHUB_TOKEN=your_github_token_here
GITHUB_MODELS_API_URL=https://models.inference.ai.azure.com

# Server Configuration  
SERVER_PORT=8080
MCP_PORT=8081
WEBSOCKET_PORT=8082

# Database Configuration (if using external DB)
DATABASE_URL=postgresql://user:password@localhost:5432/models_mcp

# Security Configuration
JWT_SECRET=your-super-secret-jwt-key-here
CORS_ORIGINS=http://localhost:3000,https://yourdomain.com

# Observability
PROMETHEUS_ENABLED=true
PROMETHEUS_PORT=9090
JAEGER_ENDPOINT=http://jaeger:14268/api/traces

# Production Settings
LOG_LEVEL=info
DEBUG_MODE=false
RATE_LIMIT_REQUESTS=1000
RATE_LIMIT_WINDOW=3600
```

### 3. Docker Compose Deployment

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Check status
docker-compose ps
```

## 📦 Docker Compose Configuration

Our `docker-compose.yml` provides a complete stack:

```yaml
version: '3.8'

services:
  models-mcp-server:
    build: .
    ports:
      - "8080:8080"   # REST API
      - "8081:8081"   # MCP Protocol
      - "8082:8082"   # WebSocket
    environment:
      - GITHUB_TOKEN=${GITHUB_TOKEN}
      - SERVER_PORT=8080
      - MCP_PORT=8081
      - WEBSOCKET_PORT=8082
    volumes:
      - ./data:/app/data
    depends_on:
      - redis
      - prometheus
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8080/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    restart: unless-stopped

  prometheus:
    image: prom/prometheus:latest
    ports:
      - "9090:9090"
    volumes:
      - ./monitoring/prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus_data:/prometheus
    command:
      - '--config.file=/etc/prometheus/prometheus.yml'
      - '--storage.tsdb.path=/prometheus'
      - '--web.console.libraries=/etc/prometheus/console_libraries'
      - '--web.console.templates=/etc/prometheus/consoles'
    restart: unless-stopped

  grafana:
    image: grafana/grafana:latest
    ports:
      - "3000:3000"
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin
    volumes:
      - grafana_data:/var/lib/grafana
      - ./monitoring/dashboards:/etc/grafana/provisioning/dashboards
    restart: unless-stopped

volumes:
  redis_data:
  prometheus_data:
  grafana_data:
```

## 🔧 Configuration Options

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `GITHUB_TOKEN` | GitHub API token for models access | - | ✅ |
| `SERVER_PORT` | REST API server port | 8080 | ❌ |
| `MCP_PORT` | MCP protocol port | 8081 | ❌ |
| `WEBSOCKET_PORT` | WebSocket server port | 8082 | ❌ |
| `LOG_LEVEL` | Logging level (debug/info/warn/error) | info | ❌ |
| `DEBUG_MODE` | Enable debug mode | false | ❌ |
| `CORS_ORIGINS` | Allowed CORS origins | * | ❌ |
| `RATE_LIMIT_REQUESTS` | Rate limit requests per window | 1000 | ❌ |
| `RATE_LIMIT_WINDOW` | Rate limit window in seconds | 3600 | ❌ |

### Volume Mounts

- `/app/data` - Persistent data storage
- `/app/logs` - Application logs
- `/app/config` - Configuration files

## 📊 Health Checks

The server provides comprehensive health checks:

```bash
# Basic health check
curl http://localhost:8080/health

# Detailed health check
curl http://localhost:8080/health/detailed

# Ready check (for k8s)
curl http://localhost:8080/ready

# Live check (for k8s)  
curl http://localhost:8080/live
```

## 🔍 Monitoring & Observability

### Prometheus Metrics

Access metrics at: `http://localhost:9090`

Key metrics:
- `models_mcp_requests_total` - Total requests
- `models_mcp_request_duration_seconds` - Request latency
- `models_mcp_websocket_connections` - Active WebSocket connections
- `models_mcp_github_api_calls_total` - GitHub API calls

### Grafana Dashboards

Access dashboards at: `http://localhost:3000`
- Username: `admin`
- Password: `admin`

Pre-configured dashboards:
- Models MCP Server Overview
- API Performance Metrics
- WebSocket Connection Monitor
- System Resource Usage

## 🔒 Security Considerations

### 1. Network Security
```bash
# Use Docker networks for isolation
docker network create models-network --driver bridge

# Run containers in custom network
docker-compose --network models-network up -d
```

### 2. Secrets Management
```bash
# Use Docker secrets for sensitive data
echo "your-github-token" | docker secret create github_token -
echo "your-jwt-secret" | docker secret create jwt_secret -
```

### 3. User Permissions
```bash
# Run as non-root user
RUN adduser --disabled-password --gecos '' appuser
USER appuser
```

## 🚀 Production Deployment

### 1. Build Production Image

```bash
# Build optimized production image
docker build -f Dockerfile.prod -t models-mcp-server:prod .

# Tag for registry
docker tag models-mcp-server:prod your-registry.com/models-mcp-server:v1.0.0
```

### 2. Resource Limits

```yaml
services:
  models-mcp-server:
    deploy:
      resources:
        limits:
          cpus: '2.0'
          memory: 2G
        reservations:
          cpus: '1.0'
          memory: 1G
      restart_policy:
        condition: on-failure
        delay: 5s
        max_attempts: 3
```

### 3. Production Checklist

- [ ] Environment variables configured
- [ ] Secrets properly managed
- [ ] Health checks configured
- [ ] Resource limits set
- [ ] Monitoring enabled
- [ ] Backup strategy implemented
- [ ] SSL/TLS certificates configured
- [ ] Network security reviewed
- [ ] Log aggregation setup
- [ ] Alerting rules configured

## 🛠️ Troubleshooting

### Common Issues

1. **Container won't start**
   ```bash
   # Check logs
   docker-compose logs models-mcp-server
   
   # Check environment
   docker-compose config
   ```

2. **Port conflicts**
   ```bash
   # Check port usage
   netstat -tulpn | grep :8080
   
   # Use different ports
   SERVER_PORT=8090 docker-compose up -d
   ```

3. **Memory issues**
   ```bash
   # Monitor memory usage
   docker stats
   
   # Increase memory limits
   # Edit docker-compose.yml resources section
   ```

### Debugging Commands

```bash
# Enter running container
docker-compose exec models-mcp-server /bin/sh

# View real-time logs
docker-compose logs -f --tail=100

# Restart specific service
docker-compose restart models-mcp-server

# Check service health
docker-compose ps
```

## 📚 Next Steps

- [Kubernetes Deployment](kubernetes.md)
- [Production Checklist](production.md)
- [Monitoring Setup](../monitoring/setup.md)
- [Security Configuration](../security/configuration.md)

---

**Need help?** Check our [troubleshooting guide](../troubleshooting/common-issues.md) or open an issue on GitHub.
