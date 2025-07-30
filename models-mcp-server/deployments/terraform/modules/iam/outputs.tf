output "api_server_role_arn" {
  description = "ARN of the API server IAM role"
  value       = aws_iam_role.api_server.arn
}

output "websocket_server_role_arn" {
  description = "ARN of the WebSocket server IAM role"
  value       = aws_iam_role.websocket_server.arn
}

output "worker_role_arn" {
  description = "ARN of the worker IAM role"
  value       = aws_iam_role.worker.arn
}

output "external_secrets_role_arn" {
  description = "ARN of the External Secrets Operator IAM role"
  value       = aws_iam_role.external_secrets.arn
}

output "aws_load_balancer_controller_role_arn" {
  description = "ARN of the AWS Load Balancer Controller IAM role"
  value       = aws_iam_role.aws_load_balancer_controller.arn
}

output "ebs_csi_driver_role_arn" {
  description = "ARN of the EBS CSI Driver IAM role"
  value       = aws_iam_role.ebs_csi_driver.arn
}

output "service_account_annotations" {
  description = "Annotations for Kubernetes service accounts"
  value = {
    api_server               = { "eks.amazonaws.com/role-arn" = aws_iam_role.api_server.arn }
    websocket_server        = { "eks.amazonaws.com/role-arn" = aws_iam_role.websocket_server.arn }
    worker                  = { "eks.amazonaws.com/role-arn" = aws_iam_role.worker.arn }
    external_secrets        = { "eks.amazonaws.com/role-arn" = aws_iam_role.external_secrets.arn }
    aws_load_balancer_controller = { "eks.amazonaws.com/role-arn" = aws_iam_role.aws_load_balancer_controller.arn }
    ebs_csi_driver         = { "eks.amazonaws.com/role-arn" = aws_iam_role.ebs_csi_driver.arn }
  }
}
