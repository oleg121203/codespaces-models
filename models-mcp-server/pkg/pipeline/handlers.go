package pipeline

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"
)

// ModelInferenceHandler handles model inference steps
type ModelInferenceHandler struct{}

// DataTransformHandler handles data transformation steps
type DataTransformHandler struct{}

// ValidationHandler handles validation steps
type ValidationHandler struct{}

// AggregationHandler handles aggregation steps
type AggregationHandler struct{}

// CustomHandler handles custom steps
type CustomHandler struct{}

// ModelInferenceHandler implementation

func (h *ModelInferenceHandler) Execute(ctx context.Context, step *PipelineStep, inputs map[string]interface{}) (map[string]interface{}, error) {
	// Extract model configuration from step
	modelConfig, ok := step.Config["model"].(map[string]interface{})
	if !ok {
		return nil, fmt.Errorf("model configuration not found or invalid")
	}

	modelName, ok := modelConfig["name"].(string)
	if !ok {
		return nil, fmt.Errorf("model name not specified")
	}

	// Extract input text/data
	inputData, ok := inputs["input"]
	if !ok {
		return nil, fmt.Errorf("input data not found")
	}

	// Simulate model inference (in a real implementation, this would call the actual model)
	result, err := h.simulateModelInference(ctx, modelName, inputData, modelConfig)
	if err != nil {
		return nil, fmt.Errorf("model inference failed: %w", err)
	}

	outputs := map[string]interface{}{
		"result":     result,
		"model_used": modelName,
		"timestamp":  time.Now(),
	}

	// Add confidence score if available
	if confidence, exists := modelConfig["confidence_threshold"]; exists {
		outputs["confidence"] = confidence
	}

	return outputs, nil
}

func (h *ModelInferenceHandler) Validate(step *PipelineStep) error {
	// Validate model configuration
	modelConfig, ok := step.Config["model"].(map[string]interface{})
	if !ok {
		return fmt.Errorf("model configuration is required")
	}

	if _, ok := modelConfig["name"].(string); !ok {
		return fmt.Errorf("model name is required")
	}

	return nil
}

func (h *ModelInferenceHandler) GetRequiredInputs() []string {
	return []string{"input"}
}

func (h *ModelInferenceHandler) GetProducedOutputs() []string {
	return []string{"result", "model_used", "timestamp"}
}

func (h *ModelInferenceHandler) simulateModelInference(ctx context.Context, modelName string, input interface{}, config map[string]interface{}) (interface{}, error) {
	// Simulate processing time
	select {
	case <-ctx.Done():
		return nil, ctx.Err()
	case <-time.After(time.Millisecond * 100): // Simulate 100ms processing
	}

	inputStr := fmt.Sprintf("%v", input)

	// Simulate different model behaviors
	switch modelName {
	case "gpt-4":
		return map[string]interface{}{
			"text":    fmt.Sprintf("GPT-4 response to: %s", inputStr),
			"tokens":  len(strings.Split(inputStr, " ")) * 2,
			"quality": "high",
		}, nil
	case "claude-3":
		return map[string]interface{}{
			"text":       fmt.Sprintf("Claude-3 analysis of: %s", inputStr),
			"reasoning":  "Detailed reasoning steps...",
			"confidence": 0.95,
		}, nil
	case "gemini-pro":
		return map[string]interface{}{
			"text":     fmt.Sprintf("Gemini Pro result for: %s", inputStr),
			"metadata": map[string]interface{}{"version": "1.0", "mode": "creative"},
		}, nil
	default:
		return fmt.Sprintf("Generic model response to: %s", inputStr), nil
	}
}

// DataTransformHandler implementation

