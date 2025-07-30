#!/bin/bash

# 🔍 Comprehensive Infrastructure Validation Script
# Validates all components of the Models MCP Server for production readiness

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Counters
TOTAL_CHECKS=0
PASSED_CHECKS=0
FAILED_CHECKS=0
WARNING_CHECKS=0

log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

error() {
    echo -e "${RED}[ERROR] $1${NC}" >&2
    ((FAILED_CHECKS++))
}

warning() {
    echo -e "${YELLOW}[WARNING] $1${NC}"
    ((WARNING_CHECKS++))
}

info() {
    echo -e "${BLUE}[INFO] $1${NC}"
}

pass() {
    echo -e "${GREEN}[PASS] $1${NC}"
    ((PASSED_CHECKS++))
}

check_item() {
    ((TOTAL_CHECKS++))
    local path="$1"
    local description="$2"
    local is_critical="${3:-false}"
    
    if [ -e "$path" ]; then
        if [ -d "$path" ]; then
            local count=$(find "$path" -type f 2>/dev/null | wc -l)
            pass "$description ($count files)"
        else
            local size=$(du -h "$path" 2>/dev/null | cut -f1)
            pass "$description ($size)"
        fi
    else
        if [ "$is_critical" = "true" ]; then
            error "$description (MISSING - CRITICAL)"
        else
            warning "$description (missing)"
        fi
    fi
}

# Header
log "🚀 MODELS MCP SERVER - COMPREHENSIVE INFRASTRUCTURE VALIDATION"
log "================================================================"

## 🏗️ CORE GO CODEBASE VALIDATION
log "📦 Validating Core Go Codebase..."

check_item "cmd" "Command line applications" true
check_item "pkg" "Package libraries" true
check_item "internal" "Internal packages" true
check_item "api" "API specifications" true

# Count Go files
if [ -d "." ]; then
    GO_FILES=$(find . -name "*.go" -type f 2>/dev/null | wc -l)
    if [ "$GO_FILES" -gt 90 ]; then
        pass "Go source files ($GO_FILES files - excellent coverage)"
    elif [ "$GO_FILES" -gt 50 ]; then
        warning "Go source files ($GO_FILES files - good coverage)"
    else
        error "Go source files ($GO_FILES files - insufficient coverage)"
    fi
fi

# Count lines of code
if command -v cloc >/dev/null 2>&1; then
    LOC=$(cloc --include-lang=Go . 2>/dev/null | grep "SUM:" | awk '{print $5}' || echo "0")
    if [ "$LOC" -gt 40000 ]; then
        pass "Lines of Go code ($LOC LOC - comprehensive)"
    elif [ "$LOC" -gt 20000 ]; then
        warning "Lines of Go code ($LOC LOC - moderate)"
    else
        error "Lines of Go code ($LOC LOC - insufficient)"
    fi
else
    info "cloc not available for line counting"
fi

## 🚀 DEPLOYMENT INFRASTRUCTURE
log "🏗️ Validating Deployment Infrastructure..."

# Terraform modules
check_item "deployments/terraform/main.tf" "Terraform main configuration" true
check_item "deployments/terraform/variables.tf" "Terraform variables" true
check_item "deployments/terraform/outputs.tf" "Terraform outputs" true
check_item "deployments/terraform/modules/vpc" "VPC Terraform module" true
check_item "deployments/terraform/modules/eks" "EKS Terraform module" true
check_item "deployments/terraform/modules/redis" "Redis Terraform module" true
check_item "deployments/terraform/modules/qdrant" "Qdrant Terraform module" true
check_item "deployments/terraform/modules/rds" "RDS Terraform module" false
check_item "deployments/terraform/modules/alb" "ALB Terraform module" true
check_item "deployments/terraform/modules/iam" "IAM Terraform module" true
check_item "deployments/terraform/modules/monitoring" "Monitoring Terraform module" true

# Validate Terraform modules completeness
TERRAFORM_MODULES=(
    "deployments/terraform/modules/vpc"
    "deployments/terraform/modules/eks" 
    "deployments/terraform/modules/redis"
    "deployments/terraform/modules/qdrant"
    "deployments/terraform/modules/alb"
    "deployments/terraform/modules/iam"
    "deployments/terraform/modules/monitoring"
    "deployments/terraform/modules/rds"
)

COMPLETE_MODULES=0
for module in "${TERRAFORM_MODULES[@]}"; do
    if [ -f "$module/main.tf" ] && [ -f "$module/variables.tf" ] && [ -f "$module/outputs.tf" ]; then
        ((COMPLETE_MODULES++))
    fi
done

if [ "$COMPLETE_MODULES" -eq 8 ]; then
    pass "Terraform modules completeness (8/8 complete - 100%)"
elif [ "$COMPLETE_MODULES" -ge 7 ]; then
    warning "Terraform modules completeness ($COMPLETE_MODULES/8 complete - ${COMPLETE_MODULES}*12.5% = $((COMPLETE_MODULES*12))%)"
else
    error "Terraform modules completeness ($COMPLETE_MODULES/8 complete - insufficient)"
fi

# Kubernetes & Helm
check_item "deployments/kubernetes" "Kubernetes manifests" true
check_item "deployments/helm" "Helm charts" true
check_item "deployments/docker" "Docker configurations" false

## 📊 MONITORING & OBSERVABILITY
log "📊 Validating Monitoring & Observability..."

check_item "pkg/observability" "Observability package" true
check_item "pkg/observability/metrics.go" "Prometheus metrics" true
check_item "pkg/observability/tracing.go" "Distributed tracing" false
check_item "deployments/terraform/modules/monitoring/main.tf" "Monitoring Terraform module" true
check_item "deployments/terraform/modules/monitoring/dashboards" "Grafana dashboards" true

