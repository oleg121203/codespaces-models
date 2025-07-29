package canvas

import (
	"fmt"
	"regexp"
	"strings"
)

// Validator provides canvas validation functionality
type Validator struct {
	rules []ValidationRule
}

// ValidationRule represents a validation rule
type ValidationRule interface {
	Validate(canvas *CanvasState) []CanvasValidationError
	GetName() string
	GetSeverity() string
}

// NewValidator creates a new canvas validator with default rules
func NewValidator() *Validator {
	v := &Validator{
		rules: make([]ValidationRule, 0),
	}

	// Add default validation rules
	v.AddRule(&ElementValidationRule{})
	v.AddRule(&ConnectionValidationRule{})
	v.AddRule(&ConfigurationValidationRule{})
	v.AddRule(&PermissionValidationRule{})
	v.AddRule(&PerformanceValidationRule{})
	v.AddRule(&SecurityValidationRule{})

	return v
}

// AddRule adds a validation rule
func (v *Validator) AddRule(rule ValidationRule) {
	v.rules = append(v.rules, rule)
}

// RemoveRule removes a validation rule by name
func (v *Validator) RemoveRule(name string) {
	for i, rule := range v.rules {
		if rule.GetName() == name {
			v.rules = append(v.rules[:i], v.rules[i+1:]...)
			break
		}
	}
}

// Validate validates a canvas and returns validation results
func (v *Validator) Validate(canvas *CanvasState) CanvasValidationResult {
	var errors []CanvasValidationError
	var warnings []CanvasValidationError

	// Run all validation rules
	for _, rule := range v.rules {
		ruleErrors := rule.Validate(canvas)
		for _, err := range ruleErrors {
			if err.Severity == "error" {
				errors = append(errors, err)
			} else if err.Severity == "warning" {
				warnings = append(warnings, err)
			}
		}
	}

	// Generate summary
	summary := CanvasValidationSummary{
		TotalElements:    len(canvas.Elements),
		ErrorCount:       len(errors),
		WarningCount:     len(warnings),
		TotalConnections: len(canvas.Connections),
	}

	// Count valid elements and connections
	elementErrors := make(map[string]bool)
	connectionErrors := make(map[string]bool)

	for _, err := range errors {
		if err.ElementID != "" {
			elementErrors[err.ElementID] = true
		}
		if strings.Contains(err.Code, "connection") {
			connectionErrors[err.ElementID] = true
		}
	}

	summary.ValidElements = summary.TotalElements - len(elementErrors)
	summary.ValidConnections = summary.TotalConnections - len(connectionErrors)

	return CanvasValidationResult{
		Valid:    len(errors) == 0,
		Errors:   errors,
		Warnings: warnings,
		Summary:  summary,
	}
}

// ElementValidationRule validates canvas elements
type ElementValidationRule struct{}

func (r *ElementValidationRule) GetName() string     { return "element_validation" }
func (r *ElementValidationRule) GetSeverity() string { return "error" }

func (r *ElementValidationRule) Validate(canvas *CanvasState) []CanvasValidationError {
	var errors []CanvasValidationError

	elementIDs := make(map[string]bool)

	for _, element := range canvas.Elements {
		// Check for duplicate IDs
		if elementIDs[element.ID] {
			errors = append(errors, CanvasValidationError{
				Code:       "DUPLICATE_ELEMENT_ID",
				Message:    fmt.Sprintf("Duplicate element ID: %s", element.ID),
				ElementID:  element.ID,
				Severity:   "error",
				Suggestion: "Each element must have a unique ID",
			})
		}
		elementIDs[element.ID] = true

		// Validate element ID format
		if !isValidID(element.ID) {
			errors = append(errors, CanvasValidationError{
				Code:       "INVALID_ELEMENT_ID",
				Message:    fmt.Sprintf("Invalid element ID format: %s", element.ID),
				ElementID:  element.ID,
				Severity:   "error",
				Suggestion: "Element IDs should contain only alphanumeric characters, hyphens, and underscores",
			})
		}

		// Validate element type
		if !isValidElementType(element.Type) {
			errors = append(errors, CanvasValidationError{
				Code:       "INVALID_ELEMENT_TYPE",
				Message:    fmt.Sprintf("Invalid element type: %s", element.Type),
				ElementID:  element.ID,
				Severity:   "error",
				Suggestion: "Use a valid element type",
			})
		}

		// Validate position
		if element.Position.X < 0 || element.Position.Y < 0 {
			errors = append(errors, CanvasValidationError{
				Code:       "INVALID_POSITION",
				Message:    "Element position cannot be negative",
				ElementID:  element.ID,
				Severity:   "warning",
				Suggestion: "Move element to a valid position",
			})
		}

		// Validate size
		if element.Size.Width <= 0 || element.Size.Height <= 0 {
			errors = append(errors, CanvasValidationError{
				Code:       "INVALID_SIZE",
				Message:    "Element size must be positive",
				ElementID:  element.ID,
				Severity:   "error",
				Suggestion: "Set a valid size for the element",
			})
		}

		// Validate element-specific configuration
		elementErrors := r.validateElementConfig(element)
		errors = append(errors, elementErrors...)
	}

	return errors
}