func (h *DataTransformHandler) Execute(ctx context.Context, step *PipelineStep, inputs map[string]interface{}) (map[string]interface{}, error) {
	// Extract transformation configuration
	transformConfig, ok := step.Config["transform"].(map[string]interface{})
	if !ok {
		return nil, fmt.Errorf("transform configuration not found")
	}

	transformType, ok := transformConfig["type"].(string)
	if !ok {
		return nil, fmt.Errorf("transform type not specified")
	}

	// Get input data
	inputData, ok := inputs["data"]
	if !ok {
		return nil, fmt.Errorf("input data not found")
	}

	// Apply transformation based on type
	result, err := h.applyTransformation(transformType, inputData, transformConfig)
	if err != nil {
		return nil, fmt.Errorf("transformation failed: %w", err)
	}

	outputs := map[string]interface{}{
		"transformed_data": result,
		"transform_type":   transformType,
		"original_size":    h.getDataSize(inputData),
		"transformed_size": h.getDataSize(result),
	}

	return outputs, nil
}

func (h *DataTransformHandler) Validate(step *PipelineStep) error {
	transformConfig, ok := step.Config["transform"].(map[string]interface{})
	if !ok {
		return fmt.Errorf("transform configuration is required")
	}

	if _, ok := transformConfig["type"].(string); !ok {
		return fmt.Errorf("transform type is required")
	}

	return nil
}

func (h *DataTransformHandler) GetRequiredInputs() []string {
	return []string{"data"}
}

func (h *DataTransformHandler) GetProducedOutputs() []string {
	return []string{"transformed_data", "transform_type", "original_size", "transformed_size"}
}

func (h *DataTransformHandler) applyTransformation(transformType string, data interface{}, config map[string]interface{}) (interface{}, error) {
	switch transformType {
	case "json_extract":
		return h.extractJSONFields(data, config)
	case "text_normalize":
		return h.normalizeText(data, config)
	case "array_filter":
		return h.filterArray(data, config)
	case "aggregate":
		return h.aggregateData(data, config)
	case "format":
		return h.formatData(data, config)
	default:
		return nil, fmt.Errorf("unknown transform type: %s", transformType)
	}
}

func (h *DataTransformHandler) extractJSONFields(data interface{}, config map[string]interface{}) (interface{}, error) {
	fields, ok := config["fields"].([]interface{})
	if !ok {
		return nil, fmt.Errorf("fields configuration required for json_extract")
	}

	dataMap, ok := data.(map[string]interface{})
	if !ok {
		return nil, fmt.Errorf("input data must be a JSON object")
	}

	result := make(map[string]interface{})
	for _, field := range fields {
		fieldName := fmt.Sprintf("%v", field)
		if value, exists := dataMap[fieldName]; exists {
			result[fieldName] = value
		}
	}

	return result, nil
}

func (h *DataTransformHandler) normalizeText(data interface{}, config map[string]interface{}) (interface{}, error) {
	text := fmt.Sprintf("%v", data)

	// Apply normalization options
	if lowercase, ok := config["lowercase"].(bool); ok && lowercase {
		text = strings.ToLower(text)
	}

	if trimSpace, ok := config["trim_space"].(bool); ok && trimSpace {
		text = strings.TrimSpace(text)
	}

	if removeExtra, ok := config["remove_extra_spaces"].(bool); ok && removeExtra {
		text = strings.Join(strings.Fields(text), " ")
	}

	return text, nil
}

func (h *DataTransformHandler) filterArray(data interface{}, config map[string]interface{}) (interface{}, error) {
	array, ok := data.([]interface{})
	if !ok {
		return nil, fmt.Errorf("input data must be an array")
	}

	condition, ok := config["condition"].(string)
	if !ok {
		return array, nil // No filtering
	}

	var filtered []interface{}
	for _, item := range array {
		if h.evaluateFilterCondition(item, condition) {
			filtered = append(filtered, item)
		}
	}

	return filtered, nil
}

func (h *DataTransformHandler) aggregateData(data interface{}, config map[string]interface{}) (interface{}, error) {
	operation, ok := config["operation"].(string)
	if !ok {
		return nil, fmt.Errorf("aggregation operation is required")
	}

	array, ok := data.([]interface{})
	if !ok {
		return nil, fmt.Errorf("input data must be an array")
	}

	switch operation {
	case "count":
		return len(array), nil
	case "sum":
		return h.sumArray(array)
	case "average":
		return h.averageArray(array)
	case "max":
		return h.maxArray(array)
	case "min":
		return h.minArray(array)
	default:
		return nil, fmt.Errorf("unknown aggregation operation: %s", operation)
	}
}

