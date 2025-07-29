package config

import (
	"fmt"
	"regexp"
	"time"

	"github.com/go-playground/validator/v10"
)

// ConfigValidator validates multimodal system configurations
type ConfigValidator struct {
	validator *validator.Validate
	rules     map[string]ValidationRule
}

// ValidationError represents a configuration validation error
type ValidationError struct {
	Field   string `json:"field"`
	Value   string `json:"value"`
	Tag     string `json:"tag"`
	Message string `json:"message"`
}

// ValidationResult represents validation results
type ValidationResult struct {
	Valid    bool               `json:"valid"`
	Errors   []*ValidationError `json:"errors,omitempty"`
	Warnings []*ValidationError `json:"warnings,omitempty"`
}

// DependencyCheck represents a dependency validation check
type DependencyCheck struct {
	Name        string                  `json:"name"`
	Type        string                  `json:"type"`
	Required    []string                `json:"required"`
	Conflicting []string                `json:"conflicting"`
	Conditional []ConditionalDependency `json:"conditional,omitempty"`
}

// ConditionalDependency represents conditional dependency requirements
type ConditionalDependency struct {
	Condition string   `json:"condition"`
	Required  []string `json:"required"`
	Message   string   `json:"message,omitempty"`
}

// CostValidation represents cost validation rules
type CostValidation struct {
	MaxDailyCost   float64 `json:"max_daily_cost,omitempty"`
	MaxMonthlyCost float64 `json:"max_monthly_cost,omitempty"`
	WarnThreshold  float64 `json:"warn_threshold,omitempty"`
	Currency       string  `json:"currency,omitempty"`
}

// PerformanceValidation represents performance validation rules
type PerformanceValidation struct {
	MaxLatency           time.Duration `json:"max_latency,omitempty"`
	MinThroughput        float64       `json:"min_throughput,omitempty"`
	MaxMemoryUsage       string        `json:"max_memory_usage,omitempty"`
	MaxCPUUsage          string        `json:"max_cpu_usage,omitempty"`
	RequiredCapabilities []string      `json:"required_capabilities,omitempty"`
}

// SecurityValidation represents security validation rules
type SecurityValidation struct {
	RequireAuthentication bool     `json:"require_authentication"`
	RequireEncryption     bool     `json:"require_encryption"`
	AllowedProviders      []string `json:"allowed_providers,omitempty"`
	BlockedProviders      []string `json:"blocked_providers,omitempty"`
	MaxTokenSize          int      `json:"max_token_size,omitempty"`
}

// NewConfigValidator creates a new configuration validator
func NewConfigValidator() *ConfigValidator {
	v := validator.New()

	// Register custom validators
	v.RegisterValidation("model_provider", validateModelProvider)
	v.RegisterValidation("pipeline_step_type", validatePipelineStepType)
	v.RegisterValidation("selection_strategy", validateSelectionStrategy)
	v.RegisterValidation("modality_type", validateModalityType)
	v.RegisterValidation("resource_spec", validateResourceSpec)

	cv := &ConfigValidator{
		validator: v,
		rules:     make(map[string]ValidationRule),
	}

	// Add default validation rules
	cv.addDefaultRules()

	return cv
}

// Validate validates a configuration
func (cv *ConfigValidator) Validate(config *MultimodalSystemConfig) error {
	result := cv.ValidateDetailed(config)
	if !result.Valid {
		return fmt.Errorf("configuration validation failed: %d errors", len(result.Errors))
	}
	return nil
}

// ValidateDetailed performs detailed validation and returns comprehensive results
func (cv *ConfigValidator) ValidateDetailed(config *MultimodalSystemConfig) *ValidationResult {
	result := &ValidationResult{
		Valid:    true,
		Errors:   make([]*ValidationError, 0),
		Warnings: make([]*ValidationError, 0),
	}

	// Basic struct validation
	if err := cv.validator.Struct(config); err != nil {
		if validationErrors, ok := err.(validator.ValidationErrors); ok {
			for _, fieldError := range validationErrors {
				result.Errors = append(result.Errors, &ValidationError{
					Field:   fieldError.Field(),
					Value:   fmt.Sprintf("%v", fieldError.Value()),
					Tag:     fieldError.Tag(),
					Message: cv.getErrorMessage(fieldError),
				})
			}
		}
	}

	// Custom validation rules
	cv.validateModelConfiguration(config, result)
	cv.validatePipelineConfiguration(config, result)
	cv.validateMultimodalConfiguration(config, result)
	cv.validatePerformanceConfiguration(config, result)
	cv.validateSecurityConfiguration(config, result)
	cv.validateDependencies(config, result)
	cv.validateCostConstraints(config, result)
	cv.validateResourceConstraints(config, result)

	result.Valid = len(result.Errors) == 0

	return result
}

