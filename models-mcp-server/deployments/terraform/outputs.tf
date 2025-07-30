# VPC Outputs
output "vpc_id" {
  description = "ID of the VPC"
  value       = module.vpc.vpc_id
}

output "vpc_cidr_block" {
  description = "CIDR block of the VPC"
  value       = module.vpc.vpc_cidr_block
}

output "private_subnet_ids" {
  description = "IDs of the private subnets"
  value       = module.vpc.private_subnet_ids
}

output "public_subnet_ids" {
  description = "IDs of the public subnets"
  value       = module.vpc.public_subnet_ids
}

# EKS Cluster Outputs
output "cluster_id" {
  description = "EKS cluster ID"
  value       = module.eks.cluster_id
}

output "cluster_arn" {
  description = "EKS cluster ARN"
  value       = module.eks.cluster_arn
}

output "cluster_endpoint" {
  description = "Endpoint for EKS control plane"
  value       = module.eks.cluster_endpoint
}

output "cluster_security_group_id" {
  description = "Security group ID attached to the EKS cluster"
  value       = module.eks.cluster_security_group_id
}

output "cluster_iam_role_name" {
  description = "IAM role name associated with EKS cluster"
  value       = module.eks.cluster_iam_role_name
}

output "cluster_iam_role_arn" {
  description = "IAM role ARN associated with EKS cluster"
  value       = module.eks.cluster_iam_role_arn
}

output "cluster_certificate_authority_data" {
  description = "Base64 encoded certificate data required to communicate with the cluster"
  value       = module.eks.cluster_certificate_authority_data
}

output "cluster_primary_security_group_id" {
  description = "The cluster primary security group ID created by the EKS cluster"
  value       = module.eks.cluster_primary_security_group_id
}

output "oidc_provider_arn" {
  description = "The ARN of the OIDC Provider if enabled"
  value       = module.eks.oidc_provider_arn
}

# Node Groups Outputs
output "node_groups" {
  description = "EKS node groups"
  value       = module.eks.node_groups
  sensitive   = true
}

# Redis Outputs
output "redis_cluster_id" {
  description = "ID of the Redis cluster"
  value       = module.redis.cluster_id
}

output "redis_primary_endpoint" {
  description = "Primary endpoint for Redis cluster"
  value       = module.redis.primary_endpoint
}

output "redis_reader_endpoint" {
  description = "Reader endpoint for Redis cluster"
  value       = module.redis.reader_endpoint
}

output "redis_port" {
  description = "Port number of Redis cluster"
  value       = module.redis.port
}

# Qdrant Outputs
output "qdrant_cluster_id" {
  description = "ID of the Qdrant cluster"
  value       = module.qdrant.cluster_id
}

output "qdrant_endpoints" {
  description = "Endpoints for Qdrant instances"
  value       = module.qdrant.endpoints
}

output "qdrant_port" {
  description = "Port number for Qdrant cluster"
  value       = module.qdrant.port
}

# RDS Outputs (if enabled)
output "rds_endpoint" {
  description = "RDS instance endpoint"
  value       = var.enable_rds ? module.rds[0].endpoint : null
}

output "rds_port" {
  description = "RDS instance port"
  value       = var.enable_rds ? module.rds[0].port : null
}

output "rds_database_name" {
  description = "RDS database name"
  value       = var.enable_rds ? module.rds[0].database_name : null
}

# Load Balancer Outputs
output "load_balancer_dns_name" {
  description = "DNS name of the load balancer"
  value       = module.alb.dns_name
}

output "load_balancer_zone_id" {
  description = "Zone ID of the load balancer"
  value       = module.alb.zone_id
}

output "load_balancer_arn" {
  description = "ARN of the load balancer"
  value       = module.alb.arn
}

# IAM Outputs
output "cluster_service_account_role_arn" {
  description = "ARN of the IAM role for cluster service accounts"
  value       = module.iam.cluster_service_account_role_arn
}