func (h *DataTransformHandler) formatData(data interface{}, config map[string]interface{}) (interface{}, error) {
	format, ok := config["format"].(string)
	if !ok {
		return data, nil
	}

	switch format {
	case "json":
		return json.Marshal(data)
	case "string":
		return fmt.Sprintf("%v", data), nil
	default:
		return data, nil
	}
}

func (h *DataTransformHandler) getDataSize(data interface{}) int {
	// Simplified size calculation
	dataStr := fmt.Sprintf("%v", data)
	return len(dataStr)
}

func (h *DataTransformHandler) evaluateFilterCondition(item interface{}, condition string) bool {
	// Simplified condition evaluation - in real implementation would use expression parser
	return true // For now, pass all items
}

func (h *DataTransformHandler) sumArray(array []interface{}) (float64, error) {
	sum := 0.0
	for _, item := range array {
		if num, ok := item.(float64); ok {
			sum += num
		} else if num, ok := item.(int); ok {
			sum += float64(num)
		}
	}
	return sum, nil
}

func (h *DataTransformHandler) averageArray(array []interface{}) (float64, error) {
	if len(array) == 0 {
		return 0, nil
	}
	sum, err := h.sumArray(array)
	if err != nil {
		return 0, err
	}
	return sum / float64(len(array)), nil
}

func (h *DataTransformHandler) maxArray(array []interface{}) (interface{}, error) {
	if len(array) == 0 {
		return nil, fmt.Errorf("array is empty")
	}

	max := array[0]
	for _, item := range array[1:] {
		if h.isGreater(item, max) {
			max = item
		}
	}
	return max, nil
}

func (h *DataTransformHandler) minArray(array []interface{}) (interface{}, error) {
	if len(array) == 0 {
		return nil, fmt.Errorf("array is empty")
	}

	min := array[0]
	for _, item := range array[1:] {
		if h.isGreater(min, item) {
			min = item
		}
	}
	return min, nil
}

func (h *DataTransformHandler) isGreater(a, b interface{}) bool {
	// Simplified comparison
	aNum, aOk := a.(float64)
	bNum, bOk := b.(float64)
	if aOk && bOk {
		return aNum > bNum
	}

	aStr := fmt.Sprintf("%v", a)
	bStr := fmt.Sprintf("%v", b)
	return aStr > bStr
}

// ValidationHandler implementation

func (h *ValidationHandler) Execute(ctx context.Context, step *PipelineStep, inputs map[string]interface{}) (map[string]interface{}, error) {
	validationConfig, ok := step.Config["validation"].(map[string]interface{})
	if !ok {
		return nil, fmt.Errorf("validation configuration not found")
	}

	// Get data to validate
	data, ok := inputs["data"]
	if !ok {
		return nil, fmt.Errorf("data to validate not found")
	}

	// Perform validation
	validationResult, err := h.performValidation(data, validationConfig)
	if err != nil {
		return nil, fmt.Errorf("validation failed: %w", err)
	}

	outputs := map[string]interface{}{
		"valid":           validationResult.Valid,
		"errors":          validationResult.Errors,
		"warnings":        validationResult.Warnings,
		"validated_data":  data,
		"validation_time": time.Now(),
	}

	return outputs, nil
}

func (h *ValidationHandler) Validate(step *PipelineStep) error {
	_, ok := step.Config["validation"].(map[string]interface{})
	if !ok {
		return fmt.Errorf("validation configuration is required")
	}
	return nil
}

func (h *ValidationHandler) GetRequiredInputs() []string {
	return []string{"data"}
}

func (h *ValidationHandler) GetProducedOutputs() []string {
	return []string{"valid", "errors", "warnings", "validated_data", "validation_time"}
}

func (h *ValidationHandler) performValidation(data interface{}, config map[string]interface{}) (*ValidationResult, error) {
	result := &ValidationResult{
		Valid:    true,
		Errors:   make([]ValidationError, 0),
		Warnings: make([]ValidationWarning, 0),
	}

	// Apply validation rules
	if rules, ok := config["rules"].([]interface{}); ok {
		for _, rule := range rules {
			if ruleMap, ok := rule.(map[string]interface{}); ok {
				h.applyValidationRule(data, ruleMap, result)
			}
		}
	}

	result.Valid = len(result.Errors) == 0

	return result, nil
}

