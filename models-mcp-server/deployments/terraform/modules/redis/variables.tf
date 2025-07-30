variable "cluster_name" {
  description = "Name of the Redis cluster"
  type        = string
}

variable "node_type" {
  description = "Instance type for Redis nodes"
  type        = string
  default     = "cache.t3.micro"
}

variable "num_cache_clusters" {
  description = "Number of cache clusters"
  type        = number
  default     = 2
}

variable "port" {
  description = "Port number for Redis"
  type        = number
  default     = 6379
}

variable "vpc_id" {
  description = "ID of the VPC"
  type        = string
}

variable "subnet_ids" {
  description = "List of subnet IDs for Redis cluster"
  type        = list(string)
}

variable "security_group_ids" {
  description = "List of security group IDs that can access Redis"
  type        = list(string)
}

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "backup_retention_limit" {
  description = "Number of days to retain backups"
  type        = number
  default     = 5
}

variable "backup_window" {
  description = "Daily time range for backups (UTC)"
  type        = string
  default     = "03:00-04:00"
}

variable "maintenance_window" {
  description = "Weekly time range for maintenance (UTC)"
  type        = string
  default     = "sun:04:00-sun:05:00"
}

variable "enable_persistence" {
  description = "Enable Redis persistence"
  type        = bool
  default     = true
}

variable "enable_auth_token" {
  description = "Enable Redis authentication token"
  type        = bool
  default     = true
}

variable "tags" {
  description = "Tags to apply to resources"
  type        = map(string)
  default     = {}
}
