variable "cluster_name" {
  description = "Name of the Qdrant cluster"
  type        = string
}

variable "instance_type" {
  description = "Instance type for Qdrant nodes"
  type        = string
  default     = "t3.medium"
}

variable "instance_count" {
  description = "Number of Qdrant instances"
  type        = number
  default     = 1
}

variable "storage_size" {
  description = "Size of EBS volume for Qdrant storage (GB)"
  type        = number
  default     = 100
}

variable "vpc_id" {
  description = "ID of the VPC"
  type        = string
}

variable "subnet_ids" {
  description = "List of subnet IDs for Qdrant instances"
  type        = list(string)
}

variable "security_group_ids" {
  description = "List of security group IDs that can access Qdrant"
  type        = list(string)
}

variable "environment" {
  description = "Environment name"
  type        = string
}

variable "tags" {
  description = "Tags to apply to resources"
  type        = map(string)
  default     = {}
}
