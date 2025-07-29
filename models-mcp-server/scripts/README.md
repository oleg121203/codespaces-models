# Scripts

This directory contains utility scripts for development, deployment, and maintenance of the Models MCP Server project.

## Structure

```
scripts/
├── dev/                    # Development scripts
│   ├── setup.sh           # Development environment setup
│   ├── reset-db.sh        # Reset development database
│   └── generate-mocks.sh  # Generate test mocks
├── deployment/             # Deployment scripts
│   ├── deploy-dev.sh      # Deploy to development
│   ├── deploy-staging.sh  # Deploy to staging
│   └── deploy-prod.sh     # Deploy to production
├── migration/              # Data migration scripts
│   ├── migrate-ratings.sh # Migrate rating data
│   └── seed-models.sh     # Seed model data
└── monitoring/             # Monitoring scripts
    ├── check-health.sh    # Health check script
    └── export-metrics.sh  # Export metrics
```

## Development Scripts (`dev/`)

### setup.sh
Sets up the development environment:
- Checks Go installation and version
- Installs dependencies
- Creates .env file from example
- Builds the project
- Installs development tools

```bash
./scripts/dev/setup.sh
```

### reset-db.sh
Resets the development database:
- Stops and removes existing containers
- Starts fresh database containers
- Runs migrations
- Seeds initial data

```bash
./scripts/dev/reset-db.sh
```

### generate-mocks.sh
Generates test mocks using mockery:
- Installs mockery if not present
- Generates mocks for all interfaces
- Places mocks in `tests/mocks/` directory

```bash
./scripts/dev/generate-mocks.sh
```

## Deployment Scripts (`deployment/`)

### deploy-dev.sh
Deploys to development environment:
- Builds application
- Uses Docker Compose for deployment
- Runs health checks

```bash
./scripts/deployment/deploy-dev.sh
```

### deploy-staging.sh
Deploys to staging environment:
- Builds and tags Docker images
- Pushes to registry (if configured)
- Deploys using Kubernetes or Docker Compose

```bash
./scripts/deployment/deploy-staging.sh
```

### deploy-prod.sh
Deploys to production environment:
- Ensures clean main branch
- Confirms deployment
- Builds production images
- Deploys using Helm

```bash
./scripts/deployment/deploy-prod.sh
```

## Migration Scripts (`migration/`)

### migrate-ratings.sh
Migrates rating data:
- Creates backup of current data
- Runs migration
- Verifies migration success

```bash
./scripts/migration/migrate-ratings.sh
```

### seed-models.sh
Seeds model data from various providers:
- GitHub Models
- OpenAI Models
- Anthropic Models
- Meta Models
- Mistral Models
- Cohere Models
- AI21 Models

```bash
./scripts/migration/seed-models.sh
```

## Monitoring Scripts (`monitoring/`)

### check-health.sh
Performs health checks:
- API endpoints
- MCP server
- Database connections

```bash
./scripts/monitoring/check-health.sh
```

### export-metrics.sh
Exports metrics and system information:
- Prometheus metrics
- Application metrics
- System metrics

```bash
./scripts/monitoring/export-metrics.sh
```

## Usage Guidelines

1. **Permissions**: All scripts are executable (`chmod +x`)
2. **Environment**: Scripts expect `.env` files for configuration
3. **Dependencies**: Check script comments for required tools
4. **Safety**: Production scripts include confirmation prompts
5. **Logging**: Scripts provide clear output and error messages

## Environment Variables

Scripts may use these environment variables:
- `DATABASE_URL`: Database connection string
- `DOCKER_REGISTRY`: Docker registry URL
- `KUBE_CONTEXT`: Kubernetes context
- `API_BASE_URL`: Base URL for API endpoints
- `MCP_PORT`: MCP server port

## Error Handling

All scripts:
- Use `set -e` to exit on first error
- Provide meaningful error messages
- Clean up on failure when possible
- Return appropriate exit codes