func (r *ElementValidationRule) validateElementConfig(element CanvasElement) []CanvasValidationError {
	var errors []CanvasValidationError

	switch element.Type {
	case ElementTypeModel:
		if element.Config.ModelID == "" {
			errors = append(errors, CanvasValidationError{
				Code:       "MISSING_MODEL_ID",
				Message:    "Model element requires a model ID",
				ElementID:  element.ID,
				Severity:   "error",
				Suggestion: "Configure a model ID for this element",
			})
		}

	case ElementTypePipeline:
		if element.Config.PipelineID == "" {
			errors = append(errors, CanvasValidationError{
				Code:       "MISSING_PIPELINE_ID",
				Message:    "Pipeline element requires a pipeline ID",
				ElementID:  element.ID,
				Severity:   "error",
				Suggestion: "Configure a pipeline ID for this element",
			})
		}

	case ElementTypeDataSource:
		if element.Config.InputSchema == nil {
			errors = append(errors, CanvasValidationError{
				Code:       "MISSING_INPUT_SCHEMA",
				Message:    "Data source element requires an input schema",
				ElementID:  element.ID,
				Severity:   "warning",
				Suggestion: "Define an input schema for better validation",
			})
		}

	case ElementTypeOutput:
		if element.Config.OutputSchema == nil {
			errors = append(errors, CanvasValidationError{
				Code:       "MISSING_OUTPUT_SCHEMA",
				Message:    "Output element requires an output schema",
				ElementID:  element.ID,
				Severity:   "warning",
				Suggestion: "Define an output schema for better validation",
			})
		}
	}

	return errors
}

// ConnectionValidationRule validates canvas connections
type ConnectionValidationRule struct{}

func (r *ConnectionValidationRule) GetName() string     { return "connection_validation" }
func (r *ConnectionValidationRule) GetSeverity() string { return "error" }

func (r *ConnectionValidationRule) Validate(canvas *CanvasState) []CanvasValidationError {
	var errors []CanvasValidationError

	connectionIDs := make(map[string]bool)
	elementIDs := make(map[string]bool)

	// Build element ID map
	for _, element := range canvas.Elements {
		elementIDs[element.ID] = true
	}

	for _, connection := range canvas.Connections {
		// Check for duplicate connection IDs
		if connectionIDs[connection.ID] {
			errors = append(errors, CanvasValidationError{
				Code:       "DUPLICATE_CONNECTION_ID",
				Message:    fmt.Sprintf("Duplicate connection ID: %s", connection.ID),
				ElementID:  connection.ID,
				Severity:   "error",
				Suggestion: "Each connection must have a unique ID",
			})
		}
		connectionIDs[connection.ID] = true

		// Validate connection ID format
		if !isValidID(connection.ID) {
			errors = append(errors, CanvasValidationError{
				Code:       "INVALID_CONNECTION_ID",
				Message:    fmt.Sprintf("Invalid connection ID format: %s", connection.ID),
				ElementID:  connection.ID,
				Severity:   "error",
				Suggestion: "Connection IDs should contain only alphanumeric characters, hyphens, and underscores",
			})
		}

		// Validate source element exists
		if !elementIDs[connection.SourceID] {
			errors = append(errors, CanvasValidationError{
				Code:       "INVALID_SOURCE_ELEMENT",
				Message:    fmt.Sprintf("Source element not found: %s", connection.SourceID),
				ElementID:  connection.ID,
				Severity:   "error",
				Suggestion: "Connect to an existing source element",
			})
		}

		// Validate target element exists
		if !elementIDs[connection.TargetID] {
			errors = append(errors, CanvasValidationError{
				Code:       "INVALID_TARGET_ELEMENT",
				Message:    fmt.Sprintf("Target element not found: %s", connection.TargetID),
				ElementID:  connection.ID,
				Severity:   "error",
				Suggestion: "Connect to an existing target element",
			})
		}

		// Validate no self-connections
		if connection.SourceID == connection.TargetID {
			errors = append(errors, CanvasValidationError{
				Code:       "SELF_CONNECTION",
				Message:    "Element cannot connect to itself",
				ElementID:  connection.ID,
				Severity:   "warning",
				Suggestion: "Connect to a different element",
			})
		}

		// Validate connection type
		if !isValidConnectionType(connection.Type) {
			errors = append(errors, CanvasValidationError{
				Code:       "INVALID_CONNECTION_TYPE",
				Message:    fmt.Sprintf("Invalid connection type: %s", connection.Type),
				ElementID:  connection.ID,
				Severity:   "error",
				Suggestion: "Use a valid connection type",
			})
		}
	}

	// Check for circular dependencies
	circularErrors := r.detectCircularDependencies(canvas)
	errors = append(errors, circularErrors...)

	return errors
}

