package pipeline

import (
	"fmt"
	"strings"
	"time"
)

// Validator validates pipeline configurations and executions
type Validator struct {
	rules []ValidationRule
}

// ValidationResult represents the result of a validation
type ValidationResult struct {
	Valid    bool                `json:"valid"`
	Errors   []ValidationError   `json:"errors,omitempty"`
	Warnings []ValidationWarning `json:"warnings,omitempty"`
}

// ValidationError represents a validation error
type ValidationError struct {
	Code     string `json:"code"`
	Message  string `json:"message"`
	Field    string `json:"field,omitempty"`
	StepID   string `json:"step_id,omitempty"`
	Severity string `json:"severity"` // "error", "warning"
}

// ValidationWarning represents a validation warning
type ValidationWarning struct {
	Code    string `json:"code"`
	Message string `json:"message"`
	Field   string `json:"field,omitempty"`
	StepID  string `json:"step_id,omitempty"`
}

// NewValidator creates a new pipeline validator
func NewValidator() *Validator {
	return &Validator{
		rules: make([]ValidationRule, 0),
	}
}

// ValidatePipeline validates a complete pipeline configuration
func (v *Validator) ValidatePipeline(pipeline *Pipeline) ValidationResult {
	result := ValidationResult{
		Valid:    true,
		Errors:   make([]ValidationError, 0),
		Warnings: make([]ValidationWarning, 0),
	}

	// Validate basic pipeline structure
	v.validatePipelineStructure(pipeline, &result)

	// Validate pipeline metadata
	v.validatePipelineMetadata(pipeline, &result)

	// Validate steps
	v.validateSteps(pipeline, &result)

	// Validate dependencies
	v.validateDependencies(pipeline, &result)

	// Validate data flow
	v.validateDataFlow(pipeline, &result)

	// Validate resource requirements
	v.validateResourceRequirements(pipeline, &result)

	// Validate configuration
	v.validateConfiguration(pipeline, &result)

	// Set overall validity
	result.Valid = len(result.Errors) == 0

	return result
}

// ValidateStep validates a single pipeline step
func (v *Validator) ValidateStep(step *PipelineStep) ValidationResult {
	result := ValidationResult{
		Valid:    true,
		Errors:   make([]ValidationError, 0),
		Warnings: make([]ValidationWarning, 0),
	}

	// Validate step structure
	v.validateStepStructure(step, &result)

	// Validate step inputs
	v.validateStepInputs(step, &result)

	// Validate step outputs
	v.validateStepOutputs(step, &result)

	// Validate step configuration
	v.validateStepConfiguration(step, &result)

	// Set overall validity
	result.Valid = len(result.Errors) == 0

	return result
}

// ValidateExecution validates a pipeline execution
func (v *Validator) ValidateExecution(execution *PipelineExecution) ValidationResult {
	result := ValidationResult{
		Valid:    true,
		Errors:   make([]ValidationError, 0),
		Warnings: make([]ValidationWarning, 0),
	}

	// Validate execution state
	v.validateExecutionState(execution, &result)

	// Validate step executions
	v.validateStepExecutions(execution, &result)

	// Validate execution timing
	v.validateExecutionTiming(execution, &result)

	// Set overall validity
	result.Valid = len(result.Errors) == 0

	return result
}

// validatePipelineStructure validates the basic structure of a pipeline
func (v *Validator) validatePipelineStructure(pipeline *Pipeline, result *ValidationResult) {
	// Check required fields
	if pipeline.ID == "" {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "MISSING_PIPELINE_ID",
			Message:  "Pipeline ID is required",
			Field:    "id",
			Severity: "error",
		})
	}

	if pipeline.Name == "" {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "MISSING_PIPELINE_NAME",
			Message:  "Pipeline name is required",
			Field:    "name",
			Severity: "error",
		})
	}

	if len(pipeline.Steps) == 0 {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "NO_STEPS_DEFINED",
			Message:  "Pipeline must have at least one step",
			Field:    "steps",
			Severity: "error",
		})
	}

	// Check ID format
	if !v.isValidID(pipeline.ID) {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "INVALID_PIPELINE_ID_FORMAT",
			Message:  "Pipeline ID must contain only alphanumeric characters, hyphens, and underscores",
			Field:    "id",
			Severity: "error",
		})
	}
}