// ValidateSchema validates configuration against a specific schema version
func (cv *ConfigValidator) ValidateSchema(config *MultimodalSystemConfig, schemaVersion ConfigVersion) error {
	// Schema-specific validations based on version
	switch schemaVersion {
	case ConfigV1:
		return cv.validateV1Schema(config)
	case ConfigV2:
		return cv.validateV2Schema(config)
	default:
		return fmt.Errorf("unsupported schema version: %s", schemaVersion)
	}
}

// ValidateCost validates cost constraints
func (cv *ConfigValidator) ValidateCost(config *MultimodalSystemConfig, usage map[string]interface{}) (*CostValidation, error) {
	// Implementation for cost validation
	costValidation := &CostValidation{
		MaxDailyCost:   1000.0,  // $1000/day default limit
		MaxMonthlyCost: 10000.0, // $10000/month default limit
		WarnThreshold:  0.8,     // Warn at 80% of limit
		Currency:       "USD",
	}

	// Validate against cost rules
	if config.Cost.Tracking.Enabled {
		// Check budget constraints
		for _, budget := range config.Cost.Budgets {
			if budget.Amount > costValidation.MaxDailyCost && budget.Period == "daily" {
				return nil, fmt.Errorf("daily budget exceeds maximum allowed: %.2f > %.2f",
					budget.Amount, costValidation.MaxDailyCost)
			}
			if budget.Amount > costValidation.MaxMonthlyCost && budget.Period == "monthly" {
				return nil, fmt.Errorf("monthly budget exceeds maximum allowed: %.2f > %.2f",
					budget.Amount, costValidation.MaxMonthlyCost)
			}
		}
	}

	return costValidation, nil
}

// ValidatePerformance validates performance constraints
func (cv *ConfigValidator) ValidatePerformance(config *MultimodalSystemConfig) (*PerformanceValidation, error) {
	perfValidation := &PerformanceValidation{
		MaxLatency:           5 * time.Second,
		MinThroughput:        10.0, // requests/minute
		MaxMemoryUsage:       "8Gi",
		MaxCPUUsage:          "4",
		RequiredCapabilities: []string{},
	}

	// Validate performance constraints
	if config.Performance.Monitoring.Enabled {
		for _, alert := range config.Performance.Monitoring.Alerts {
			if alert.Metric == "latency" && alert.Threshold > float64(perfValidation.MaxLatency.Milliseconds()) {
				return nil, fmt.Errorf("latency threshold exceeds maximum: %.2f > %.2f ms",
					alert.Threshold, float64(perfValidation.MaxLatency.Milliseconds()))
			}
		}
	}

	return perfValidation, nil
}

// ValidateSecurity validates security constraints
func (cv *ConfigValidator) ValidateSecurity(config *MultimodalSystemConfig) (*SecurityValidation, error) {
	secValidation := &SecurityValidation{
		RequireAuthentication: true,
		RequireEncryption:     true,
		AllowedProviders:      []string{"github", "openai", "anthropic", "meta", "mistral", "cohere", "ai21"},
		BlockedProviders:      []string{},
		MaxTokenSize:          32768,
	}

	// Validate security requirements
	if secValidation.RequireAuthentication && !config.Security.Authentication.Enabled {
		return nil, fmt.Errorf("authentication is required but not enabled")
	}

	if secValidation.RequireEncryption && !config.Security.Encryption.Enabled {
		return nil, fmt.Errorf("encryption is required but not enabled")
	}

	// Validate model provider restrictions
	if len(secValidation.AllowedProviders) > 0 {
		if !cv.isProviderAllowed(config.Models.Primary.Provider, secValidation.AllowedProviders) {
			return nil, fmt.Errorf("model provider not allowed: %s", config.Models.Primary.Provider)
		}
	}

	// Validate token size limits
	if config.Models.Primary.MaxTokens > secValidation.MaxTokenSize {
		return nil, fmt.Errorf("token size exceeds maximum: %d > %d",
			config.Models.Primary.MaxTokens, secValidation.MaxTokenSize)
	}

	return secValidation, nil
}

