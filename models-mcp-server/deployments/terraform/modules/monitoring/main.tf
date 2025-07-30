# Monitoring Stack Module for Models MCP Server
# Creates Prometheus, Grafana, and AlertManager with CloudWatch integration

terraform {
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
}

# Namespace for monitoring stack
resource "kubernetes_namespace" "monitoring" {
  metadata {
    name = "monitoring"
    labels = {
      name = "monitoring"
    }
  }
}

# Prometheus Operator Helm Chart
resource "helm_release" "prometheus_operator" {
  name       = "prometheus-operator"
  repository = "https://prometheus-community.github.io/helm-charts"
  chart      = "kube-prometheus-stack"
  namespace  = kubernetes_namespace.monitoring.metadata[0].name
  version    = "51.2.0"

  values = [
    yamlencode({
      prometheus = {
        prometheusSpec = {
          retention = "30d"
          storageSpec = {
            volumeClaimTemplate = {
              spec = {
                storageClassName = "gp2"
                accessModes      = ["ReadWriteOnce"]
                resources = {
                  requests = {
                    storage = var.prometheus_storage_size
                  }
                }
              }
            }
          }
          additionalScrapeConfigs = [
            {
              job_name = "models-mcp-server"
              static_configs = [
                {
                  targets = ["models-mcp-api.models-mcp:8080"]
                }
              ]
              metrics_path = "/metrics"
              scrape_interval = "30s"
            },
            {
              job_name = "models-mcp-websocket"
              static_configs = [
                {
                  targets = ["models-mcp-websocket.models-mcp:8081"]
                }
              ]
              metrics_path = "/metrics"
              scrape_interval = "30s"
            }
          ]
        }
      }
      grafana = {
        adminPassword = var.grafana_admin_password
        persistence = {
          enabled = true
          size    = "10Gi"
        }
        dashboardProviders = {
          "dashboardproviders.yaml" = {
            apiVersion = 1
            providers = [
              {
                name = "default"
                orgId = 1
                folder = ""
                type = "file"
                disableDeletion = false
                editable = true
                options = {
                  path = "/var/lib/grafana/dashboards/default"
                }
              }
            ]
          }
        }
        dashboards = {
          default = {
            "models-mcp-overview" = {
              gnetId = 12708
              revision = 1
              datasource = "Prometheus"
            }
            "kubernetes-cluster" = {
              gnetId = 7249
              revision = 1
              datasource = "Prometheus"
            }
          }
        }
      }
      alertmanager = {
        enabled = true
        alertmanagerSpec = {
          storage = {
            volumeClaimTemplate = {
              spec = {
                storageClassName = "gp2"
                accessModes      = ["ReadWriteOnce"]
                resources = {
                  requests = {
                    storage = "5Gi"
                  }
                }
              }
            }
          }
        }
      }
    })
  ]

  depends_on = [kubernetes_namespace.monitoring]
}

# CloudWatch Exporter for AWS metrics
resource "helm_release" "cloudwatch_exporter" {
  name       = "cloudwatch-exporter"
  repository = "https://prometheus-community.github.io/helm-charts"
  chart      = "prometheus-cloudwatch-exporter"
  namespace  = kubernetes_namespace.monitoring.metadata[0].name
  version    = "0.25.0"

  values = [
    yamlencode({
      aws = {
        region = var.aws_region
        role   = aws_iam_role.cloudwatch_exporter.arn
      }
      config = yamlencode({
        region = var.aws_region
        metrics = [
          {
            aws_namespace = "AWS/EKS"
            aws_metric_name = "cluster_failed_request_count"
            aws_dimensions = ["ClusterName"]
            aws_statistics = ["Sum"]
          },
          {
            aws_namespace = "AWS/ElastiCache"
            aws_metric_name = "CPUUtilization"
            aws_dimensions = ["CacheClusterId"]
            aws_statistics = ["Average"]
          },
          {
            aws_namespace = "AWS/ApplicationELB"
            aws_metric_name = "RequestCount"
            aws_dimensions = ["LoadBalancer"]
            aws_statistics = ["Sum"]
          }
        ]
      })
    })
  ]

  depends_on = [helm_release.prometheus_operator]
}