// validatePipelineMetadata validates pipeline metadata
func (v *Validator) validatePipelineMetadata(pipeline *Pipeline, result *ValidationResult) {
	// Check version format
	if pipeline.Version != "" && !v.isValidVersion(pipeline.Version) {
		result.Warnings = append(result.Warnings, ValidationWarning{
			Code:    "INVALID_VERSION_FORMAT",
			Message: "Version should follow semantic versioning (e.g., 1.0.0)",
			Field:   "version",
		})
	}

	// Check description length
	if len(pipeline.Description) > 1000 {
		result.Warnings = append(result.Warnings, ValidationWarning{
			Code:    "LONG_DESCRIPTION",
			Message: "Description is very long, consider shortening for better readability",
			Field:   "description",
		})
	}

	// Check tags
	for i, tag := range pipeline.Tags {
		if !v.isValidTag(tag) {
			result.Warnings = append(result.Warnings, ValidationWarning{
				Code:    "INVALID_TAG_FORMAT",
				Message: fmt.Sprintf("Tag '%s' contains invalid characters", tag),
				Field:   fmt.Sprintf("tags[%d]", i),
			})
		}
	}
}

// validateSteps validates all pipeline steps
func (v *Validator) validateSteps(pipeline *Pipeline, result *ValidationResult) {
	stepIDs := make(map[string]bool)

	for i, step := range pipeline.Steps {
		// Check for duplicate step IDs
		if stepIDs[step.ID] {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "DUPLICATE_STEP_ID",
				Message:  fmt.Sprintf("Duplicate step ID: %s", step.ID),
				Field:    fmt.Sprintf("steps[%d].id", i),
				StepID:   step.ID,
				Severity: "error",
			})
		}
		stepIDs[step.ID] = true

		// Validate individual step
		stepResult := v.ValidateStep(&step)
		for _, err := range stepResult.Errors {
			err.StepID = step.ID
			result.Errors = append(result.Errors, err)
		}
		for _, warn := range stepResult.Warnings {
			warn.StepID = step.ID
			result.Warnings = append(result.Warnings, warn)
		}
	}
}

// validateDependencies validates step dependencies
func (v *Validator) validateDependencies(pipeline *Pipeline, result *ValidationResult) {
	stepIDs := make(map[string]bool)
	for _, step := range pipeline.Steps {
		stepIDs[step.ID] = true
	}

	for _, step := range pipeline.Steps {
		for _, dep := range step.Dependencies {
			// Check if dependency exists
			if !stepIDs[dep] {
				result.Errors = append(result.Errors, ValidationError{
					Code:     "INVALID_DEPENDENCY",
					Message:  fmt.Sprintf("Step '%s' depends on non-existent step '%s'", step.ID, dep),
					StepID:   step.ID,
					Severity: "error",
				})
			}

			// Check for self-dependency
			if dep == step.ID {
				result.Errors = append(result.Errors, ValidationError{
					Code:     "SELF_DEPENDENCY",
					Message:  fmt.Sprintf("Step '%s' cannot depend on itself", step.ID),
					StepID:   step.ID,
					Severity: "error",
				})
			}
		}
	}

	// Check for circular dependencies
	if v.hasCircularDependencies(pipeline) {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "CIRCULAR_DEPENDENCY",
			Message:  "Circular dependency detected in pipeline",
			Severity: "error",
		})
	}
}

// validateDataFlow validates data flow between steps
func (v *Validator) validateDataFlow(pipeline *Pipeline, result *ValidationResult) {
	stepOutputs := make(map[string]map[string]bool) // stepID -> outputName -> exists

	// Collect all step outputs
	for _, step := range pipeline.Steps {
		outputs := make(map[string]bool)
		for _, output := range step.Outputs {
			outputs[output.Name] = true
		}
		stepOutputs[step.ID] = outputs
	}

	// Validate step inputs
	for _, step := range pipeline.Steps {
		for _, input := range step.Inputs {
			if input.Source != "" {
				// Parse source (format: step_id.output_name)
				if strings.Contains(input.Source, ".") {
					parts := strings.SplitN(input.Source, ".", 2)
					if len(parts) == 2 {
						sourceStepID := parts[0]
						outputName := parts[1]

						// Check if source step exists
						if _, exists := stepOutputs[sourceStepID]; !exists {
							result.Errors = append(result.Errors, ValidationError{
								Code:     "INVALID_INPUT_SOURCE",
								Message:  fmt.Sprintf("Input '%s' references non-existent step '%s'", input.Name, sourceStepID),
								StepID:   step.ID,
								Severity: "error",
							})
							continue
						}

						// Check if output exists
						if !stepOutputs[sourceStepID][outputName] {
							result.Errors = append(result.Errors, ValidationError{
								Code:     "INVALID_OUTPUT_REFERENCE",
								Message:  fmt.Sprintf("Input '%s' references non-existent output '%s' from step '%s'", input.Name, outputName, sourceStepID),
								StepID:   step.ID,
								Severity: "error",
							})
						}
					}
				}
			}
		}
	}
}