output "alb_controller_role_arn" {
  description = "ARN of the IAM role for ALB controller"
  value       = module.iam.alb_controller_role_arn
}

output "ebs_csi_driver_role_arn" {
  description = "ARN of the IAM role for EBS CSI driver"
  value       = module.iam.ebs_csi_driver_role_arn
}

# DNS Outputs
output "api_domain_name" {
  description = "Domain name for API endpoints"
  value       = var.domain_name != "" ? "api.${var.domain_name}" : null
}

output "websocket_domain_name" {
  description = "Domain name for WebSocket endpoints"
  value       = var.domain_name != "" ? "ws.${var.domain_name}" : null
}

# Monitoring Outputs (if enabled)
output "prometheus_endpoint" {
  description = "Prometheus endpoint"
  value       = var.enable_monitoring ? module.monitoring[0].prometheus_endpoint : null
}

output "grafana_endpoint" {
  description = "Grafana endpoint"
  value       = var.enable_monitoring ? module.monitoring[0].grafana_endpoint : null
}

output "grafana_admin_password" {
  description = "Grafana admin password"
  value       = var.enable_monitoring ? module.monitoring[0].grafana_admin_password : null
  sensitive   = true
}

# S3 Outputs
output "backup_bucket_name" {
  description = "Name of the S3 bucket for backups"
  value       = aws_s3_bucket.backups.bucket
}

output "backup_bucket_arn" {
  description = "ARN of the S3 bucket for backups"
  value       = aws_s3_bucket.backups.arn
}

# CloudWatch Outputs
output "application_log_group_name" {
  description = "Name of the CloudWatch log group for applications"
  value       = aws_cloudwatch_log_group.application.name
}

output "cluster_log_group_name" {
  description = "Name of the CloudWatch log group for cluster"
  value       = aws_cloudwatch_log_group.cluster.name
}

# Security Outputs
output "cluster_security_group_id" {
  description = "Security group ID for the cluster"
  value       = module.eks.cluster_security_group_id
}

output "alb_security_group_id" {
  description = "Security group ID for the ALB"
  value       = aws_security_group.alb.id
}

# Configuration for kubectl
output "kubectl_config" {
  description = "Configuration for kubectl to connect to the cluster"
  value = {
    cluster_name     = module.eks.cluster_id
    cluster_endpoint = module.eks.cluster_endpoint
    cluster_ca_data  = module.eks.cluster_certificate_authority_data
    aws_region       = var.aws_region
  }
  sensitive = true
}

# Kubeconfig command
output "kubeconfig_command" {
  description = "Command to update kubeconfig"
  value       = "aws eks update-kubeconfig --region ${var.aws_region} --name ${module.eks.cluster_id}"
}

# Application Configuration
output "application_config" {
  description = "Configuration values for the application deployment"
  value = {
    redis_endpoint    = module.redis.primary_endpoint
    redis_port       = module.redis.port
    qdrant_endpoints = module.qdrant.endpoints
    qdrant_port      = module.qdrant.port
    database_endpoint = var.enable_rds ? module.rds[0].endpoint : null
    database_port    = var.enable_rds ? module.rds[0].port : null
    database_name    = var.enable_rds ? module.rds[0].database_name : null
    backup_bucket    = aws_s3_bucket.backups.bucket
    log_group        = aws_cloudwatch_log_group.application.name
  }
  sensitive = true
}

# Cost Information
output "estimated_monthly_cost" {
  description = "Estimated monthly cost breakdown"
  value = {
    eks_cluster     = "~$73/month (cluster) + ~$90-270/month (nodes)"
    redis_cluster   = "~$15-45/month (depending on instance type)"
    qdrant_cluster  = "~$30-90/month (depending on instance type)"
    rds_database    = var.enable_rds ? "~$15-45/month (depending on instance class)" : "Not enabled"
    load_balancer   = "~$22/month"
    monitoring      = var.enable_monitoring ? "~$10-30/month" : "Not enabled"
    total_estimated = "~$165-575/month (varies by configuration)"
  }
}
