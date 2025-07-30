terraform {
  required_version = ">= 1.5"
  
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 2.20"
    }
    helm = {
      source  = "hashicorp/helm"
      version = "~> 2.10"
    }
  }

  # Configure remote state storage
  backend "s3" {
    bucket         = "models-mcp-terraform-state"
    key            = "infrastructure/terraform.tfstate"
    region         = "us-west-2"
    encrypt        = true
    dynamodb_table = "models-mcp-terraform-locks"
  }
}

# Configure providers
provider "aws" {
  region = var.aws_region
  
  default_tags {
    tags = {
      Project     = "models-mcp-server"
      Environment = var.environment
      ManagedBy   = "terraform"
      CreatedAt   = timestamp()
    }
  }
}

# Data sources
data "aws_availability_zones" "available" {
  state = "available"
}

data "aws_caller_identity" "current" {}

# Local values
locals {
  cluster_name = "models-mcp-${var.environment}"
  common_tags = {
    Project     = "models-mcp-server"
    Environment = var.environment
    ManagedBy   = "terraform"
  }
}

# VPC Configuration
module "vpc" {
  source = "./modules/vpc"
  
  name               = "${local.cluster_name}-vpc"
  cidr_block         = var.vpc_cidr
  availability_zones = data.aws_availability_zones.available.names
  environment        = var.environment
  
  tags = local.common_tags
}

# EKS Cluster
module "eks" {
  source = "./modules/eks"
  
  cluster_name       = local.cluster_name
  cluster_version    = var.kubernetes_version
  vpc_id             = module.vpc.vpc_id
  subnet_ids         = module.vpc.private_subnet_ids
  environment        = var.environment
  
  # Node groups configuration
  node_groups = {
    main = {
      instance_types = ["t3.medium", "t3.large"]
      min_size       = 2
      max_size       = 10
      desired_size   = 3
      
      labels = {
        role = "main"
      }
      
      taints = []
    }
    
    models = {
      instance_types = ["c5.xlarge", "c5.2xlarge"]
      min_size       = 1
      max_size       = 5
      desired_size   = 2
      
      labels = {
        role = "models"
        workload = "ai-inference"
      }
      
      taints = [{
        key    = "workload"
        value  = "ai-inference"
        effect = "NO_SCHEDULE"
      }]
    }
  }
  
  tags = local.common_tags
}

# Redis Cluster
module "redis" {
  source = "./modules/redis"
  
  cluster_name          = "${local.cluster_name}-redis"
  node_type             = var.redis_node_type
  num_cache_clusters    = var.redis_num_nodes
  port                  = 6379
  parameter_group_name  = "default.redis7"
  vpc_id                = module.vpc.vpc_id
  subnet_ids            = module.vpc.private_subnet_ids
  security_group_ids    = [module.eks.cluster_security_group_id]
  environment           = var.environment
  
  # Backup configuration
  backup_retention_limit = 7
  backup_window         = "03:00-04:00"
  maintenance_window    = "sun:04:00-sun:05:00"
  
  tags = local.common_tags
}

# Qdrant Vector Database
module "qdrant" {
  source = "./modules/qdrant"
  
  cluster_name     = "${local.cluster_name}-qdrant"
  instance_type    = var.qdrant_instance_type
  instance_count   = var.qdrant_instance_count
  storage_size     = var.qdrant_storage_size
  vpc_id           = module.vpc.vpc_id
  subnet_ids       = module.vpc.private_subnet_ids
  security_group_ids = [module.eks.cluster_security_group_id]
  environment      = var.environment
  
  # Enable persistence
  enable_persistence = true
  
  tags = local.common_tags
}

# RDS for metadata storage (optional)
module "rds" {
  source = "./modules/rds"
  count  = var.enable_rds ? 1 : 0
  
  identifier     = "${local.cluster_name}-postgres"
  engine_version = "15.4"
  instance_class = var.rds_instance_class
  allocated_storage = var.rds_allocated_storage
  storage_encrypted = true
  
  database_name = "models_mcp"
  username      = "models_admin"
  