// validateResourceRequirements validates resource requirements
func (v *Validator) validateResourceRequirements(pipeline *Pipeline, result *ValidationResult) {
	totalMemory := int64(0)
	totalCPU := float64(0)

	for _, step := range pipeline.Steps {
		if step.Resources != nil {
			// For string-based resource specs, we can do basic validation
			if step.Resources.Memory != "" {
				// Could add memory format validation here
			}
			if step.Resources.CPU != "" {
				// Could add CPU format validation here
			}
			if step.Resources.GPU != "" {
				// Could add GPU format validation here
			}
		}
	}

	// Warn about high resource usage
	if totalMemory > 16384 { // 16GB
		result.Warnings = append(result.Warnings, ValidationWarning{
			Code:    "HIGH_MEMORY_USAGE",
			Message: fmt.Sprintf("Pipeline requires high total memory: %d MB", totalMemory),
		})
	}

	if totalCPU > 8 {
		result.Warnings = append(result.Warnings, ValidationWarning{
			Code:    "HIGH_CPU_USAGE",
			Message: fmt.Sprintf("Pipeline requires high total CPU: %.2f cores", totalCPU),
		})
	}
}

// validateConfiguration validates pipeline configuration
func (v *Validator) validateConfiguration(pipeline *Pipeline, result *ValidationResult) {
	config := pipeline.Configuration

	// Validate error policy
	if config.ErrorPolicy.Mode != "fail_fast" && config.ErrorPolicy.Mode != "continue" && config.ErrorPolicy.Mode != "retry" {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "INVALID_ERROR_POLICY",
			Message:  "Error policy mode must be 'fail_fast', 'continue', or 'retry'",
			Field:    "configuration.error_policy.mode",
			Severity: "error",
		})
	}

	// Validate retry configuration
	if config.ErrorPolicy.Mode == "retry" {
		if config.ErrorPolicy.RetryPolicy.MaxRetries < 0 {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "INVALID_RETRY_COUNT",
				Message:  "Max retries cannot be negative",
				Field:    "configuration.error_policy.retry_policy.max_retries",
				Severity: "error",
			})
		}

		if config.ErrorPolicy.RetryPolicy.InitialDelay < 0 {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "INVALID_RETRY_DELAY",
				Message:  "Retry delay cannot be negative",
				Field:    "configuration.error_policy.retry_policy.initial_delay",
				Severity: "error",
			})
		}
	}

	// Validate concurrency limit
	if config.ConcurrencyLimit < 1 {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "INVALID_CONCURRENCY",
			Message:  "Concurrency limit must be at least 1",
			Field:    "configuration.concurrency_limit",
			Severity: "error",
		})
	}
}

// validateStepStructure validates the structure of a single step
func (v *Validator) validateStepStructure(step *PipelineStep, result *ValidationResult) {
	// Check required fields
	if step.ID == "" {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "MISSING_STEP_ID",
			Message:  "Step ID is required",
			Field:    "id",
			Severity: "error",
		})
	}

	if step.Name == "" {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "MISSING_STEP_NAME",
			Message:  "Step name is required",
			Field:    "name",
			Severity: "error",
		})
	}

	if step.Type == "" {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "MISSING_STEP_TYPE",
			Message:  "Step type is required",
			Field:    "type",
			Severity: "error",
		})
	}

	// Validate step type
	if !v.isValidStepType(step.Type) {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "INVALID_STEP_TYPE",
			Message:  fmt.Sprintf("Invalid step type: %s", step.Type),
			Field:    "type",
			Severity: "error",
		})
	}

	// Check ID format
	if !v.isValidID(step.ID) {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "INVALID_STEP_ID_FORMAT",
			Message:  "Step ID must contain only alphanumeric characters, hyphens, and underscores",
			Field:    "id",
			Severity: "error",
		})
	}
}

