# 🚀 QUICK DEPLOYMENT GUIDE - Models MCP Server

## **ONE-COMMAND DEPLOYMENT** 🔥

### **🎯 Express Deployment (All-in-One)**
```bash
export DOMAIN_NAME="yourdomain.com"
export SSL_CERT_ARN="arn:aws:acm:us-west-2:account:certificate/cert-id"
./scripts/deploy-production.sh && ./scripts/load-test.sh
```

---

## **📋 STEP-BY-STEP COMMANDS**

### **1️⃣ AWS SETUP**
```bash
# Configure AWS
aws configure --profile models-mcp-prod
export AWS_PROFILE=models-mcp-prod

# Verify access
aws sts get-caller-identity

# Request SSL certificate
aws acm request-certificate \
  --domain-name "*.yourdomain.com" \
  --validation-method DNS

# Create secrets
aws secretsmanager create-secret \
  --name "models-mcp/grafana-admin" \
  --secret-string "secure-password-123"
```

### **2️⃣ INFRASTRUCTURE**
```bash
# Deploy Terraform
cd deployments/terraform
terraform init
terraform plan -var-file=production.tfvars
terraform apply -var-file=production.tfvars -auto-approve

# Configure kubectl
aws eks update-kubeconfig --region us-west-2 --name models-mcp-prod
kubectl cluster-info
```

### **3️⃣ APPLICATION**
```bash
# Set environment variables
export DOMAIN_NAME="yourdomain.com"
export SSL_CERT_ARN="arn:aws:acm:us-west-2:account:certificate/cert-id"

# Deploy application
./scripts/deploy-production.sh

# Verify deployment
kubectl get pods -A
kubectl get services -A
kubectl get ingress -A
```

### **4️⃣ VALIDATION**
```bash
# Health checks
curl https://api.yourdomain.com/health
curl https://api.yourdomain.com/api/v1/models

# WebSocket test
wscat -c wss://ws.yourdomain.com/ws/v1/canvas

# Load testing
./scripts/load-test.sh

# Full validation
./final-readiness-check.sh
```

### **5️⃣ MONITORING**
```bash
# Access Grafana
kubectl port-forward -n monitoring svc/prometheus-operator-grafana 3000:80
# Then: https://grafana.yourdomain.com (admin/secure-password-123)

# Check metrics
kubectl port-forward -n monitoring svc/prometheus-operated 9090:9090
# Then: http://localhost:9090
```

---

## **🔧 TROUBLESHOOTING COMMANDS**

### **Check Deployment Status**
```bash
# Pods status
kubectl get pods -A --sort-by=.metadata.creationTimestamp

# Logs
kubectl logs -n models-mcp deployment/models-api-server --tail=100
kubectl logs -n models-mcp deployment/models-mcp-server --tail=100

# Events
kubectl get events --sort-by=.metadata.creationTimestamp
```

### **Network Debugging**
```bash
# DNS resolution
nslookup api.yourdomain.com
dig api.yourdomain.com

# Load balancer
aws elbv2 describe-load-balancers
kubectl get ingress -A

# Certificate status
aws acm list-certificates --certificate-statuses ISSUED
```

### **Performance Monitoring**
```bash
# Resource usage
kubectl top nodes
kubectl top pods -A

# Application metrics
curl https://api.yourdomain.com/metrics
curl https://api.yourdomain.com/health

# Database connections
kubectl exec -it deployment/redis-master -- redis-cli ping
```

---

## **⚡ QUICK ROLLBACK**

### **If Something Goes Wrong**
```bash
# Rollback Kubernetes deployment
kubectl rollout undo deployment/models-api-server -n models-mcp
kubectl rollout undo deployment/models-mcp-server -n models-mcp

# Scale down
kubectl scale deployment models-api-server --replicas=0 -n models-mcp

# Check previous versions
kubectl rollout history deployment/models-api-server -n models-mcp
```

### **Emergency Stop**
```bash
# Stop all traffic
kubectl patch ingress models-mcp-ingress -n models-mcp -p '{"spec":{"rules":[]}}'

# Emergency maintenance page
kubectl create configmap maintenance-page --from-literal=index.html="<h1>Maintenance</h1>"
```

---

## **📊 HEALTH CHECK URLS**

### **Production Endpoints**
- **API Health**: `https://api.yourdomain.com/health`
- **Models List**: `https://api.yourdomain.com/api/v1/models`
- **Canvas WebSocket**: `wss://ws.yourdomain.com/ws/v1/canvas`
- **Metrics**: `https://api.yourdomain.com/metrics`
- **Grafana**: `https://grafana.yourdomain.com`
- **API Docs**: `https://api.yourdomain.com/docs`

### **Internal Services**
```bash
# Port forward for internal access
kubectl port-forward -n models-mcp svc/models-api-server 8080:8080
kubectl port-forward -n models-mcp svc/redis-master 6379:6379
kubectl port-forward -n models-mcp svc/qdrant 6333:6333
```

---

## **🎯 SUCCESS CRITERIA CHECKLIST**

- [ ] **API responds**: `curl https://api.yourdomain.com/health` returns 200
- [ ] **Models loaded**: `curl https://api.yourdomain.com/api/v1/models` returns model list
- [ ] **WebSocket works**: Connection to `wss://ws.yourdomain.com/ws/v1/canvas` successful
- [ ] **SSL valid**: Certificate valid and trusted
- [ ] **Load test passed**: Performance meets requirements
- [ ] **Monitoring active**: Grafana dashboards showing data
- [ ] **Alerts configured**: Alert manager receiving notifications

---

**🚀 Ready to deploy? Start with the one-command deployment above!**

*Quick Guide updated: July 30, 2025*
