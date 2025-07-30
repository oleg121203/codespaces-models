# ☸️ Kubernetes Deployment Guide

## Overview

This guide covers deploying the Models MCP Server to Kubernetes clusters for scalable production environments.

## 📋 Prerequisites

- Kubernetes 1.21+ cluster
- kubectl configured and connected
- Helm 3.0+ installed (optional)
- Container registry access
- At least 4GB RAM and 2 CPU cores available

## 🚀 Quick Start

### 1. Deploy with kubectl

```bash
# Apply all manifests
kubectl apply -f deployments/kubernetes/

# Check deployment status
kubectl get pods -n models-mcp

# View services
kubectl get services -n models-mcp
```

### 2. Deploy with Helm

```bash
# Add our Helm repository
helm repo add models-mcp https://charts.models-mcp.com
helm repo update

# Install with default values
helm install models-mcp models-mcp/models-mcp-server

# Install with custom values
helm install models-mcp models-mcp/models-mcp-server -f values-production.yaml
```

## 📦 Kubernetes Manifests

### Namespace

```yaml
# deployments/kubernetes/namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: models-mcp
  labels:
    app.kubernetes.io/name: models-mcp
    app.kubernetes.io/version: "1.0.0"
```

### ConfigMap

```yaml
# deployments/kubernetes/configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: models-mcp-config
  namespace: models-mcp
data:
  SERVER_PORT: "8080"
  MCP_PORT: "8081"
  WEBSOCKET_PORT: "8082"
  LOG_LEVEL: "info"
  DEBUG_MODE: "false"
  PROMETHEUS_ENABLED: "true"
  PROMETHEUS_PORT: "9090"
  RATE_LIMIT_REQUESTS: "1000"
  RATE_LIMIT_WINDOW: "3600"
  CORS_ORIGINS: "*"
```

### Secret

```yaml
# deployments/kubernetes/secret.yaml
apiVersion: v1
kind: Secret
metadata:
  name: models-mcp-secrets
  namespace: models-mcp
type: Opaque
data:
  # Base64 encoded values
  GITHUB_TOKEN: <base64-encoded-github-token>
  JWT_SECRET: <base64-encoded-jwt-secret>
  DATABASE_URL: <base64-encoded-database-url>
```

### Deployment

```yaml
# deployments/kubernetes/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: models-mcp-server
  namespace: models-mcp
  labels:
    app: models-mcp-server
    version: v1.0.0
spec:
  replicas: 3
  selector:
    matchLabels:
      app: models-mcp-server
  template:
    metadata:
      labels:
        app: models-mcp-server
        version: v1.0.0
    spec:
      containers:
      - name: models-mcp-server
        image: models-mcp-server:latest
        ports:
        - containerPort: 8080
          name: api
          protocol: TCP
        - containerPort: 8081
          name: mcp
          protocol: TCP
        - containerPort: 8082
          name: websocket
          protocol: TCP
        - containerPort: 9090
          name: metrics
          protocol: TCP
        env:
        - name: SERVER_PORT
          valueFrom:
            configMapKeyRef:
              name: models-mcp-config
              key: SERVER_PORT
        - name: MCP_PORT
          valueFrom:
            configMapKeyRef:
              name: models-mcp-config
              key: MCP_PORT
        - name: WEBSOCKET_PORT
          valueFrom:
            configMapKeyRef:
              name: models-mcp-config
              key: WEBSOCKET_PORT
        - name: GITHUB_TOKEN
          valueFrom:
            secretKeyRef:
              name: models-mcp-secrets
              key: GITHUB_TOKEN
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: models-mcp-secrets
              key: JWT_SECRET
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "2Gi"
            cpu: "1000m"
        livenessProbe:
          httpGet:
            path: /health/live
            port: 8080
          initialDelaySeconds: 30
          periodSeconds: 10
          timeoutSeconds: 5
          successThreshold: 1
          failureThreshold: 3
        readinessProbe:
          httpGet:
            path: /health/ready
            port: 8080
          initialDelaySeconds: 5
          periodSeconds: 5
          timeoutSeconds: 3
          successThreshold: 1
          failureThreshold: 3
        volumeMounts:
        - name: data-volume
          mountPath: /app/data
        - name: logs-volume
          mountPath: /app/logs
      volumes:
      - name: data-volume
        persistentVolumeClaim:
          claimName: models-mcp-data-pvc
      - name: logs-volume
        emptyDir: {}
      securityContext:
        runAsNonRoot: true
        runAsUser: 1000
        fsGroup: 2000
```

### Service

