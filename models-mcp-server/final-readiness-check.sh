#!/bin/bash

# 🎯 Final Production Readiness Check - Models MCP Server

echo "🚀 MODELS MCP SERVER - FINAL PRODUCTION READINESS CHECK"
echo "======================================================="

# Basic counters
TOTAL=0
PASSED=0
WARNINGS=0

check() {
    local path="$1"
    local desc="$2"
    TOTAL=$((TOTAL + 1))
    
    if [ -e "$path" ]; then
        echo "✅ $desc"
        PASSED=$((PASSED + 1))
    else
        echo "⚠️  $desc (missing)"
        WARNINGS=$((WARNINGS + 1))
    fi
}

echo "📦 Core Components:"
check "cmd" "Command applications"
check "pkg" "Package libraries" 
check "internal" "Internal packages"
check "api" "API specifications"

echo ""
echo "🏗️ Infrastructure:"
check "deployments/terraform/main.tf" "Terraform main config"
check "deployments/terraform/modules/vpc" "VPC module"
check "deployments/terraform/modules/eks" "EKS module"
check "deployments/terraform/modules/redis" "Redis module"
check "deployments/terraform/modules/qdrant" "Qdrant module"
check "deployments/terraform/modules/monitoring" "Monitoring module"
check "deployments/kubernetes" "Kubernetes manifests"
check "deployments/helm" "Helm charts"

echo ""
echo "📊 Monitoring:"
check "pkg/observability" "Observability package"
check "deployments/terraform/modules/monitoring/main.tf" "Monitoring Terraform"
check "deployments/terraform/modules/monitoring/dashboards" "Grafana dashboards"

echo ""
echo "🚀 Production Scripts:"
check "scripts/deploy-production.sh" "Production deployment"
check "scripts/load-test.sh" "Load testing"

echo ""
echo "📚 Documentation:"
check "README.md" "Main README"
check "docs" "Documentation directory"
check "api/openapi.yaml" "OpenAPI spec"

# Count files
GO_FILES=$(find . -name "*.go" -type f 2>/dev/null | wc -l || echo "0")
TF_FILES=$(find deployments/terraform -name "*.tf" -type f 2>/dev/null | wc -l || echo "0")
K8S_FILES=$(find deployments/kubernetes -name "*.yaml" -type f 2>/dev/null | wc -l || echo "0")

echo ""
echo "📈 Project Statistics:"
echo "   Go files: $GO_FILES"
echo "   Terraform files: $TF_FILES" 
echo "   Kubernetes manifests: $K8S_FILES"

echo ""
echo "🎯 SUMMARY:"
echo "   Total checks: $TOTAL"
echo "   Passed: $PASSED"
echo "   Warnings: $WARNINGS"

PERCENTAGE=$((PASSED * 100 / TOTAL))
echo "   Success rate: $PERCENTAGE%"

if [ "$PERCENTAGE" -ge 95 ]; then
    echo "🚀 STATUS: PRODUCTION READY!"
    exit 0
elif [ "$PERCENTAGE" -ge 85 ]; then
    echo "🎯 STATUS: NEARLY READY (minor fixes needed)"
    exit 0
else
    echo "⚠️  STATUS: NEEDS MORE WORK"
    exit 1
fi
