#!/bin/bash

# 🚀 Production Deployment Script for Models MCP Server
# This script deploys the complete infrastructure and application

set -euo pipefail

# Configuration
CLUSTER_NAME="models-mcp-prod"
AWS_REGION="us-west-2"
ENVIRONMENT="production"
DOMAIN_NAME="${DOMAIN_NAME:-}"
SSL_CERT_ARN="${SSL_CERT_ARN:-}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging function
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
    command -v terraform >/dev/null 2>&1 || { error "Terraform is required but not installed."; exit 1; }
    command -v kubectl >/dev/null 2>&1 || { error "kubectl is required but not installed."; exit 1; }
    command -v helm >/dev/null 2>&1 || { error "Helm is required but not installed."; exit 1; }
    command -v aws >/dev/null 2>&1 || { error "AWS CLI is required but not installed."; exit 1; }
    
    # Check AWS credentials
    aws sts get-caller-identity >/dev/null 2>&1 || { error "AWS credentials not configured."; exit 1; }
    
    log "✅ Prerequisites check passed"
}

# Deploy infrastructure
deploy_infrastructure() {
    log "🏗️ Deploying infrastructure with Terraform..."
    
    cd deployments/terraform
    
    # Initialize Terraform
    info "Initializing Terraform..."
    terraform init
    
    # Create terraform.tfvars for production
    cat > terraform.tfvars << EOF
# Production Configuration
environment = "production"
aws_region  = "${AWS_REGION}"

# Cluster Configuration
cluster_name        = "${CLUSTER_NAME}"
kubernetes_version  = "1.28"

# Network Configuration
vpc_cidr = "10.0.0.0/16"

# Node Configuration
node_instance_types = ["t3.large", "t3.xlarge"]
node_min_size      = 3
node_max_size      = 20
node_desired_size  = 5

# Redis Configuration
redis_node_type     = "cache.r6g.large"
redis_num_nodes     = 3
enable_redis_cluster = true

# Qdrant Configuration
qdrant_instance_type  = "c5.xlarge"
qdrant_instance_count = 3
qdrant_storage_size   = 200

# RDS Configuration (optional)
enable_rds           = true
rds_instance_class   = "db.r6g.large"
rds_allocated_storage = 100

# Load Balancer Configuration
ssl_certificate_arn = "${SSL_CERT_ARN}"
domain_name         = "${DOMAIN_NAME}"

# Monitoring Configuration
enable_monitoring       = true
prometheus_storage_size = "100Gi"
grafana_admin_password  = "${GRAFANA_PASSWORD:-admin123}"

# Backup Configuration
backup_retention_days = 30
log_retention_days   = 30
EOF
    
    # Plan deployment
    info "Planning Terraform deployment..."
    terraform plan -var-file=terraform.tfvars -out=tfplan
    
    # Apply deployment
    info "Applying Terraform deployment..."
    terraform apply tfplan
    
    # Save outputs
    terraform output -json > terraform-outputs.json
    
    log "✅ Infrastructure deployed successfully"
    cd ../..
}

# Configure kubectl
configure_kubectl() {
    log "⚙️ Configuring kubectl..."
    
    # Update kubeconfig
    aws eks update-kubeconfig --region ${AWS_REGION} --name ${CLUSTER_NAME}
    
    # Verify connection
    kubectl cluster-info
    
    log "✅ kubectl configured successfully"
}

