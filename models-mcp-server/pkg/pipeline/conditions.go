package pipeline

import (
	"context"
	"encoding/json"
	"fmt"
	"reflect"
	"strconv"
	"strings"
	"time"
)

// ConditionEngine handles conditional execution logic for pipeline steps
type ConditionEngine struct {
	functions map[string]ConditionFunction
	variables map[string]interface{}
}

// ConditionFunction represents a function that can be used in conditions
type ConditionFunction func(args []interface{}) (interface{}, error)

// ConditionResult represents the result of condition evaluation
type ConditionResult struct {
	ShouldExecute bool                   `json:"should_execute"`
	Reason        string                 `json:"reason"`
	Variables     map[string]interface{} `json:"variables,omitempty"`
	Errors        []string               `json:"errors,omitempty"`
}

// ConditionExpression represents a conditional expression
type ConditionExpression struct {
	Type      string                 `json:"type"` // "simple", "complex", "script"
	Field     string                 `json:"field,omitempty"`
	Operator  string                 `json:"operator,omitempty"`
	Value     interface{}            `json:"value,omitempty"`
	Logic     string                 `json:"logic,omitempty"` // "and", "or", "not"
	Children  []ConditionExpression  `json:"children,omitempty"`
	Script    string                 `json:"script,omitempty"`
	Variables map[string]interface{} `json:"variables,omitempty"`
}

// NewConditionEngine creates a new condition engine with built-in functions
func NewConditionEngine() *ConditionEngine {
	engine := &ConditionEngine{
		functions: make(map[string]ConditionFunction),
		variables: make(map[string]interface{}),
	}

	// Register built-in functions
	engine.registerBuiltinFunctions()

	return engine
}

// registerBuiltinFunctions registers standard condition functions
func (ce *ConditionEngine) registerBuiltinFunctions() {
	// String functions
	ce.functions["contains"] = func(args []interface{}) (interface{}, error) {
		if len(args) != 2 {
			return false, fmt.Errorf("contains requires 2 arguments")
		}
		str1, ok1 := args[0].(string)
		str2, ok2 := args[1].(string)
		if !ok1 || !ok2 {
			return false, fmt.Errorf("contains requires string arguments")
		}
		return strings.Contains(str1, str2), nil
	}

	ce.functions["startsWith"] = func(args []interface{}) (interface{}, error) {
		if len(args) != 2 {
			return false, fmt.Errorf("startsWith requires 2 arguments")
		}
		str1, ok1 := args[0].(string)
		str2, ok2 := args[1].(string)
		if !ok1 || !ok2 {
			return false, fmt.Errorf("startsWith requires string arguments")
		}
		return strings.HasPrefix(str1, str2), nil
	}

	ce.functions["endsWith"] = func(args []interface{}) (interface{}, error) {
		if len(args) != 2 {
			return false, fmt.Errorf("endsWith requires 2 arguments")
		}
		str1, ok1 := args[0].(string)
		str2, ok2 := args[1].(string)
		if !ok1 || !ok2 {
			return false, fmt.Errorf("endsWith requires string arguments")
		}
		return strings.HasSuffix(str1, str2), nil
	}

	// Numeric functions
	ce.functions["greater"] = func(args []interface{}) (interface{}, error) {
		if len(args) != 2 {
			return false, fmt.Errorf("greater requires 2 arguments")
		}
		v1, err1 := toFloat64(args[0])
		v2, err2 := toFloat64(args[1])
		if err1 != nil || err2 != nil {
			return false, fmt.Errorf("greater requires numeric arguments")
		}
		return v1 > v2, nil
	}

	ce.functions["less"] = func(args []interface{}) (interface{}, error) {
		if len(args) != 2 {
			return false, fmt.Errorf("less requires 2 arguments")
		}
		v1, err1 := toFloat64(args[0])
		v2, err2 := toFloat64(args[1])
		if err1 != nil || err2 != nil {
			return false, fmt.Errorf("less requires numeric arguments")
		}
		return v1 < v2, nil
	}

	ce.functions["equals"] = func(args []interface{}) (interface{}, error) {
		if len(args) != 2 {
			return false, fmt.Errorf("equals requires 2 arguments")
		}
		return reflect.DeepEqual(args[0], args[1]), nil
	}

	// Time functions
	ce.functions["isWeekday"] = func(args []interface{}) (interface{}, error) {
		now := time.Now()
		weekday := now.Weekday()
		return weekday >= time.Monday && weekday <= time.Friday, nil
	}

	ce.functions["isBusinessHours"] = func(args []interface{}) (interface{}, error) {
		now := time.Now()
		hour := now.Hour()
		return hour >= 9 && hour <= 17, nil
	}

	// Model/Pipeline specific functions
	ce.functions["hasAccuracy"] = func(args []interface{}) (interface{}, error) {
		if len(args) != 2 {
			return false, fmt.Errorf("hasAccuracy requires 2 arguments")
		}

		modelName, ok1 := args[0].(string)
		threshold, err := toFloat64(args[1])
		if !ok1 || err != nil {
			return false, fmt.Errorf("hasAccuracy requires model name and threshold")
		}

		// Placeholder - would check model metrics in real implementation
		_ = modelName
		return threshold > 0.8, nil
	}

	ce.functions["hasCostBudget"] = func(args []interface{}) (interface{}, error) {
		if len(args) != 1 {
			return false, fmt.Errorf("hasCostBudget requires 1 argument")
		}

		budget, err := toFloat64(args[0])
		if err != nil {
			return false, fmt.Errorf("hasCostBudget requires numeric budget")
		}

		// Placeholder - would check current costs in real implementation
		return budget > 100.0, nil
	}
}