func (h *ValidationHandler) applyValidationRule(data interface{}, rule map[string]interface{}, result *ValidationResult) {
	ruleType, ok := rule["type"].(string)
	if !ok {
		return
	}

	switch ruleType {
	case "not_null":
		if data == nil {
			result.Errors = append(result.Errors, ValidationError{
				Code:     "NULL_VALUE",
				Message:  "Value cannot be null",
				Severity: "error",
			})
		}
	case "min_length":
		if minLen, ok := rule["value"].(float64); ok {
			if str := fmt.Sprintf("%v", data); len(str) < int(minLen) {
				result.Errors = append(result.Errors, ValidationError{
					Code:     "MIN_LENGTH",
					Message:  fmt.Sprintf("Value length %d is less than minimum %d", len(str), int(minLen)),
					Severity: "error",
				})
			}
		}
	case "max_length":
		if maxLen, ok := rule["value"].(float64); ok {
			if str := fmt.Sprintf("%v", data); len(str) > int(maxLen) {
				result.Errors = append(result.Errors, ValidationError{
					Code:     "MAX_LENGTH",
					Message:  fmt.Sprintf("Value length %d exceeds maximum %d", len(str), int(maxLen)),
					Severity: "error",
				})
			}
		}
	case "pattern":
		if pattern, ok := rule["value"].(string); ok {
			if str := fmt.Sprintf("%v", data); !strings.Contains(str, pattern) {
				result.Warnings = append(result.Warnings, ValidationWarning{
					Code:    "PATTERN_MISMATCH",
					Message: fmt.Sprintf("Value does not match pattern: %s", pattern),
				})
			}
		}
	}
}

// AggregationHandler implementation

func (h *AggregationHandler) Execute(ctx context.Context, step *PipelineStep, inputs map[string]interface{}) (map[string]interface{}, error) {
	aggregationConfig, ok := step.Config["aggregation"].(map[string]interface{})
	if !ok {
		return nil, fmt.Errorf("aggregation configuration not found")
	}

	// Get data to aggregate
	data, ok := inputs["data"]
	if !ok {
		return nil, fmt.Errorf("data to aggregate not found")
	}

	// Perform aggregation
	result, err := h.performAggregation(data, aggregationConfig)
	if err != nil {
		return nil, fmt.Errorf("aggregation failed: %w", err)
	}

	outputs := map[string]interface{}{
		"aggregated_result": result,
		"aggregation_time":  time.Now(),
		"input_size":        h.getInputSize(data),
	}

	return outputs, nil
}

func (h *AggregationHandler) Validate(step *PipelineStep) error {
	_, ok := step.Config["aggregation"].(map[string]interface{})
	if !ok {
		return fmt.Errorf("aggregation configuration is required")
	}
	return nil
}

func (h *AggregationHandler) GetRequiredInputs() []string {
	return []string{"data"}
}

func (h *AggregationHandler) GetProducedOutputs() []string {
	return []string{"aggregated_result", "aggregation_time", "input_size"}
}

func (h *AggregationHandler) performAggregation(data interface{}, config map[string]interface{}) (interface{}, error) {
	operation, ok := config["operation"].(string)
	if !ok {
		return nil, fmt.Errorf("aggregation operation is required")
	}

	switch operation {
	case "collect":
		return h.collectResults(data, config)
	case "merge":
		return h.mergeResults(data, config)
	case "summarize":
		return h.summarizeResults(data, config)
	case "group_by":
		return h.groupResults(data, config)
	default:
		return nil, fmt.Errorf("unknown aggregation operation: %s", operation)
	}
}

func (h *AggregationHandler) collectResults(data interface{}, config map[string]interface{}) (interface{}, error) {
	// Collect all results into an array
	if array, ok := data.([]interface{}); ok {
		return array, nil
	}
	return []interface{}{data}, nil
}