func (r *ConnectionValidationRule) detectCircularDependencies(canvas *CanvasState) []CanvasValidationError {
	var errors []CanvasValidationError

	// Build adjacency list
	graph := make(map[string][]string)
	for _, connection := range canvas.Connections {
		if connection.Type == ConnectionTypeDependency || connection.Type == ConnectionTypeDataFlow {
			graph[connection.SourceID] = append(graph[connection.SourceID], connection.TargetID)
		}
	}

	// DFS to detect cycles
	visited := make(map[string]bool)
	recStack := make(map[string]bool)

	var dfs func(string, []string) bool
	dfs = func(node string, path []string) bool {
		visited[node] = true
		recStack[node] = true

		for _, neighbor := range graph[node] {
			if !visited[neighbor] {
				newPath := append(path, neighbor)
				if dfs(neighbor, newPath) {
					return true
				}
			} else if recStack[neighbor] {
				// Found cycle
				cyclePath := append(path, neighbor)
				errors = append(errors, CanvasValidationError{
					Code:       "CIRCULAR_DEPENDENCY",
					Message:    fmt.Sprintf("Circular dependency detected: %s", strings.Join(cyclePath, " -> ")),
					ElementID:  node,
					Severity:   "error",
					Suggestion: "Remove one of the connections to break the cycle",
				})
				return true
			}
		}

		recStack[node] = false
		return false
	}

	for node := range graph {
		if !visited[node] {
			dfs(node, []string{node})
		}
	}

	return errors
}

// ConfigurationValidationRule validates canvas configuration
type ConfigurationValidationRule struct{}

func (r *ConfigurationValidationRule) GetName() string     { return "configuration_validation" }
func (r *ConfigurationValidationRule) GetSeverity() string { return "warning" }

func (r *ConfigurationValidationRule) Validate(canvas *CanvasState) []CanvasValidationError {
	var errors []CanvasValidationError

	// Validate canvas name
	if canvas.Name == "" {
		errors = append(errors, CanvasValidationError{
			Code:       "MISSING_CANVAS_NAME",
			Message:    "Canvas should have a name",
			Severity:   "warning",
			Suggestion: "Add a descriptive name to the canvas",
		})
	}

	// Validate canvas type
	if !isValidCanvasType(canvas.Type) {
		errors = append(errors, CanvasValidationError{
			Code:       "INVALID_CANVAS_TYPE",
			Message:    fmt.Sprintf("Invalid canvas type: %s", canvas.Type),
			Severity:   "error",
			Suggestion: "Use a valid canvas type",
		})
	}

	// Check for empty canvas
	if len(canvas.Elements) == 0 {
		errors = append(errors, CanvasValidationError{
			Code:       "EMPTY_CANVAS",
			Message:    "Canvas has no elements",
			Severity:   "info",
			Suggestion: "Add elements to make the canvas functional",
		})
	}

	// Validate metadata
	if canvas.Metadata != nil {
		if description, ok := canvas.Metadata["description"].(string); ok && description == "" {
			errors = append(errors, CanvasValidationError{
				Code:       "EMPTY_DESCRIPTION",
				Message:    "Canvas description is empty",
				Severity:   "info",
				Suggestion: "Add a description to help others understand the canvas purpose",
			})
		}
	}

	return errors
}