```yaml
# deployments/kubernetes/service.yaml
apiVersion: v1
kind: Service
metadata:
  name: models-mcp-service
  namespace: models-mcp
  labels:
    app: models-mcp-server
spec:
  type: ClusterIP
  ports:
  - port: 8080
    targetPort: 8080
    protocol: TCP
    name: api
  - port: 8081
    targetPort: 8081
    protocol: TCP
    name: mcp
  - port: 8082
    targetPort: 8082
    protocol: TCP
    name: websocket
  selector:
    app: models-mcp-server
---
apiVersion: v1
kind: Service
metadata:
  name: models-mcp-metrics
  namespace: models-mcp
  labels:
    app: models-mcp-server
    service: metrics
spec:
  type: ClusterIP
  ports:
  - port: 9090
    targetPort: 9090
    protocol: TCP
    name: metrics
  selector:
    app: models-mcp-server
```

### Ingress

```yaml
# deployments/kubernetes/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: models-mcp-ingress
  namespace: models-mcp
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
    nginx.ingress.kubernetes.io/force-ssl-redirect: "true"
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
    nginx.ingress.kubernetes.io/rate-limit: "100"
    nginx.ingress.kubernetes.io/rate-limit-window: "1m"
spec:
  tls:
  - hosts:
    - models-mcp.yourdomain.com
    secretName: models-mcp-tls
  rules:
  - host: models-mcp.yourdomain.com
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: models-mcp-service
            port:
              number: 8080
      - path: /mcp
        pathType: Prefix
        backend:
          service:
            name: models-mcp-service
            port:
              number: 8081
      - path: /ws
        pathType: Prefix
        backend:
          service:
            name: models-mcp-service
            port:
              number: 8082
```

### PersistentVolumeClaim

```yaml
# deployments/kubernetes/pvc.yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: models-mcp-data-pvc
  namespace: models-mcp
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
  storageClassName: fast-ssd
```

### HorizontalPodAutoscaler

```yaml
# deployments/kubernetes/hpa.yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: models-mcp-hpa
  namespace: models-mcp
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: models-mcp-server
  minReplicas: 3
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
      - type: Percent
        value: 50
        periodSeconds: 60
    scaleUp:
      stabilizationWindowSeconds: 60
      policies:
      - type: Percent
        value: 100
        periodSeconds: 30
```

## 🎛️ Helm Chart

### Chart.yaml

```yaml
# deployments/helm/models-mcp-server/Chart.yaml
apiVersion: v2
name: models-mcp-server
description: A Helm chart for Models MCP Server
type: application
version: 1.0.0
appVersion: "1.0.0"
keywords:
  - mcp
  - models
  - api
  - websocket
home: https://github.com/yourusername/models-mcp-server
sources:
  - https://github.com/yourusername/models-mcp-server
maintainers:
  - name: Your Name
    email: your.email@domain.com
```

### values.yaml

```yaml
# deployments/helm/models-mcp-server/values.yaml
replicaCount: 3

image:
  repository: models-mcp-server
  pullPolicy: IfNotPresent
  tag: "latest"

nameOverride: ""
fullnameOverride: ""

service:
  type: ClusterIP
  api:
    port: 8080
  mcp:
    port: 8081
  websocket:
    port: 8082
  metrics:
    port: 9090

ingress:
  enabled: true
  className: "nginx"
  annotations:
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
  hosts:
    - host: models-mcp.yourdomain.com
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: models-mcp-tls
      hosts:
        - models-mcp.yourdomain.com

resources:
  limits:
    cpu: 1000m
    memory: 2Gi
  requests:
    cpu: 250m
    memory: 512Mi

autoscaling:
  enabled: true
  minReplicas: 3
  maxReplicas: 10
  targetCPUUtilizationPercentage: 70
  targetMemoryUtilizationPercentage: 80

persistence:
  enabled: true
  storageClass: "fast-ssd"
  accessMode: ReadWriteOnce
  size: 10Gi

config:
  serverPort: 8080
  mcpPort: 8081
  websocketPort: 8082
  logLevel: info
  debugMode: false
  corsOrigins: "*"
  rateLimitRequests: 1000
  rateLimitWindow: 3600

secrets:
  githubToken: ""
  jwtSecret: ""
  databaseUrl: ""

monitoring:
  prometheus:
    enabled: true
    port: 9090
  jaeger:
    enabled: false
    endpoint: ""

nodeSelector: {}

tolerations: []

affinity: {}

securityContext:
  runAsNonRoot: true
  runAsUser: 1000
  fsGroup: 2000
```

## 🔧 Configuration & Customization

### Environment-specific Values

```yaml
# values-development.yaml
replicaCount: 1
ingress:
  enabled: false
persistence:
  size: 1Gi
config:
  logLevel: debug
  debugMode: true

# values-staging.yaml
replicaCount: 2
ingress:
  hosts:
    - host: staging.models-mcp.yourdomain.com
config:
  logLevel: info

# values-production.yaml
replicaCount: 5
autoscaling:
  maxReplicas: 20
persistence:
  size: 50Gi
resources:
  limits:
    cpu: 2000m
    memory: 4Gi
```