// AddRule adds a custom validation rule
func (cv *ConfigValidator) AddRule(name string, rule ValidationRule) {
	cv.rules[name] = rule
}

// RemoveRule removes a validation rule
func (cv *ConfigValidator) RemoveRule(name string) {
	delete(cv.rules, name)
}

// GetRules returns all validation rules
func (cv *ConfigValidator) GetRules() map[string]ValidationRule {
	return cv.rules
}

// Private helper methods

func (cv *ConfigValidator) validateModelConfiguration(config *MultimodalSystemConfig, result *ValidationResult) {
	// Validate primary model
	if config.Models.Primary.Provider == "" {
		result.Errors = append(result.Errors, &ValidationError{
			Field:   "Models.Primary.Provider",
			Message: "Primary model provider is required",
		})
	}

	if config.Models.Primary.Model == "" {
		result.Errors = append(result.Errors, &ValidationError{
			Field:   "Models.Primary.Model",
			Message: "Primary model name is required",
		})
	}

	// Validate fallback models
	for i, fallback := range config.Models.Fallback {
		if fallback.Provider == "" {
			result.Errors = append(result.Errors, &ValidationError{
				Field:   fmt.Sprintf("Models.Fallback[%d].Provider", i),
				Message: "Fallback model provider is required",
			})
		}
		if fallback.Model == "" {
			result.Errors = append(result.Errors, &ValidationError{
				Field:   fmt.Sprintf("Models.Fallback[%d].Model", i),
				Message: "Fallback model name is required",
			})
		}
	}

	// Validate selection strategy
	if config.Models.Selection.Type == "" {
		result.Errors = append(result.Errors, &ValidationError{
			Field:   "Models.Selection.Type",
			Message: "Model selection strategy is required",
		})
	}

	// Validate custom selection criteria
	if config.Models.Selection.Type == "custom" && len(config.Models.Selection.Custom) == 0 {
		result.Warnings = append(result.Warnings, &ValidationError{
			Field:   "Models.Selection.Custom",
			Message: "Custom selection strategy should define custom criteria",
		})
	}
}

func (cv *ConfigValidator) validatePipelineConfiguration(config *MultimodalSystemConfig, result *ValidationResult) {
	if len(config.Pipeline.Steps) == 0 {
		result.Errors = append(result.Errors, &ValidationError{
			Field:   "Pipeline.Steps",
			Message: "Pipeline must have at least one step",
		})
		return
	}

	stepIDs := make(map[string]bool)

	// First pass: collect all step IDs
	for _, step := range config.Pipeline.Steps {
		if step.ID == "" {
			result.Errors = append(result.Errors, &ValidationError{
				Field:   "Pipeline.Steps[].ID",
				Message: "Pipeline step ID is required",
			})
			continue
		}

		if stepIDs[step.ID] {
			result.Errors = append(result.Errors, &ValidationError{
				Field:   fmt.Sprintf("Pipeline.Steps[%s]", step.ID),
				Message: fmt.Sprintf("Duplicate step ID: %s", step.ID),
			})
		}
		stepIDs[step.ID] = true
	}

	// Second pass: validate dependencies
	for _, step := range config.Pipeline.Steps {
		for _, dep := range step.Dependencies {
			if !stepIDs[dep] {
				result.Errors = append(result.Errors, &ValidationError{
					Field:   fmt.Sprintf("Pipeline.Steps[%s].Dependencies", step.ID),
					Message: fmt.Sprintf("Invalid dependency: %s", dep),
				})
			}

			// Check for circular dependencies (simplified check)
			if dep == step.ID {
				result.Errors = append(result.Errors, &ValidationError{
					Field:   fmt.Sprintf("Pipeline.Steps[%s].Dependencies", step.ID),
					Message: "Step cannot depend on itself",
				})
			}
		}
	}

	// Validate step types
	validStepTypes := map[string]bool{
		"model_inference": true,
		"data_transform":  true,
		"validation":      true,
		"aggregation":     true,
		"custom":          true,
	}

	for _, step := range config.Pipeline.Steps {
		if !validStepTypes[step.Type] {
			result.Errors = append(result.Errors, &ValidationError{
				Field:   fmt.Sprintf("Pipeline.Steps[%s].Type", step.ID),
				Message: fmt.Sprintf("Invalid step type: %s", step.Type),
			})
		}
	}
}