// PermissionValidationRule validates canvas permissions
type PermissionValidationRule struct{}

func (r *PermissionValidationRule) GetName() string     { return "permission_validation" }
func (r *PermissionValidationRule) GetSeverity() string { return "warning" }

func (r *PermissionValidationRule) Validate(canvas *CanvasState) []CanvasValidationError {
	var errors []CanvasValidationError

	// Check if owner has admin permissions
	hasOwnerAsAdmin := false
	for _, admin := range canvas.Permissions.Admins {
		if admin == canvas.OwnerID {
			hasOwnerAsAdmin = true
			break
		}
	}

	if !hasOwnerAsAdmin {
		errors = append(errors, CanvasValidationError{
			Code:       "OWNER_NOT_ADMIN",
			Message:    "Canvas owner should be in the admins list",
			Severity:   "warning",
			Suggestion: "Add the owner to the admins list",
		})
	}

	// Check for duplicate users across permission levels
	allUsers := make(map[string][]string)

	for _, viewer := range canvas.Permissions.Viewers {
		allUsers[viewer] = append(allUsers[viewer], "viewer")
	}
	for _, editor := range canvas.Permissions.Editors {
		allUsers[editor] = append(allUsers[editor], "editor")
	}
	for _, admin := range canvas.Permissions.Admins {
		allUsers[admin] = append(allUsers[admin], "admin")
	}

	for userID, roles := range allUsers {
		if len(roles) > 1 {
			errors = append(errors, CanvasValidationError{
				Code:       "DUPLICATE_USER_PERMISSIONS",
				Message:    fmt.Sprintf("User %s has multiple permission levels: %s", userID, strings.Join(roles, ", ")),
				Severity:   "warning",
				Suggestion: "Assign the user to only one permission level (highest level preferred)",
			})
		}
	}

	return errors
}

// PerformanceValidationRule validates canvas performance aspects
type PerformanceValidationRule struct{}

func (r *PerformanceValidationRule) GetName() string     { return "performance_validation" }
func (r *PerformanceValidationRule) GetSeverity() string { return "warning" }

func (r *PerformanceValidationRule) Validate(canvas *CanvasState) []CanvasValidationError {
	var errors []CanvasValidationError

	// Check for too many elements
	if len(canvas.Elements) > 100 {
		errors = append(errors, CanvasValidationError{
			Code:       "TOO_MANY_ELEMENTS",
			Message:    fmt.Sprintf("Canvas has %d elements, which may impact performance", len(canvas.Elements)),
			Severity:   "warning",
			Suggestion: "Consider breaking the canvas into smaller, focused canvases",
		})
	}

	// Check for too many connections
	if len(canvas.Connections) > 200 {
		errors = append(errors, CanvasValidationError{
			Code:       "TOO_MANY_CONNECTIONS",
			Message:    fmt.Sprintf("Canvas has %d connections, which may impact performance", len(canvas.Connections)),
			Severity:   "warning",
			Suggestion: "Simplify the canvas by reducing unnecessary connections",
		})
	}

	// Check for elements with too many connections
	connectionCount := make(map[string]int)
	for _, connection := range canvas.Connections {
		connectionCount[connection.SourceID]++
		connectionCount[connection.TargetID]++
	}

	for elementID, count := range connectionCount {
		if count > 20 {
			errors = append(errors, CanvasValidationError{
				Code:       "ELEMENT_TOO_CONNECTED",
				Message:    fmt.Sprintf("Element %s has %d connections, which may impact performance", elementID, count),
				ElementID:  elementID,
				Severity:   "warning",
				Suggestion: "Consider refactoring to reduce the number of connections",
			})
		}
	}

	return errors
}

// SecurityValidationRule validates canvas security aspects
type SecurityValidationRule struct{}

func (r *SecurityValidationRule) GetName() string     { return "security_validation" }
func (r *SecurityValidationRule) GetSeverity() string { return "error" }