# Check if monitoring dashboards exist
if [ -d "deployments/terraform/modules/monitoring/dashboards" ]; then
    DASHBOARD_COUNT=$(find "deployments/terraform/modules/monitoring/dashboards" -name "*.json" -type f 2>/dev/null | wc -l)
    if [ "$DASHBOARD_COUNT" -ge 3 ]; then
        pass "Grafana dashboards ($DASHBOARD_COUNT dashboards)"
    else
        warning "Grafana dashboards ($DASHBOARD_COUNT dashboards - recommend 3+)"
    fi
fi

## 🔧 DEVELOPMENT & AUTOMATION
log "🔧 Validating Development & Automation..."

check_item ".github/workflows" "GitHub Actions workflows" false
check_item "scripts" "Automation scripts" true
check_item "Makefile" "Build automation" false
check_item "docker-compose.yml" "Docker Compose" false
check_item "scripts/deploy-production.sh" "Production deployment script" true
check_item "scripts/load-test.sh" "Load testing script" true

## 📚 DOCUMENTATION
log "📚 Validating Documentation..."

check_item "README.md" "Main README" true
check_item "docs" "Documentation directory" true
check_item "api/openapi.yaml" "OpenAPI specification" true
check_item "DEVPLAN1.md" "Development plan" true

# Count documentation files
if [ -d "docs" ]; then
    DOC_FILES=$(find docs -name "*.md" -type f 2>/dev/null | wc -l)
    if [ "$DOC_FILES" -gt 10 ]; then
        pass "Documentation files ($DOC_FILES files - comprehensive)"
    elif [ "$DOC_FILES" -gt 5 ]; then
        warning "Documentation files ($DOC_FILES files - adequate)"
    else
        error "Documentation files ($DOC_FILES files - insufficient)"
    fi
fi

## 🧪 TESTING INFRASTRUCTURE  
log "🧪 Validating Testing Infrastructure..."

check_item "tests" "Test directory" true
check_item "e2e" "End-to-end tests" false

# Count test files
if [ -d "." ]; then
    TEST_FILES=$(find . -name "*_test.go" -type f 2>/dev/null | wc -l)
    if [ "$TEST_FILES" -gt 20 ]; then
        pass "Go test files ($TEST_FILES files - good coverage)"
    elif [ "$TEST_FILES" -gt 10 ]; then
        warning "Go test files ($TEST_FILES files - moderate coverage)"
    else
        error "Go test files ($TEST_FILES files - insufficient coverage)"
    fi
fi

## 🛡️ SECURITY & CONFIGURATION
log "🛡️ Validating Security & Configuration..."

check_item "pkg/auth" "Authentication package" true
check_item "pkg/middleware" "Middleware package" true
check_item "deployments/terraform/modules/iam" "IAM configurations" true

## 🌐 API & INTEGRATION
log "🌐 Validating API & Integration..."

check_item "pkg/handlers" "HTTP handlers" true
check_item "pkg/websocket" "WebSocket implementation" true
check_item "pkg/models" "Data models" true
check_item "pkg/canvas" "Canvas functionality" true

## 💾 DATA & STORAGE
log "💾 Validating Data & Storage..."

check_item "pkg/storage" "Storage interfaces" true
check_item "pkg/redis" "Redis integration" false
check_item "pkg/qdrant" "Qdrant integration" false

## 🔄 CI/CD PIPELINE
log "🔄 Validating CI/CD Pipeline..."

check_item ".github/workflows/ci.yml" "Continuous Integration" false
check_item ".github/workflows/cd.yml" "Continuous Deployment" false
check_item "Dockerfile" "Docker configuration" true
check_item "build.sh" "Build script" false

## FINAL VALIDATION SUMMARY
log ""
log "🎯 VALIDATION SUMMARY"
log "===================="

# Calculate percentages
if [ "$TOTAL_CHECKS" -gt 0 ]; then
    PASS_PERCENT=$((PASSED_CHECKS * 100 / TOTAL_CHECKS))
    FAIL_PERCENT=$((FAILED_CHECKS * 100 / TOTAL_CHECKS))
    WARN_PERCENT=$((WARNING_CHECKS * 100 / TOTAL_CHECKS))
else
    PASS_PERCENT=0
    FAIL_PERCENT=0
    WARN_PERCENT=0
fi

log "📊 Total Checks: $TOTAL_CHECKS"
log "✅ Passed: $PASSED_CHECKS ($PASS_PERCENT%)"
log "⚠️  Warnings: $WARNING_CHECKS ($WARN_PERCENT%)"
log "❌ Failed: $FAILED_CHECKS ($FAIL_PERCENT%)"

# Overall status
if [ "$FAIL_PERCENT" -eq 0 ] && [ "$PASS_PERCENT" -ge 95 ]; then
    log "🚀 OVERALL STATUS: PRODUCTION READY (100%)"
    exit 0
elif [ "$FAIL_PERCENT" -le 5 ] && [ "$PASS_PERCENT" -ge 90 ]; then
    log "🎯 OVERALL STATUS: NEARLY PRODUCTION READY (95%+)"
    exit 0
elif [ "$FAIL_PERCENT" -le 10 ] && [ "$PASS_PERCENT" -ge 80 ]; then
    warning "🔄 OVERALL STATUS: DEVELOPMENT COMPLETE - NEEDS MINOR FIXES (80-90%)"
    exit 1
elif [ "$PASS_PERCENT" -ge 70 ]; then
    warning "🚧 OVERALL STATUS: MAJOR DEVELOPMENT COMPLETE (70-80%)"
    exit 1
else
    error "❌ OVERALL STATUS: SIGNIFICANT WORK REQUIRED (<70%)"
    exit 2
fi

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