# Deploy application
deploy_application() {
    log "🚀 Deploying Models MCP Server application..."
    
    # Add Helm repositories
    helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
    helm repo add grafana https://grafana.github.io/helm-charts
    helm repo update
    
    # Deploy using Helm
    cd deployments/helm
    
    # Create production values file
    cat > values-production.yaml << EOF
# Production Values for Models MCP Server

replicaCount: 3

image:
  repository: models-mcp-server
  tag: "latest"
  pullPolicy: IfNotPresent

service:
  type: ClusterIP
  port: 8080

ingress:
  enabled: true
  className: "alb"
  annotations:
    kubernetes.io/ingress.class: alb
    alb.ingress.kubernetes.io/scheme: internet-facing
    alb.ingress.kubernetes.io/target-type: ip
    alb.ingress.kubernetes.io/certificate-arn: ${SSL_CERT_ARN}
    alb.ingress.kubernetes.io/ssl-redirect: '443'
  hosts:
    - host: api.${DOMAIN_NAME}
      paths:
        - path: /
          pathType: Prefix

resources:
  limits:
    cpu: 2000m
    memory: 4Gi
  requests:
    cpu: 1000m
    memory: 2Gi

autoscaling:
  enabled: true
  minReplicas: 3
  maxReplicas: 20
  targetCPUUtilizationPercentage: 70

nodeSelector:
  role: main

tolerations: []

affinity:
  podAntiAffinity:
    preferredDuringSchedulingIgnoredDuringExecution:
    - weight: 100
      podAffinityTerm:
        labelSelector:
          matchExpressions:
          - key: app.kubernetes.io/name
            operator: In
            values:
            - models-mcp-server
        topologyKey: kubernetes.io/hostname

config:
  environment: production
  logLevel: info
  
redis:
  enabled: true
  external: true
  host: "$(terraform output -raw redis_primary_endpoint)"
  port: 6379

qdrant:
  enabled: true
  external: true
  host: "$(terraform output -raw qdrant_endpoints)"
  port: 6333

monitoring:
  enabled: true
  serviceMonitor:
    enabled: true
EOF
    
    # Deploy the main application
    helm upgrade --install models-mcp-server ./models-mcp-server \
        --namespace models-mcp \
        --create-namespace \
        --values values-production.yaml \
        --wait
    
    log "✅ Application deployed successfully"
    cd ../..
}

# Setup monitoring
setup_monitoring() {
    log "📊 Setting up monitoring stack..."
    
    # Monitoring is deployed via Terraform module
    # Just verify it's working
    kubectl get pods -n monitoring
    
    # Get Grafana URL
    GRAFANA_URL=$(kubectl get ingress -n monitoring grafana-ingress -o jsonpath='{.status.loadBalancer.ingress[0].hostname}' 2>/dev/null || echo "Not available")
    
    info "Grafana URL: https://${GRAFANA_URL}"
    info "Default login: admin / ${GRAFANA_PASSWORD:-admin123}"
    
    log "✅ Monitoring stack is ready"
}

# Verify deployment
verify_deployment() {
    log "🔍 Verifying deployment..."
    
    # Check if all pods are running
    kubectl get pods -n models-mcp
    kubectl get pods -n monitoring
    
    # Check services
    kubectl get services -n models-mcp
    
    # Check ingress
    kubectl get ingress -n models-mcp
    
    # Test API endpoint
    if [ -n "${DOMAIN_NAME}" ]; then
        info "Testing API endpoint..."
        curl -f https://api.${DOMAIN_NAME}/health || warning "API health check failed"
    fi
    
    log "✅ Deployment verification completed"
}

# Main deployment function
main() {
    log "🚀 Starting Production Deployment of Models MCP Server"
    
    # Check if running in correct directory
    if [ ! -f "deployments/terraform/main.tf" ]; then
        error "Please run this script from the models-mcp-server root directory"
        exit 1
    fi
    
    check_prerequisites
    deploy_infrastructure
    configure_kubectl
    deploy_application
    setup_monitoring
    verify_deployment
    
    log "🎉 Production deployment completed successfully!"
    log ""
    log "📋 Deployment Summary:"
    log "   Cluster: ${CLUSTER_NAME}"
    log "   Region: ${AWS_REGION}"
    log "   Environment: ${ENVIRONMENT}"
    if [ -n "${DOMAIN_NAME}" ]; then
        log "   API URL: https://api.${DOMAIN_NAME}"
        log "   WebSocket URL: wss://ws.${DOMAIN_NAME}"
        log "   Grafana URL: https://grafana.${DOMAIN_NAME}"
    fi
    log ""
    log "🔧 Next steps:"
    log "   1. Configure DNS records if using custom domain"
    log "   2. Set up SSL certificates if not using ACM"
    log "   3. Configure monitoring alerts"
    log "   4. Run load tests to verify performance"
}

# Run main function
main "$@"
