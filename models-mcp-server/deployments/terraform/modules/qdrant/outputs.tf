output "cluster_id" {
  description = "ID of the Qdrant cluster (Auto Scaling Group)"
  value       = aws_autoscaling_group.qdrant.id
}

output "endpoints" {
  description = "Endpoints for Qdrant instances"
  value = {
    http = aws_lb.qdrant.dns_name
    grpc = aws_lb.qdrant.dns_name
  }
}

output "port" {
  description = "Port numbers for Qdrant services"
  value = {
    http = 6333
    grpc = 6334
  }
}

output "load_balancer_arn" {
  description = "ARN of the load balancer"
  value       = aws_lb.qdrant.arn
}

output "load_balancer_dns" {
  description = "DNS name of the load balancer"
  value       = aws_lb.qdrant.dns_name
}

output "security_group_id" {
  description = "Security group ID for Qdrant cluster"
  value       = aws_security_group.qdrant.id
}

output "backup_bucket" {
  description = "S3 bucket for Qdrant backups"
  value       = aws_s3_bucket.backups.bucket
}

output "backup_bucket_arn" {
  description = "ARN of the S3 backup bucket"
  value       = aws_s3_bucket.backups.arn
}

output "iam_role_arn" {
  description = "IAM role ARN for Qdrant instances"
  value       = aws_iam_role.qdrant.arn
}

output "target_group_arns" {
  description = "ARNs of the target groups"
  value = {
    http = aws_lb_target_group.qdrant_http.arn
    grpc = aws_lb_target_group.qdrant_grpc.arn
  }
}