func (h *AggregationHandler) mergeResults(data interface{}, config map[string]interface{}) (interface{}, error) {
	// Merge objects or concatenate arrays
	if array, ok := data.([]interface{}); ok {
		if len(array) == 0 {
			return nil, nil
		}

		// If first element is an object, merge all objects
		if _, ok := array[0].(map[string]interface{}); ok {
			merged := make(map[string]interface{})
			for _, item := range array {
				if obj, ok := item.(map[string]interface{}); ok {
					for key, value := range obj {
						merged[key] = value
					}
				}
			}
			return merged, nil
		}
	}

	return data, nil
}

func (h *AggregationHandler) summarizeResults(data interface{}, config map[string]interface{}) (interface{}, error) {
	// Create a summary of the data
	summary := map[string]interface{}{
		"type":  fmt.Sprintf("%T", data),
		"count": 1,
	}

	if array, ok := data.([]interface{}); ok {
		summary["count"] = len(array)
		summary["sample"] = array[0:min(len(array), 3)] // First 3 items as sample
	}

	if obj, ok := data.(map[string]interface{}); ok {
		summary["keys"] = len(obj)
		keys := make([]string, 0, len(obj))
		for key := range obj {
			keys = append(keys, key)
		}
		summary["field_names"] = keys
	}

	return summary, nil
}

func (h *AggregationHandler) groupResults(data interface{}, config map[string]interface{}) (interface{}, error) {
	groupBy, ok := config["group_by"].(string)
	if !ok {
		return nil, fmt.Errorf("group_by field is required")
	}

	array, ok := data.([]interface{})
	if !ok {
		return nil, fmt.Errorf("data must be an array for grouping")
	}

	groups := make(map[string][]interface{})
	for _, item := range array {
		if obj, ok := item.(map[string]interface{}); ok {
			key := fmt.Sprintf("%v", obj[groupBy])
			groups[key] = append(groups[key], item)
		}
	}

	return groups, nil
}

func (h *AggregationHandler) getInputSize(data interface{}) int {
	if array, ok := data.([]interface{}); ok {
		return len(array)
	}
	return 1
}

// CustomHandler implementation

func (h *CustomHandler) Execute(ctx context.Context, step *PipelineStep, inputs map[string]interface{}) (map[string]interface{}, error) {
	customConfig, ok := step.Config["custom"].(map[string]interface{})
	if !ok {
		return nil, fmt.Errorf("custom configuration not found")
	}

	handler, ok := customConfig["handler"].(string)
	if !ok {
		return nil, fmt.Errorf("custom handler not specified")
	}

	// Execute custom logic based on handler type
	result, err := h.executeCustomLogic(handler, inputs, customConfig)
	if err != nil {
		return nil, fmt.Errorf("custom execution failed: %w", err)
	}

	outputs := map[string]interface{}{
		"result":         result,
		"handler_used":   handler,
		"execution_time": time.Now(),
	}

	return outputs, nil
}

func (h *CustomHandler) Validate(step *PipelineStep) error {
	customConfig, ok := step.Config["custom"].(map[string]interface{})
	if !ok {
		return fmt.Errorf("custom configuration is required")
	}

	if _, ok := customConfig["handler"].(string); !ok {
		return fmt.Errorf("custom handler is required")
	}

	return nil
}

func (h *CustomHandler) GetRequiredInputs() []string {
	return []string{} // Custom steps can have any inputs
}

func (h *CustomHandler) GetProducedOutputs() []string {
	return []string{"result", "handler_used", "execution_time"}
}

func (h *CustomHandler) executeCustomLogic(handler string, inputs map[string]interface{}, config map[string]interface{}) (interface{}, error) {
	switch handler {
	case "echo":
		return inputs, nil
	case "delay":
		if duration, ok := config["duration"].(float64); ok {
			time.Sleep(time.Duration(duration) * time.Millisecond)
		}
		return map[string]interface{}{"status": "completed"}, nil
	case "random":
		return map[string]interface{}{
			"random_number": time.Now().UnixNano() % 1000,
			"timestamp":     time.Now(),
		}, nil
	default:
		return nil, fmt.Errorf("unknown custom handler: %s", handler)
	}
}

// Helper function
func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