// RegisterFunction allows custom condition functions to be registered
func (ce *ConditionEngine) RegisterFunction(name string, fn ConditionFunction) {
	ce.functions[name] = fn
}

// SetVariable sets a variable that can be used in conditions
func (ce *ConditionEngine) SetVariable(name string, value interface{}) {
	ce.variables[name] = value
}

// SetVariables sets multiple variables at once
func (ce *ConditionEngine) SetVariables(vars map[string]interface{}) {
	for k, v := range vars {
		ce.variables[k] = v
	}
}

// EvaluateCondition evaluates a step condition and determines if it should execute
func (ce *ConditionEngine) EvaluateCondition(ctx context.Context, condition *StepCondition, stepContext map[string]interface{}) (*ConditionResult, error) {
	if condition == nil {
		return &ConditionResult{
			ShouldExecute: true,
			Reason:        "No condition specified",
		}, nil
	}

	// Merge step context with engine variables
	evalContext := make(map[string]interface{})
	for k, v := range ce.variables {
		evalContext[k] = v
	}
	for k, v := range stepContext {
		evalContext[k] = v
	}
	for k, v := range condition.Variables {
		evalContext[k] = v
	}

	// Parse condition expression
	var expr ConditionExpression
	if err := json.Unmarshal([]byte(condition.Expression), &expr); err != nil {
		// Try simple expression format
		result, err := ce.evaluateSimpleExpression(condition.Expression, evalContext)
		if err != nil {
			return &ConditionResult{
				ShouldExecute: false,
				Reason:        fmt.Sprintf("Failed to parse condition: %v", err),
				Errors:        []string{err.Error()},
			}, nil
		}

		return &ConditionResult{
			ShouldExecute: result,
			Reason:        fmt.Sprintf("Simple condition result: %v", result),
			Variables:     evalContext,
		}, nil
	}

	// Evaluate complex expression
	result, err := ce.evaluateExpression(&expr, evalContext)
	if err != nil {
		return &ConditionResult{
			ShouldExecute: false,
			Reason:        fmt.Sprintf("Condition evaluation failed: %v", err),
			Errors:        []string{err.Error()},
		}, nil
	}

	shouldExecute, ok := result.(bool)
	if !ok {
		return &ConditionResult{
			ShouldExecute: false,
			Reason:        "Condition did not return boolean result",
			Errors:        []string{"Non-boolean condition result"},
		}, nil
	}

	return &ConditionResult{
		ShouldExecute: shouldExecute,
		Reason:        fmt.Sprintf("Complex condition result: %v", shouldExecute),
		Variables:     evalContext,
	}, nil
}

