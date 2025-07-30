# Redis Module for Models MCP Server
# Creates ElastiCache Redis cluster for caching and session storage

terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

# Subnet Group for Redis
resource "aws_elasticache_subnet_group" "main" {
  name       = "${var.cluster_name}-subnet-group"
  subnet_ids = var.subnet_ids

  tags = merge(var.tags, {
    Name = "${var.cluster_name}-subnet-group"
  })
}

# Security Group for Redis
resource "aws_security_group" "redis" {
  name        = "${var.cluster_name}-redis-sg"
  description = "Security group for Redis cluster"
  vpc_id      = var.vpc_id

  ingress {
    from_port       = var.port
    to_port         = var.port
    protocol        = "tcp"
    security_groups = var.security_group_ids
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(var.tags, {
    Name = "${var.cluster_name}-redis-sg"
  })
}

# Parameter Group for Redis
resource "aws_elasticache_parameter_group" "main" {
  family = "redis7.x"
  name   = "${var.cluster_name}-params"
  
  parameter {
    name  = "maxmemory-policy"
    value = "allkeys-lru"
  }
  
  parameter {
    name  = "timeout"
    value = "300"
  }

  tags = var.tags
}

# Redis Replication Group
resource "aws_elasticache_replication_group" "main" {
  replication_group_id         = var.cluster_name
  description                  = "Redis cluster for ${var.environment} environment"
  
  node_type                    = var.node_type
  port                         = var.port
  parameter_group_name         = aws_elasticache_parameter_group.main.name
  
  num_cache_clusters           = var.num_cache_clusters
  
  # Security and networking
  subnet_group_name            = aws_elasticache_subnet_group.main.name
  security_group_ids           = [aws_security_group.redis.id]
  
  # Backup and maintenance
  backup_retention_limit       = var.backup_retention_limit
  backup_window               = var.backup_window
  maintenance_window          = var.maintenance_window
  
  # Encryption
  at_rest_encryption_enabled   = true
  transit_encryption_enabled   = var.enable_persistence ? true : false
  
  # Persistence
  auto_minor_version_upgrade   = true
  
  # Authentication
  auth_token_update_strategy   = "ROTATE"
  
  # Multi-AZ for production
  multi_az_enabled            = var.environment == "production" ? true : false
  
  # Logging
  log_delivery_configuration {
    destination      = aws_cloudwatch_log_group.redis.name
    destination_type = "cloudwatch-logs"
    log_format       = "text"
    log_type         = "slow-log"
  }

  tags = merge(var.tags, {
    Name = var.cluster_name
  })
  
  lifecycle {
    ignore_changes = [num_cache_clusters]
  }
}

# CloudWatch Log Group for Redis
resource "aws_cloudwatch_log_group" "redis" {
  name              = "/aws/elasticache/redis/${var.cluster_name}"
  retention_in_days = 7

  tags = var.tags
}

# Random password for Redis authentication
resource "random_password" "auth_token" {
  count = var.enable_auth_token ? 1 : 0
  
  length  = 32
  special = true
}

# AWS Secrets Manager secret for Redis auth token
resource "aws_secretsmanager_secret" "auth_token" {
  count = var.enable_auth_token ? 1 : 0
  
  name        = "${var.cluster_name}-auth-token"
  description = "Authentication token for Redis cluster"
  
  tags = var.tags
}

resource "aws_secretsmanager_secret_version" "auth_token" {
  count = var.enable_auth_token ? 1 : 0
  
  secret_id     = aws_secretsmanager_secret.auth_token[0].id
  secret_string = random_password.auth_token[0].result
}