### Multi-environment Deployment

```bash
# Development
helm install models-mcp-dev ./deployments/helm/models-mcp-server \
  -f values-development.yaml \
  -n models-mcp-dev --create-namespace

# Staging
helm install models-mcp-staging ./deployments/helm/models-mcp-server \
  -f values-staging.yaml \
  -n models-mcp-staging --create-namespace

# Production
helm install models-mcp-prod ./deployments/helm/models-mcp-server \
  -f values-production.yaml \
  -n models-mcp-prod --create-namespace
```

## 📊 Monitoring & Observability

### ServiceMonitor for Prometheus

```yaml
# deployments/kubernetes/servicemonitor.yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: models-mcp-metrics
  namespace: models-mcp
  labels:
    app: models-mcp-server
spec:
  selector:
    matchLabels:
      service: metrics
  endpoints:
  - port: metrics
    interval: 30s
    path: /metrics
```

### PodMonitor for Additional Metrics

```yaml
# deployments/kubernetes/podmonitor.yaml
apiVersion: monitoring.coreos.com/v1
kind: PodMonitor
metadata:
  name: models-mcp-pods
  namespace: models-mcp
spec:
  selector:
    matchLabels:
      app: models-mcp-server
  podMetricsEndpoints:
  - port: metrics
    path: /metrics
```

## 🔒 Security & RBAC

### ServiceAccount

```yaml
# deployments/kubernetes/rbac.yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: models-mcp-service-account
  namespace: models-mcp
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: models-mcp-role
  namespace: models-mcp
rules:
- apiGroups: [""]
  resources: ["configmaps", "secrets"]
  verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: models-mcp-role-binding
  namespace: models-mcp
subjects:
- kind: ServiceAccount
  name: models-mcp-service-account
  namespace: models-mcp
roleRef:
  kind: Role
  name: models-mcp-role
  apiGroup: rbac.authorization.k8s.io
```

### NetworkPolicy

```yaml
# deployments/kubernetes/network-policy.yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: models-mcp-network-policy
  namespace: models-mcp
spec:
  podSelector:
    matchLabels:
      app: models-mcp-server
  policyTypes:
  - Ingress
  - Egress
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          name: ingress-nginx
    - namespaceSelector:
        matchLabels:
          name: monitoring
    ports:
    - protocol: TCP
      port: 8080
    - protocol: TCP
      port: 9090
  egress:
  - to: []
    ports:
    - protocol: TCP
      port: 443  # HTTPS
    - protocol: TCP
      port: 53   # DNS
    - protocol: UDP
      port: 53   # DNS
```

## 🚀 Production Deployment Checklist

### Pre-deployment

- [ ] Container images built and pushed to registry
- [ ] Secrets created and properly encoded
- [ ] Resource quotas reviewed and approved
- [ ] Network policies configured
- [ ] SSL certificates obtained
- [ ] Monitoring stack deployed
- [ ] Backup strategy implemented

### Deployment

- [ ] Apply namespace and RBAC
- [ ] Create ConfigMaps and Secrets
- [ ] Deploy PersistentVolumeClaims
- [ ] Deploy main application
- [ ] Configure ingress and services
- [ ] Set up autoscaling
- [ ] Enable monitoring

### Post-deployment

- [ ] Verify health checks
- [ ] Test external connectivity
- [ ] Validate metrics collection
- [ ] Test scaling behavior
- [ ] Verify backup functionality
- [ ] Load test the deployment

## 🛠️ Troubleshooting

### Common Issues

1. **Pods not starting**
   ```bash
   kubectl describe pod <pod-name> -n models-mcp
   kubectl logs <pod-name> -n models-mcp
   ```

2. **Service connectivity issues**
   ```bash
   kubectl get endpoints -n models-mcp
   kubectl port-forward svc/models-mcp-service 8080:8080 -n models-mcp
   ```

3. **Ingress not working**
   ```bash
   kubectl describe ingress models-mcp-ingress -n models-mcp
   kubectl get certificate -n models-mcp
   ```

### Debugging Commands

```bash
# Get all resources
kubectl get all -n models-mcp

# Check events
kubectl get events -n models-mcp --sort-by='.lastTimestamp'

# Port forward for local access
kubectl port-forward deployment/models-mcp-server 8080:8080 -n models-mcp

# Execute commands in pod
kubectl exec -it deployment/models-mcp-server -n models-mcp -- /bin/sh

# View logs from all pods
kubectl logs -l app=models-mcp-server -n models-mcp --tail=100 -f
```

## 📚 Next Steps

- [Production Checklist](production.md)
- [Monitoring Setup](../monitoring/setup.md)
- [Security Configuration](../security/configuration.md)
- [Scaling Guide](../performance/scaling.md)

---

**Need help?** Check our [troubleshooting guide](../troubleshooting/kubernetes.md) or open an issue on GitHub.