func (cv *ConfigValidator) validateMultimodalConfiguration(config *MultimodalSystemConfig, result *ValidationResult) {
	if len(config.Multimodal.Modes) == 0 {
		result.Warnings = append(result.Warnings, &ValidationError{
			Field:   "Multimodal.Modes",
			Message: "No modalities configured - this may limit functionality",
		})
		return
	}

	validModalities := map[string]bool{
		"text":       true,
		"image":      true,
		"audio":      true,
		"video":      true,
		"code":       true,
		"structured": true,
	}

	for i, mode := range config.Multimodal.Modes {
		if !validModalities[mode.Type] {
			result.Errors = append(result.Errors, &ValidationError{
				Field:   fmt.Sprintf("Multimodal.Modes[%d].Type", i),
				Message: fmt.Sprintf("Invalid modality type: %s", mode.Type),
			})
		}
	}

	// Validate fusion strategy
	if config.Multimodal.Fusion.Type != "" {
		validFusionTypes := map[string]bool{
			"early":           true,
			"late":            true,
			"hybrid":          true,
			"attention_based": true,
		}

		if !validFusionTypes[config.Multimodal.Fusion.Type] {
			result.Errors = append(result.Errors, &ValidationError{
				Field:   "Multimodal.Fusion.Type",
				Message: fmt.Sprintf("Invalid fusion strategy: %s", config.Multimodal.Fusion.Type),
			})
		}
	}
}

func (cv *ConfigValidator) validatePerformanceConfiguration(config *MultimodalSystemConfig, result *ValidationResult) {
	// Validate caching configuration
	if config.Performance.Caching.Enabled {
		validStrategies := map[string]bool{
			"lru":  true,
			"lfu":  true,
			"fifo": true,
			"ttl":  true,
		}

		if !validStrategies[config.Performance.Caching.Strategy] {
			result.Errors = append(result.Errors, &ValidationError{
				Field:   "Performance.Caching.Strategy",
				Message: fmt.Sprintf("Invalid caching strategy: %s", config.Performance.Caching.Strategy),
			})
		}

		if config.Performance.Caching.TTL <= 0 {
			result.Warnings = append(result.Warnings, &ValidationError{
				Field:   "Performance.Caching.TTL",
				Message: "TTL should be greater than 0 for effective caching",
			})
		}
	}

	// Validate scaling configuration
	if config.Performance.Scaling.Enabled {
		if config.Performance.Scaling.Limits.MinInstances >= config.Performance.Scaling.Limits.MaxInstances {
			result.Errors = append(result.Errors, &ValidationError{
				Field:   "Performance.Scaling.Limits",
				Message: "MinInstances must be less than MaxInstances",
			})
		}
	}
}

func (cv *ConfigValidator) validateSecurityConfiguration(config *MultimodalSystemConfig, result *ValidationResult) {
	// Validate authentication configuration
	if config.Security.Authentication.Enabled {
		if len(config.Security.Authentication.Methods) == 0 {
			result.Warnings = append(result.Warnings, &ValidationError{
				Field:   "Security.Authentication.Methods",
				Message: "No authentication methods specified",
			})
		}
	}

	// Validate encryption configuration
	if config.Security.Encryption.Enabled {
		if config.Security.Encryption.Algorithm == "" {
			result.Warnings = append(result.Warnings, &ValidationError{
				Field:   "Security.Encryption.Algorithm",
				Message: "Encryption algorithm not specified",
			})
		}
	}

	// Validate rate limiting
	if config.Security.RateLimit.Enabled {
		if config.Security.RateLimit.Global.Requests <= 0 {
			result.Errors = append(result.Errors, &ValidationError{
				Field:   "Security.RateLimit.Global.Requests",
				Message: "Global rate limit requests must be greater than 0",
			})
		}
	}
}

