# 🚀 GitHub-based Deployment Guide

## Overview

This project uses GitHub Actions for CI/CD and GitHub Container Registry for storing Docker images.

## Deployment Process

### 1. Automatic Deployment (Recommended)

Every push to `main` branch triggers automatic deployment:

1. **Build**: Docker image is built and pushed to GitHub Container Registry
2. **Test**: Automated tests are run
3. **Deploy**: Documentation is deployed to GitHub Pages
4. **Notify**: Deployment status is reported

### 2. Manual Deployment

To trigger manual deployment:

```bash
gh workflow run "🚀 Production Deployment" --ref main
```

### 3. Server Deployment

To deploy on your server:

```bash
# 1. Download the production compose file
curl -o docker-compose.yml https://raw.githubusercontent.com/oleg121203/codespaces-models/main/docker-compose.prod.template.yml

# 2. Set environment variables (optional)
export REDIS_URL="redis://your-redis-server:6379"
export QDRANT_URL="http://your-qdrant-server:6333"

# 3. Start the services
docker-compose up -d

# 4. Check status
docker-compose ps
docker-compose logs -f models-mcp-server
```

## URLs

- **GitHub Repository**: https://github.com/oleg121203/codespaces-models
- **Container Registry**: https://github.com/oleg121203/codespaces-models/pkgs/container/models-mcp-server
- **Documentation**: https://oleg121203.github.io/codespaces-models
- **API Endpoint**: http://localhost:8080 (when deployed locally)

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `production` |
| `LOG_LEVEL` | Logging level | `info` |
| `REDIS_URL` | Redis connection URL | `redis://redis:6379` |
| `QDRANT_URL` | Qdrant connection URL | `http://qdrant:6333` |

## Health Checks

- **API Health**: `GET /health`
- **Metrics**: `GET /metrics`
- **Status**: `GET /status`

## Scaling

To scale the application:

```bash
docker-compose up -d --scale models-mcp-server=3
```

## Monitoring

- **Watchtower**: Automatically updates containers
- **Health Checks**: Built-in Docker health checks
- **Logs**: `docker-compose logs -f`

## Troubleshooting

### Common Issues

1. **Container not starting**: Check logs with `docker-compose logs models-mcp-server`
2. **Database connection issues**: Verify Redis/Qdrant are running
3. **Port conflicts**: Change ports in docker-compose.yml
4. **Image not found**: Ensure image is public or authenticate with GitHub

### Debugging

```bash
# Check container status
docker-compose ps

# View logs
docker-compose logs -f models-mcp-server

# Execute commands in container
docker-compose exec models-mcp-server sh

# Restart services
docker-compose restart models-mcp-server
```