# IAM Role for CloudWatch Exporter
resource "aws_iam_role" "cloudwatch_exporter" {
  name = "${var.cluster_name}-cloudwatch-exporter"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Federated = var.oidc_provider_arn
        }
        Condition = {
          StringEquals = {
            "${replace(var.oidc_provider_url, "https://", "")}:sub" = "system:serviceaccount:monitoring:cloudwatch-exporter"
            "${replace(var.oidc_provider_url, "https://", "")}:aud" = "sts.amazonaws.com"
          }
        }
      }
    ]
  })

  tags = var.tags
}

resource "aws_iam_role_policy" "cloudwatch_exporter" {
  name = "${var.cluster_name}-cloudwatch-exporter-policy"
  role = aws_iam_role.cloudwatch_exporter.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "cloudwatch:ListMetrics",
          "cloudwatch:GetMetricStatistics",
          "cloudwatch:GetMetricData",
          "ec2:DescribeRegions",
          "ec2:DescribeInstances",
          "elasticache:DescribeCacheClusters",
          "rds:DescribeDBInstances"
        ]
        Resource = "*"
      }
    ]
  })
}

# Service Account for CloudWatch Exporter
resource "kubernetes_service_account" "cloudwatch_exporter" {
  metadata {
    name      = "cloudwatch-exporter"
    namespace = kubernetes_namespace.monitoring.metadata[0].name
    annotations = {
      "eks.amazonaws.com/role-arn" = aws_iam_role.cloudwatch_exporter.arn
    }
  }
}

# Ingress for Grafana (if ALB is available)
resource "kubernetes_ingress_v1" "grafana" {
  count = var.enable_ingress ? 1 : 0

  metadata {
    name      = "grafana-ingress"
    namespace = kubernetes_namespace.monitoring.metadata[0].name
    annotations = {
      "kubernetes.io/ingress.class"                = "alb"
      "alb.ingress.kubernetes.io/scheme"           = "internet-facing"
      "alb.ingress.kubernetes.io/target-type"      = "ip"
      "alb.ingress.kubernetes.io/certificate-arn"  = var.ssl_certificate_arn
      "alb.ingress.kubernetes.io/ssl-redirect"     = "443"
    }
  }

  spec {
    rule {
      host = "grafana.${var.domain_name}"
      http {
        path {
          path      = "/"
          path_type = "Prefix"
          backend {
            service {
              name = "prometheus-operator-grafana"
              port {
                number = 80
              }
            }
          }
        }
      }
    }
  }

  depends_on = [helm_release.prometheus_operator]
}

# ConfigMap for custom Grafana dashboards
resource "kubernetes_config_map" "grafana_dashboards" {
  metadata {
    name      = "models-mcp-dashboards"
    namespace = kubernetes_namespace.monitoring.metadata[0].name
    labels = {
      "grafana_dashboard" = "1"
    }
  }

  data = {
    "models-mcp-overview.json" = file("${path.module}/dashboards/models-mcp-overview.json")
    "api-performance.json"     = file("${path.module}/dashboards/api-performance.json")
    "websocket-monitoring.json" = file("${path.module}/dashboards/websocket-monitoring.json")
  }

  depends_on = [helm_release.prometheus_operator]
}

# Prometheus Rules for Models MCP Server
resource "kubernetes_config_map" "prometheus_rules" {
  metadata {
    name      = "models-mcp-rules"
    namespace = kubernetes_namespace.monitoring.metadata[0].name
    labels = {
      "prometheus" = "kube-prometheus"
      "role"       = "alert-rules"
    }
  }

  data = {
    "models-mcp.rules" = yamlencode({
      groups = [
        {
          name = "models-mcp.rules"
          rules = [
            {
              alert = "ModelsServerDown"
              expr  = "up{job=\"models-mcp-server\"} == 0"
              for   = "1m"
              labels = {
                severity = "critical"
              }
              annotations = {
                summary     = "Models MCP Server is down"
                description = "Models MCP Server has been down for more than 1 minute."
              }
            },
            {
              alert = "HighErrorRate"
              expr  = "rate(http_requests_total{status=~\"5..\"}[5m]) > 0.01"
              for   = "5m"
              labels = {
                severity = "warning"
              }
              annotations = {
                summary     = "High error rate detected"
                description = "Error rate is {{ $value }} per second over the last 5 minutes."
              }
            },
            {
              alert = "HighResponseTime"
              expr  = "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 0.5"
              for   = "10m"
              labels = {
                severity = "warning"
              }
              annotations = {
                summary     = "High response time detected"
                description = "95th percentile response time is {{ $value }} seconds over the last 10 minutes."
              }
            }
          ]
        }
      ]
    })
  }

  depends_on = [helm_release.prometheus_operator]
}