  vpc_id         = module.vpc.vpc_id
  subnet_ids     = module.vpc.private_subnet_ids
  security_group_ids = [module.eks.cluster_security_group_id]
  environment    = var.environment
  
  # Backup configuration
  backup_retention_period = 7
  backup_window          = "03:00-04:00"
  maintenance_window     = "sun:04:00-sun:05:00"
  
  tags = local.common_tags
}

# Application Load Balancer
module "alb" {
  source = "./modules/alb"
  
  name               = "${local.cluster_name}-alb"
  vpc_id             = module.vpc.vpc_id
  subnet_ids         = module.vpc.public_subnet_ids
  security_group_ids = [aws_security_group.alb.id]
  environment        = var.environment
  
  # SSL configuration
  certificate_arn = var.ssl_certificate_arn
  
  tags = local.common_tags
}

# Security Groups
resource "aws_security_group" "alb" {
  name_prefix = "${local.cluster_name}-alb-"
  vpc_id      = module.vpc.vpc_id
  
  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  
  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  
  tags = merge(local.common_tags, {
    Name = "${local.cluster_name}-alb-sg"
  })
}

# IAM roles for applications
module "iam" {
  source = "./modules/iam"
  
  cluster_name = local.cluster_name
  environment  = var.environment
  
  # OIDC provider from EKS
  oidc_provider_arn = module.eks.oidc_provider_arn
  oidc_provider_url = module.eks.oidc_provider_url
  
  tags = local.common_tags
}

# Monitoring and Observability
module "monitoring" {
  source = "./modules/monitoring"
  count  = var.enable_monitoring ? 1 : 0
  
  cluster_name = local.cluster_name
  vpc_id       = module.vpc.vpc_id
  subnet_ids   = module.vpc.private_subnet_ids
  environment  = var.environment
  aws_region   = var.aws_region
  
  # Prometheus configuration
  prometheus_storage_size = var.prometheus_storage_size
  grafana_admin_password  = var.grafana_admin_password
  
  # OIDC configuration for IRSA
  oidc_provider_arn = module.eks.oidc_provider_arn
  oidc_provider_url = module.eks.oidc_provider_url
  
  # Ingress configuration
  enable_ingress        = var.domain_name != "" ? true : false
  domain_name          = var.domain_name
  ssl_certificate_arn  = var.ssl_certificate_arn
  
  tags = local.common_tags

  depends_on = [module.eks]
}

# Route53 DNS (if domain is provided)
resource "aws_route53_record" "api" {
  count   = var.domain_name != "" ? 1 : 0
  zone_id = var.route53_zone_id
  name    = "api.${var.domain_name}"
  type    = "A"
  
  alias {
    name                   = module.alb.dns_name
    zone_id                = module.alb.zone_id
    evaluate_target_health = true
  }
}

resource "aws_route53_record" "ws" {
  count   = var.domain_name != "" ? 1 : 0
  zone_id = var.route53_zone_id
  name    = "ws.${var.domain_name}"
  type    = "A"
  
  alias {
    name                   = module.alb.dns_name
    zone_id                = module.alb.zone_id
    evaluate_target_health = true
  }
}

# S3 bucket for backups and static assets
resource "aws_s3_bucket" "backups" {
  bucket = "${local.cluster_name}-backups-${random_string.bucket_suffix.result}"
  
  tags = local.common_tags
}

resource "aws_s3_bucket_versioning" "backups" {
  bucket = aws_s3_bucket.backups.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "backups" {
  bucket = aws_s3_bucket.backups.id
  
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "random_string" "bucket_suffix" {
  length  = 8
  special = false
  upper   = false
}

# CloudWatch Log Groups
resource "aws_cloudwatch_log_group" "application" {
  name              = "/aws/eks/${local.cluster_name}/application"
  retention_in_days = var.log_retention_days
  
  tags = local.common_tags
}

resource "aws_cloudwatch_log_group" "cluster" {
  name              = "/aws/eks/${local.cluster_name}/cluster"
  retention_in_days = var.log_retention_days
  
  tags = local.common_tags
}
