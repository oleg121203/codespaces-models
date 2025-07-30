output "prometheus_endpoint" {
  description = "Prometheus endpoint URL"
  value       = "http://prometheus-operator-kube-p-prometheus.monitoring.svc.cluster.local:9090"
}

output "grafana_endpoint" {
  description = "Grafana endpoint URL"
  value       = "http://prometheus-operator-grafana.monitoring.svc.cluster.local"
}

output "grafana_admin_password" {
  description = "Grafana admin password"
  value       = var.grafana_admin_password
  sensitive   = true
}

output "alertmanager_endpoint" {
  description = "AlertManager endpoint URL"
  value       = "http://prometheus-operator-kube-p-alertmanager.monitoring.svc.cluster.local:9093"
}

output "monitoring_namespace" {
  description = "Monitoring namespace name"
  value       = kubernetes_namespace.monitoring.metadata[0].name
}

output "cloudwatch_exporter_role_arn" {
  description = "CloudWatch exporter IAM role ARN"
  value       = aws_iam_role.cloudwatch_exporter.arn
}

output "grafana_url" {
  description = "External Grafana URL (if ingress enabled)"
  value       = var.enable_ingress && var.domain_name != "" ? "https://grafana.${var.domain_name}" : null
}