// evaluateSimpleExpression handles simple string-based conditions
func (ce *ConditionEngine) evaluateSimpleExpression(expression string, context map[string]interface{}) (bool, error) {
	// Handle simple variable references
	if value, exists := context[expression]; exists {
		if boolVal, ok := value.(bool); ok {
			return boolVal, nil
		}
		return value != nil, nil
	}

	// Handle simple comparisons like "accuracy > 0.8"
	parts := strings.Fields(expression)
	if len(parts) == 3 {
		left := parts[0]
		operator := parts[1]
		right := parts[2]

		leftVal, exists := context[left]
		if !exists {
			return false, fmt.Errorf("variable %s not found", left)
		}

		return ce.evaluateComparison(leftVal, operator, right)
	}

	return false, fmt.Errorf("unsupported simple expression: %s", expression)
}

// evaluateExpression evaluates a complex condition expression
func (ce *ConditionEngine) evaluateExpression(expr *ConditionExpression, context map[string]interface{}) (interface{}, error) {
	switch expr.Type {
	case "simple":
		return ce.evaluateSimpleComparison(expr, context)
	case "complex":
		return ce.evaluateComplexExpression(expr, context)
	case "script":
		return ce.evaluateScript(expr, context)
	default:
		return false, fmt.Errorf("unsupported expression type: %s", expr.Type)
	}
}

// evaluateSimpleComparison evaluates a simple field comparison
func (ce *ConditionEngine) evaluateSimpleComparison(expr *ConditionExpression, context map[string]interface{}) (interface{}, error) {
	value, exists := context[expr.Field]
	if !exists {
		return false, fmt.Errorf("field %s not found in context", expr.Field)
	}

	return ce.evaluateComparison(value, expr.Operator, expr.Value)
}

// evaluateComplexExpression evaluates expressions with logical operators
func (ce *ConditionEngine) evaluateComplexExpression(expr *ConditionExpression, context map[string]interface{}) (interface{}, error) {
	if len(expr.Children) == 0 {
		return false, fmt.Errorf("complex expression has no children")
	}

	switch expr.Logic {
	case "and":
		for _, child := range expr.Children {
			result, err := ce.evaluateExpression(&child, context)
			if err != nil {
				return false, err
			}
			if boolResult, ok := result.(bool); !ok || !boolResult {
				return false, nil
			}
		}
		return true, nil

	case "or":
		for _, child := range expr.Children {
			result, err := ce.evaluateExpression(&child, context)
			if err != nil {
				continue // Continue checking other conditions
			}
			if boolResult, ok := result.(bool); ok && boolResult {
				return true, nil
			}
		}
		return false, nil

	case "not":
		if len(expr.Children) != 1 {
			return false, fmt.Errorf("not operator requires exactly one child")
		}
		result, err := ce.evaluateExpression(&expr.Children[0], context)
		if err != nil {
			return false, err
		}
		if boolResult, ok := result.(bool); ok {
			return !boolResult, nil
		}
		return false, fmt.Errorf("not operator requires boolean operand")

	default:
		return false, fmt.Errorf("unsupported logic operator: %s", expr.Logic)
	}
}