func (r *SecurityValidationRule) Validate(canvas *CanvasState) []CanvasValidationError {
	var errors []CanvasValidationError

	// Check for public canvas with sensitive data
	if canvas.Permissions.Public {
		for _, element := range canvas.Elements {
			if r.containsSensitiveData(element) {
				errors = append(errors, CanvasValidationError{
					Code:       "SENSITIVE_DATA_IN_PUBLIC_CANVAS",
					Message:    "Element may contain sensitive data in a public canvas",
					ElementID:  element.ID,
					Severity:   "warning",
					Suggestion: "Review element configuration and consider making the canvas private",
				})
			}
		}
	}

	// Check for missing owner
	if canvas.OwnerID == "" {
		errors = append(errors, CanvasValidationError{
			Code:       "MISSING_OWNER",
			Message:    "Canvas must have an owner",
			Severity:   "error",
			Suggestion: "Assign an owner to the canvas",
		})
	}

	return errors
}

func (r *SecurityValidationRule) containsSensitiveData(element CanvasElement) bool {
	// Check for potential sensitive data patterns
	sensitivePatterns := []string{
		"password", "secret", "key", "token", "credential",
		"api_key", "private", "confidential",
	}

	// Check in properties
	for key, value := range element.Properties {
		keyLower := strings.ToLower(key)
		for _, pattern := range sensitivePatterns {
			if strings.Contains(keyLower, pattern) {
				return true
			}
		}

		if valueStr, ok := value.(string); ok {
			valueLower := strings.ToLower(valueStr)
			for _, pattern := range sensitivePatterns {
				if strings.Contains(valueLower, pattern) {
					return true
				}
			}
		}
	}

	// Check in configuration parameters
	for key, value := range element.Config.Parameters {
		keyLower := strings.ToLower(key)
		for _, pattern := range sensitivePatterns {
			if strings.Contains(keyLower, pattern) {
				return true
			}
		}

		if valueStr, ok := value.(string); ok {
			valueLower := strings.ToLower(valueStr)
			for _, pattern := range sensitivePatterns {
				if strings.Contains(valueLower, pattern) {
					return true
				}
			}
		}
	}

	return false
}

// Utility functions

func isValidID(id string) bool {
	// ID should contain only alphanumeric characters, hyphens, and underscores
	match, _ := regexp.MatchString(`^[a-zA-Z0-9_-]+$`, id)
	return match && len(id) > 0 && len(id) <= 100
}

func isValidElementType(elementType ElementType) bool {
	validTypes := []ElementType{
		ElementTypeModel, ElementTypePipeline, ElementTypeDataSource,
		ElementTypeTransform, ElementTypeValidator, ElementTypeOutput,
		ElementTypeNote, ElementTypeGroup, ElementTypeRatingWidget,
		ElementTypeMetricsWidget, ElementTypeCostWidget,
	}

	for _, validType := range validTypes {
		if elementType == validType {
			return true
		}
	}
	return false
}

func isValidConnectionType(connectionType ConnectionType) bool {
	validTypes := []ConnectionType{
		ConnectionTypeDataFlow, ConnectionTypeDependency,
		ConnectionTypeReference, ConnectionTypeComparison,
	}

	for _, validType := range validTypes {
		if connectionType == validType {
			return true
		}
	}
	return false
}

func isValidCanvasType(canvasType CanvasType) bool {
	validTypes := []CanvasType{
		CanvasTypeModelDevelopment, CanvasTypeFullEnvironment,
		CanvasTypePipelineBuilder, CanvasTypeComparison,
		CanvasTypeDashboard,
	}

	for _, validType := range validTypes {
		if canvasType == validType {
			return true
		}
	}
	return false
}

// ValidateQuick performs a quick validation (basic checks only)
func ValidateQuick(canvas *CanvasState) []CanvasValidationError {
	var errors []CanvasValidationError

	// Quick ID validation
	elementIDs := make(map[string]bool)
	for _, element := range canvas.Elements {
		if elementIDs[element.ID] {
			errors = append(errors, CanvasValidationError{
				Code:      "DUPLICATE_ELEMENT_ID",
				Message:   fmt.Sprintf("Duplicate element ID: %s", element.ID),
				ElementID: element.ID,
				Severity:  "error",
			})
		}
		elementIDs[element.ID] = true
	}

	// Quick connection validation
	for _, connection := range canvas.Connections {
		if !elementIDs[connection.SourceID] || !elementIDs[connection.TargetID] {
			errors = append(errors, CanvasValidationError{
				Code:      "INVALID_CONNECTION",
				Message:   "Connection references non-existent element",
				ElementID: connection.ID,
				Severity:  "error",
			})
		}
	}

	return errors
}
