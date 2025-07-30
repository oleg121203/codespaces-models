# Deployment Setup Guide

## Overview

The CD pipeline has been configured to work with GitHub without requiring external secrets. For full AWS/Kubernetes deployment functionality, additional setup is required.

## Current Functionality

✅ **Working Now:**

- Docker image building and pushing to GitHub Container Registry (GHCR)
- Basic CI/CD pipeline execution
- GitHub release creation

⚠️ **Requires Setup:**

- AWS EKS deployments
- Kubernetes operations
- Slack notifications

## Required Secrets for Full Functionality

### AWS Deployment

To enable AWS/Kubernetes deployments, configure these secrets in repository settings:

#### Development Environment

- `AWS_ACCESS_KEY_ID` - AWS access key for development
- `AWS_SECRET_ACCESS_KEY` - AWS secret key for development
- `AWS_REGION` - AWS region (e.g., us-west-2)
- `EKS_CLUSTER_NAME_DEV` - EKS cluster name for development

#### Staging Environment

- `EKS_CLUSTER_NAME_STAGING` - EKS cluster name for staging

#### Production Environment

- `AWS_ACCESS_KEY_ID_PROD` - AWS access key for production
- `AWS_SECRET_ACCESS_KEY_PROD` - AWS secret key for production
- `EKS_CLUSTER_NAME_PROD` - EKS cluster name for production

### Slack Notifications

- `SLACK_WEBHOOK_URL` - Webhook URL for Slack notifications

## Environments Setup

Create the following environments in GitHub repository settings:

- `development`
- `staging`
- `production`

## Enabling Full Deployment

1. **Set up AWS Infrastructure:**
   - Create EKS clusters for dev/staging/production
   - Configure IAM roles and policies
   - Set up Helm charts in `deployments/helm/`

2. **Configure Repository Secrets:**
   - Go to repository Settings → Secrets and variables → Actions
   - Add all required secrets listed above

3. **Uncomment Deployment Steps:**
   - Edit `.github/workflows/cd.yml`
   - Uncomment AWS/Kubernetes/Helm related steps
   - Remove the "skipped" echo commands

4. **Test Deployment:**
   - Push to `main` branch to trigger development deployment
   - Create a tag (e.g., `v1.0.0`) to trigger production deployment

## Current Docker Image Location

Images are automatically built and pushed to:

```text
ghcr.io/oleg121203/codespaces-models/models-mcp-server:latest
ghcr.io/oleg121203/codespaces-models/models-mcp-server:<tag>
```

## Manual Docker Usage

```bash
# Pull the latest image
docker pull ghcr.io/oleg121203/codespaces-models/models-mcp-server:latest

# Run the container
docker run -p 8080:8080 ghcr.io/oleg121203/codespaces-models/models-mcp-server:latest
```