// validateStepInputs validates step inputs
func (v *Validator) validateStepInputs(step *PipelineStep, result *ValidationResult) {
	inputNames := make(map[string]bool)

	for i, input := range step.Inputs {
		// Check for duplicate input names
		if inputNames[input.Name] {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "DUPLICATE_INPUT_NAME",
				Message:  fmt.Sprintf("Duplicate input name: %s", input.Name),
				Field:    fmt.Sprintf("inputs[%d].name", i),
				Severity: "error",
			})
		}
		inputNames[input.Name] = true

		// Validate input name
		if !v.isValidInputOutputName(input.Name) {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "INVALID_INPUT_NAME",
				Message:  fmt.Sprintf("Invalid input name: %s", input.Name),
				Field:    fmt.Sprintf("inputs[%d].name", i),
				Severity: "error",
			})
		}

		// Validate required inputs have source or default
		if input.Required && input.Source == "" && input.Default == nil {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "MISSING_REQUIRED_INPUT_SOURCE",
				Message:  fmt.Sprintf("Required input '%s' must have a source or default value", input.Name),
				Field:    fmt.Sprintf("inputs[%d]", i),
				Severity: "error",
			})
		}
	}
}

// validateStepOutputs validates step outputs
func (v *Validator) validateStepOutputs(step *PipelineStep, result *ValidationResult) {
	outputNames := make(map[string]bool)

	for i, output := range step.Outputs {
		// Check for duplicate output names
		if outputNames[output.Name] {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "DUPLICATE_OUTPUT_NAME",
				Message:  fmt.Sprintf("Duplicate output name: %s", output.Name),
				Field:    fmt.Sprintf("outputs[%d].name", i),
				Severity: "error",
			})
		}
		outputNames[output.Name] = true

		// Validate output name
		if !v.isValidInputOutputName(output.Name) {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "INVALID_OUTPUT_NAME",
				Message:  fmt.Sprintf("Invalid output name: %s", output.Name),
				Field:    fmt.Sprintf("outputs[%d].name", i),
				Severity: "error",
			})
		}
	}
}

// validateStepConfiguration validates step-specific configuration
func (v *Validator) validateStepConfiguration(step *PipelineStep, result *ValidationResult) {
	// Validate timeout
	if step.Timeout < 0 {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "INVALID_TIMEOUT",
			Message:  "Timeout cannot be negative",
			Field:    "timeout",
			Severity: "error",
		})
	}

	// Warn about very long timeouts
	if step.Timeout > 24*time.Hour {
		result.Warnings = append(result.Warnings, ValidationWarning{
			Code:    "LONG_TIMEOUT",
			Message: "Step timeout is very long (>24 hours)",
			Field:   "timeout",
		})
	}

	// Validate retry policy
	if step.Retry != nil {
		if step.Retry.MaxRetries < 0 {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "INVALID_MAX_RETRIES",
				Message:  "Max retries cannot be negative",
				Field:    "retry.max_retries",
				Severity: "error",
			})
		}

		if step.Retry.InitialDelay < 0 {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "INVALID_INITIAL_DELAY",
				Message:  "Initial delay cannot be negative",
				Field:    "retry.initial_delay",
				Severity: "error",
			})
		}

		if step.Retry.BackoffFactor <= 0 {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "INVALID_BACKOFF_FACTOR",
				Message:  "Backoff factor must be positive",
				Field:    "retry.backoff_factor",
				Severity: "error",
			})
		}
	}
}

// validateExecutionState validates execution state consistency
func (v *Validator) validateExecutionState(execution *PipelineExecution, result *ValidationResult) {
	// Validate status transitions
	if execution.Status == ExecutionStatusCompleted || execution.Status == ExecutionStatusFailed {
		if execution.EndTime == nil {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "MISSING_END_TIME",
				Message:  "Completed or failed execution must have end time",
				Field:    "end_time",
				Severity: "error",
			})
		}
	}

	if execution.Status == ExecutionStatusRunning {
		if execution.EndTime != nil {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "UNEXPECTED_END_TIME",
				Message:  "Running execution should not have end time",
				Field:    "end_time",
				Severity: "error",
			})
		}
	}
}