// evaluateScript evaluates a script-based condition (simplified version)
func (ce *ConditionEngine) evaluateScript(expr *ConditionExpression, context map[string]interface{}) (interface{}, error) {
	// This is a simplified script evaluator
	// In a production system, you might want to use a proper expression language
	// like goja (JavaScript) or go-lua

	script := expr.Script

	// Simple variable substitution
	for key, value := range context {
		placeholder := fmt.Sprintf("{{%s}}", key)
		var replacement string

		switch v := value.(type) {
		case string:
			replacement = fmt.Sprintf(`"%s"`, v)
		case bool:
			replacement = strconv.FormatBool(v)
		case float64:
			replacement = strconv.FormatFloat(v, 'f', -1, 64)
		case int:
			replacement = strconv.Itoa(v)
		default:
			replacement = fmt.Sprintf(`"%v"`, v)
		}

		script = strings.ReplaceAll(script, placeholder, replacement)
	}

	// Simple evaluation for basic expressions
	if script == "true" {
		return true, nil
	}
	if script == "false" {
		return false, nil
	}

	return false, fmt.Errorf("script evaluation not fully implemented: %s", script)
}

// evaluateComparison performs a comparison between two values
func (ce *ConditionEngine) evaluateComparison(left interface{}, operator string, right interface{}) (bool, error) {
	switch operator {
	case "==", "equals":
		return reflect.DeepEqual(left, right), nil
	case "!=", "not_equals":
		return !reflect.DeepEqual(left, right), nil
	case ">", "greater":
		return ce.numericComparison(left, right, func(a, b float64) bool { return a > b })
	case ">=", "greater_equals":
		return ce.numericComparison(left, right, func(a, b float64) bool { return a >= b })
	case "<", "less":
		return ce.numericComparison(left, right, func(a, b float64) bool { return a < b })
	case "<=", "less_equals":
		return ce.numericComparison(left, right, func(a, b float64) bool { return a <= b })
	case "contains":
		return ce.stringComparison(left, right, strings.Contains)
	case "starts_with":
		return ce.stringComparison(left, right, strings.HasPrefix)
	case "ends_with":
		return ce.stringComparison(left, right, strings.HasSuffix)
	case "in":
		return ce.inComparison(left, right)
	default:
		return false, fmt.Errorf("unsupported operator: %s", operator)
	}
}

// numericComparison performs numeric comparisons
func (ce *ConditionEngine) numericComparison(left, right interface{}, compareFn func(float64, float64) bool) (bool, error) {
	leftNum, err1 := toFloat64(left)
	rightNum, err2 := toFloat64(right)

	if err1 != nil || err2 != nil {
		return false, fmt.Errorf("numeric comparison requires numeric values")
	}

	return compareFn(leftNum, rightNum), nil
}

// stringComparison performs string comparisons
func (ce *ConditionEngine) stringComparison(left, right interface{}, compareFn func(string, string) bool) (bool, error) {
	leftStr, ok1 := left.(string)
	rightStr, ok2 := right.(string)

	if !ok1 || !ok2 {
		return false, fmt.Errorf("string comparison requires string values")
	}

	return compareFn(leftStr, rightStr), nil
}

// inComparison checks if left value is in right array
func (ce *ConditionEngine) inComparison(left, right interface{}) (bool, error) {
	rightArray, ok := right.([]interface{})
	if !ok {
		return false, fmt.Errorf("in operator requires array on right side")
	}

	for _, item := range rightArray {
		if reflect.DeepEqual(left, item) {
			return true, nil
		}
	}

	return false, nil
}

// toFloat64 converts various numeric types to float64
func toFloat64(value interface{}) (float64, error) {
	switch v := value.(type) {
	case float64:
		return v, nil
	case float32:
		return float64(v), nil
	case int:
		return float64(v), nil
	case int32:
		return float64(v), nil
	case int64:
		return float64(v), nil
	case string:
		return strconv.ParseFloat(v, 64)
	default:
		return 0, fmt.Errorf("cannot convert %T to float64", value)
	}
}

// GetAvailableFunctions returns a list of available condition functions
func (ce *ConditionEngine) GetAvailableFunctions() []string {
	functions := make([]string, 0, len(ce.functions))
	for name := range ce.functions {
		functions = append(functions, name)
	}
	return functions
}

// GetVariables returns the current variable context
func (ce *ConditionEngine) GetVariables() map[string]interface{} {
	result := make(map[string]interface{})
	for k, v := range ce.variables {
		result[k] = v
	}
	return result
}