func (cv *ConfigValidator) validateDependencies(config *MultimodalSystemConfig, result *ValidationResult) {
	// Check model-pipeline compatibility
	if len(config.Pipeline.Steps) > 0 {
		hasModelStep := false
		for _, step := range config.Pipeline.Steps {
			if step.Type == "model_inference" {
				hasModelStep = true
				break
			}
		}

		if !hasModelStep {
			result.Warnings = append(result.Warnings, &ValidationError{
				Field:   "Pipeline.Steps",
				Message: "Pipeline has no model inference steps",
			})
		}
	}

	// Check multimodal-model compatibility
	if len(config.Multimodal.Modes) > 1 {
		// Check if primary model supports multimodal
		if !cv.supportsMultimodal(config.Models.Primary) {
			result.Warnings = append(result.Warnings, &ValidationError{
				Field:   "Models.Primary",
				Message: "Primary model may not support multimodal processing",
			})
		}
	}
}

func (cv *ConfigValidator) validateCostConstraints(config *MultimodalSystemConfig, result *ValidationResult) {
	if config.Cost.Tracking.Enabled {
		// Validate budgets
		for i, budget := range config.Cost.Budgets {
			if budget.Amount <= 0 {
				result.Errors = append(result.Errors, &ValidationError{
					Field:   fmt.Sprintf("Cost.Budgets[%d].Amount", i),
					Message: "Budget amount must be greater than 0",
				})
			}

			if budget.Period == "" {
				result.Errors = append(result.Errors, &ValidationError{
					Field:   fmt.Sprintf("Cost.Budgets[%d].Period", i),
					Message: "Budget period is required",
				})
			}
		}
	}
}

func (cv *ConfigValidator) validateResourceConstraints(config *MultimodalSystemConfig, result *ValidationResult) {
	// Validate resource limits
	if config.Resource.Limits.CPU != "" {
		if !cv.isValidResourceSpec(config.Resource.Limits.CPU, "cpu") {
			result.Errors = append(result.Errors, &ValidationError{
				Field:   "Resource.Limits.CPU",
				Message: "Invalid CPU resource specification",
			})
		}
	}

	if config.Resource.Limits.Memory != "" {
		if !cv.isValidResourceSpec(config.Resource.Limits.Memory, "memory") {
			result.Errors = append(result.Errors, &ValidationError{
				Field:   "Resource.Limits.Memory",
				Message: "Invalid memory resource specification",
			})
		}
	}
}

func (cv *ConfigValidator) validateV1Schema(config *MultimodalSystemConfig) error {
	// V1 specific validations
	if config.Version != ConfigV1 {
		return fmt.Errorf("configuration version mismatch: expected %s, got %s", ConfigV1, config.Version)
	}

	// V1 doesn't support certain features
	if len(config.Multimodal.Modes) > 0 && config.Multimodal.Fusion.Type == "attention_based" {
		return fmt.Errorf("attention-based fusion not supported in v1")
	}

	return nil
}

func (cv *ConfigValidator) validateV2Schema(config *MultimodalSystemConfig) error {
	// V2 specific validations
	if config.Version != ConfigV2 {
		return fmt.Errorf("configuration version mismatch: expected %s, got %s", ConfigV2, config.Version)
	}

	// V2 requires certain features
	if !config.Security.Authentication.Enabled {
		return fmt.Errorf("authentication is required in v2")
	}

	return nil
}

func (cv *ConfigValidator) addDefaultRules() {
	// Add default validation rules
	cv.rules["require_auth"] = ValidationRule{
		Name:     "require_auth",
		Type:     "security",
		Message:  "Authentication must be enabled",
		Severity: "error",
	}

	cv.rules["warn_no_caching"] = ValidationRule{
		Name:     "warn_no_caching",
		Type:     "performance",
		Message:  "Caching is recommended for better performance",
		Severity: "warning",
	}
}

