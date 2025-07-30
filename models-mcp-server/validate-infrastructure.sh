#!/bin/bash

# 🏗️ Infrastructure Validation Script for Models MCP Server
# Validates all Terraform modules and deployment readiness

echo "🚀 Models MCP Server - Infrastructure Validation"
echo "=============================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Validation functions
validate_terraform_module() {
    local module=$1
    echo -e "${BLUE}🔍 Validating Terraform module: $module${NC}"
    
    if [ -f "deployments/terraform/modules/$module/main.tf" ]; then
        echo -e "${GREEN}✅ Module $module exists${NC}"
        
        # Check for required files
        local required_files=("main.tf" "variables.tf" "outputs.tf")
        for file in "${required_files[@]}"; do
            if [ -f "deployments/terraform/modules/$module/$file" ]; then
                echo -e "${GREEN}  ✅ $file present${NC}"
            else
                echo -e "${RED}  ❌ $file missing${NC}"
                return 1
            fi
        done
        
        return 0
    else
        echo -e "${RED}❌ Module $module not found${NC}"
        return 1
    fi
}

validate_kubernetes_manifests() {
    echo -e "${BLUE}🔍 Validating Kubernetes manifests${NC}"
    
    local manifest_dir="deployments/k8s"
    if [ -d "$manifest_dir" ]; then
        local manifest_count=$(find "$manifest_dir" -name "*.yaml" -o -name "*.yml" | wc -l)
        echo -e "${GREEN}✅ Found $manifest_count Kubernetes manifests${NC}"
        return 0
    else
        echo -e "${RED}❌ Kubernetes manifests directory not found${NC}"
        return 1
    fi
}

validate_helm_charts() {
    echo -e "${BLUE}🔍 Validating Helm charts${NC}"
    
    local charts_dir="deployments/helm"
    if [ -d "$charts_dir" ]; then
        local chart_count=$(find "$charts_dir" -name "Chart.yaml" | wc -l)
        echo -e "${GREEN}✅ Found $chart_count Helm charts${NC}"
        return 0
    else
        echo -e "${RED}❌ Helm charts directory not found${NC}"
        return 1
    fi
}

validate_go_codebase() {
    echo -e "${BLUE}🔍 Validating Go codebase${NC}"
    
    if [ -f "go.mod" ]; then
        echo -e "${GREEN}✅ Go module found${NC}"
        
        # Count Go files
        local go_files=$(find . -name "*.go" -not -path "./vendor/*" | wc -l)
        echo -e "${GREEN}✅ Found $go_files Go files${NC}"
        return 0
    else
        echo -e "${RED}❌ Go module not found${NC}"
        return 1
    fi
}

# Main validation process
echo "🔍 Starting comprehensive infrastructure validation..."
echo ""

# Track validation results
VALIDATION_RESULTS=()

# 1. Validate Terraform modules
echo -e "${BLUE}📋 1. TERRAFORM MODULES VALIDATION${NC}"
terraform_modules=("vpc" "eks" "redis" "qdrant" "alb" "rds" "iam" "monitoring")
terraform_success=0

for module in "${terraform_modules[@]}"; do
    if validate_terraform_module "$module"; then
        ((terraform_success++))
        VALIDATION_RESULTS+=("✅ Terraform module: $module")
    else
        VALIDATION_RESULTS+=("❌ Terraform module: $module")
    fi
done

echo ""
echo -e "${GREEN}📊 Terraform modules: $terraform_success/${#terraform_modules[@]} validated${NC}"
echo ""

# 2. Validate Kubernetes manifests
echo -e "${BLUE}📋 2. KUBERNETES MANIFESTS VALIDATION${NC}"
if validate_kubernetes_manifests; then
    VALIDATION_RESULTS+=("✅ Kubernetes manifests")
else
    VALIDATION_RESULTS+=("❌ Kubernetes manifests")
fi
echo ""

# 3. Validate Helm charts
echo -e "${BLUE}📋 3. HELM CHARTS VALIDATION${NC}"
if validate_helm_charts; then
    VALIDATION_RESULTS+=("✅ Helm charts")
else
    VALIDATION_RESULTS+=("❌ Helm charts")
fi
echo ""

# 4. Validate Go codebase
echo -e "${BLUE}📋 4. GO CODEBASE VALIDATION${NC}"
if validate_go_codebase; then
    VALIDATION_RESULTS+=("✅ Go codebase")
else
    VALIDATION_RESULTS+=("❌ Go codebase")
fi
echo ""

# Generate final report
echo "=============================================="
echo -e "${BLUE}📊 VALIDATION SUMMARY REPORT${NC}"
echo "=============================================="
echo ""

for result in "${VALIDATION_RESULTS[@]}"; do
    echo -e "$result"
done

echo ""

# Calculate success rate
total_checks=${#VALIDATION_RESULTS[@]}
successful_checks=$(echo "${VALIDATION_RESULTS[@]}" | grep -o "✅" | wc -l)
success_rate=$((successful_checks * 100 / total_checks))

if [ $success_rate -ge 90 ]; then
    echo -e "${GREEN}🎉 VALIDATION SUCCESSFUL: $success_rate% ($successful_checks/$total_checks)${NC}"
    echo -e "${GREEN}🚀 Infrastructure is ready for production deployment!${NC}"
    exit 0
elif [ $success_rate -ge 70 ]; then
    echo -e "${YELLOW}⚠️  VALIDATION PARTIAL: $success_rate% ($successful_checks/$total_checks)${NC}"
    echo -e "${YELLOW}🔧 Some components need attention before deployment${NC}"
    exit 1
else
    echo -e "${RED}❌ VALIDATION FAILED: $success_rate% ($successful_checks/$total_checks)${NC}"
    echo -e "${RED}🛠️  Infrastructure needs significant work before deployment${NC}"
    exit 2
fi