// validateStepExecutions validates individual step executions
func (v *Validator) validateStepExecutions(execution *PipelineExecution, result *ValidationResult) {
	for stepID, stepExecution := range execution.Steps {
		// Validate step execution timing
		if stepExecution.EndTime != nil && stepExecution.StartTime.After(*stepExecution.EndTime) {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "INVALID_STEP_TIMING",
				Message:  "Step start time is after end time",
				StepID:   stepID,
				Severity: "error",
			})
		}

		// Validate status consistency
		if stepExecution.Status == ExecutionStatusCompleted && stepExecution.Error != nil {
			result.Warnings = append(result.Warnings, ValidationWarning{
				Code:    "COMPLETED_STEP_WITH_ERROR",
				Message: "Step marked as completed but has error",
				StepID:  stepID,
			})
		}

		if stepExecution.Status == ExecutionStatusFailed && stepExecution.Error == nil {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "FAILED_STEP_WITHOUT_ERROR",
				Message:  "Step marked as failed but has no error",
				StepID:   stepID,
				Severity: "error",
			})
		}
	}
}

// validateExecutionTiming validates overall execution timing
func (v *Validator) validateExecutionTiming(execution *PipelineExecution, result *ValidationResult) {
	if execution.EndTime != nil && execution.StartTime.After(*execution.EndTime) {
		result.Errors = append(result.Errors, ValidationError{
			Code:     "INVALID_EXECUTION_TIMING",
			Message:  "Execution start time is after end time",
			Severity: "error",
		})
	}

	// Validate duration consistency
	if execution.EndTime != nil {
		expectedDuration := execution.EndTime.Sub(execution.StartTime)
		if execution.Duration != expectedDuration {
			result.Warnings = append(result.Warnings, ValidationWarning{
				Code:    "DURATION_MISMATCH",
				Message: "Recorded duration doesn't match calculated duration",
			})
		}
	}
}

// Helper methods for validation

func (v *Validator) isValidID(id string) bool {
	if len(id) == 0 {
		return false
	}

	for _, char := range id {
		if !((char >= 'a' && char <= 'z') ||
			(char >= 'A' && char <= 'Z') ||
			(char >= '0' && char <= '9') ||
			char == '-' || char == '_') {
			return false
		}
	}
	return true
}

func (v *Validator) isValidVersion(version string) bool {
	// Simple semantic version check (major.minor.patch)
	parts := strings.Split(version, ".")
	return len(parts) == 3
}

func (v *Validator) isValidTag(tag string) bool {
	return len(tag) > 0 && len(tag) <= 50 && v.isValidID(tag)
}

func (v *Validator) isValidStepType(stepType StepType) bool {
	validTypes := []StepType{
		StepTypeModelInference,
		StepTypeDataTransform,
		StepTypeValidation,
		StepTypeAggregation,
		StepTypeCustom,
	}

	for _, validType := range validTypes {
		if stepType == validType {
			return true
		}
	}
	return false
}

func (v *Validator) isValidInputOutputName(name string) bool {
	return v.isValidID(name)
}

func (v *Validator) hasCircularDependencies(pipeline *Pipeline) bool {
	// Build adjacency list
	graph := make(map[string][]string)
	for _, step := range pipeline.Steps {
		graph[step.ID] = step.Dependencies
	}

	// Use DFS to detect cycles
	visited := make(map[string]bool)
	recStack := make(map[string]bool)

	for stepID := range graph {
		if !visited[stepID] {
			if v.hasCycleDFS(stepID, graph, visited, recStack) {
				return true
			}
		}
	}

	return false
}

func (v *Validator) hasCycleDFS(stepID string, graph map[string][]string, visited, recStack map[string]bool) bool {
	visited[stepID] = true
	recStack[stepID] = true

	for _, dep := range graph[stepID] {
		if !visited[dep] {
			if v.hasCycleDFS(dep, graph, visited, recStack) {
				return true
			}
		} else if recStack[dep] {
			return true
		}
	}

	recStack[stepID] = false
	return false
}