func (cv *ConfigValidator) getErrorMessage(fieldError validator.FieldError) string {
	switch fieldError.Tag() {
	case "required":
		return fmt.Sprintf("Field '%s' is required", fieldError.Field())
	case "min":
		return fmt.Sprintf("Field '%s' must be at least %s", fieldError.Field(), fieldError.Param())
	case "max":
		return fmt.Sprintf("Field '%s' must be at most %s", fieldError.Field(), fieldError.Param())
	case "oneof":
		return fmt.Sprintf("Field '%s' must be one of: %s", fieldError.Field(), fieldError.Param())
	default:
		return fmt.Sprintf("Field '%s' failed validation: %s", fieldError.Field(), fieldError.Tag())
	}
}

func (cv *ConfigValidator) isProviderAllowed(provider string, allowedProviders []string) bool {
	for _, allowed := range allowedProviders {
		if provider == allowed {
			return true
		}
	}
	return false
}

func (cv *ConfigValidator) supportsMultimodal(model ModelSpec) bool {
	// Check if model supports multimodal processing
	multimodalModels := map[string]bool{
		"gpt-4o":               true,
		"gpt-4-vision":         true,
		"claude-3-opus":        true,
		"claude-3-sonnet":      true,
		"llama-3.2-90b-vision": true,
		"llama-3.2-11b-vision": true,
	}

	return multimodalModels[model.Model] ||
		cv.hasCapability(model.Capabilities, "vision") ||
		cv.hasCapability(model.Capabilities, "multimodal")
}

func (cv *ConfigValidator) hasCapability(capabilities []string, capability string) bool {
	for _, cap := range capabilities {
		if cap == capability {
			return true
		}
	}
	return false
}

func (cv *ConfigValidator) isValidResourceSpec(spec, resourceType string) bool {
	switch resourceType {
	case "cpu":
		// Validate CPU spec (e.g., "100m", "1", "2.5")
		matched, _ := regexp.MatchString(`^(\d+(\.\d+)?m?|\d+)$`, spec)
		return matched
	case "memory":
		// Validate memory spec (e.g., "128Mi", "1Gi", "512M")
		matched, _ := regexp.MatchString(`^\d+[KMGT]?i?[Bb]?$`, spec)
		return matched
	case "storage":
		// Validate storage spec (e.g., "10Gi", "100M")
		matched, _ := regexp.MatchString(`^\d+[KMGT]?i?[Bb]?$`, spec)
		return matched
	default:
		return false
	}
}

// Custom validator functions
func validateModelProvider(fl validator.FieldLevel) bool {
	provider := fl.Field().String()
	validProviders := []string{"github", "openai", "anthropic", "meta", "mistral", "cohere", "ai21"}

	for _, valid := range validProviders {
		if provider == valid {
			return true
		}
	}
	return false
}

func validatePipelineStepType(fl validator.FieldLevel) bool {
	stepType := fl.Field().String()
	validTypes := []string{"model_inference", "data_transform", "validation", "aggregation", "custom"}

	for _, valid := range validTypes {
		if stepType == valid {
			return true
		}
	}
	return false
}

func validateSelectionStrategy(fl validator.FieldLevel) bool {
	strategy := fl.Field().String()
	validStrategies := []string{"cost_optimized", "performance_optimized", "balanced", "custom"}

	for _, valid := range validStrategies {
		if strategy == valid {
			return true
		}
	}
	return false
}

func validateModalityType(fl validator.FieldLevel) bool {
	modality := fl.Field().String()
	validModalities := []string{"text", "image", "audio", "video", "code", "structured"}

	for _, valid := range validModalities {
		if modality == valid {
			return true
		}
	}
	return false
}

func validateResourceSpec(fl validator.FieldLevel) bool {
	spec := fl.Field().String()
	// Basic validation for resource specifications
	if spec == "" {
		return true // Optional field
	}

	// Check for valid resource specification patterns
	patterns := []string{
		`^\d+[KMGT]?i?[Bb]?$`, // Memory/Storage: 1Gi, 512Mi, etc.
		`^\d+(\.\d+)?m?$`,     // CPU: 100m, 1, 2.5, etc.
	}

	for _, pattern := range patterns {
		if matched, _ := regexp.MatchString(pattern, spec); matched {
			return true
		}
	}

	return false
}
