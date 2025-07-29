package pipeline

import (
	"context"
	"fmt"
	"strings"
	"sync"
	"time"
)

// Executor executes individual pipeline steps
type Executor struct {
	orchestrator *Orchestrator
	stepHandlers map[StepType]StepHandler
	mutex        sync.RWMutex
}

// StepHandler defines the interface for step execution handlers
type StepHandler interface {
	Execute(ctx context.Context, step *PipelineStep, inputs map[string]interface{}) (map[string]interface{}, error)
	Validate(step *PipelineStep) error
	GetRequiredInputs() []string
	GetProducedOutputs() []string
}

// ExecutionGraph represents the execution dependency graph
type ExecutionGraph struct {
	Nodes map[string]*GraphNode
	Edges map[string][]string
}

// GraphNode represents a node in the execution graph
type GraphNode struct {
	StepID       string
	Step         *PipelineStep
	Dependencies []string
	Status       ExecutionStatus
	StartTime    *time.Time
	EndTime      *time.Time
	Error        error
}

// NewExecutor creates a new pipeline executor
func NewExecutor(orchestrator *Orchestrator) *Executor {
	executor := &Executor{
		orchestrator: orchestrator,
		stepHandlers: make(map[StepType]StepHandler),
	}

	// Register default step handlers
	executor.registerDefaultHandlers()

	return executor
}

// Execute executes a complete pipeline
func (e *Executor) Execute(ctx context.Context, pipeline *Pipeline, execution *PipelineExecution) error {
	execution.Status = ExecutionStatusRunning

	// Build execution graph
	graph, err := e.buildExecutionGraph(pipeline)
	if err != nil {
		return fmt.Errorf("failed to build execution graph: %w", err)
	}

	// Validate execution graph
	if err := e.validateExecutionGraph(graph); err != nil {
		return fmt.Errorf("execution graph validation failed: %w", err)
	}

	// Execute steps according to dependencies
	return e.executeGraph(ctx, graph, execution, pipeline)
}

// buildExecutionGraph builds the execution dependency graph
func (e *Executor) buildExecutionGraph(pipeline *Pipeline) (*ExecutionGraph, error) {
	graph := &ExecutionGraph{
		Nodes: make(map[string]*GraphNode),
		Edges: make(map[string][]string),
	}

	// Create nodes for each step
	for _, step := range pipeline.Steps {
		node := &GraphNode{
			StepID:       step.ID,
			Step:         &step,
			Dependencies: step.Dependencies,
			Status:       ExecutionStatusPending,
		}
		graph.Nodes[step.ID] = node
		graph.Edges[step.ID] = step.Dependencies
	}

	return graph, nil
}

// validateExecutionGraph validates the execution graph for cycles and missing dependencies
func (e *Executor) validateExecutionGraph(graph *ExecutionGraph) error {
	// Check for missing dependencies
	for stepID, deps := range graph.Edges {
		for _, dep := range deps {
			if _, exists := graph.Nodes[dep]; !exists {
				return fmt.Errorf("step %s depends on non-existent step %s", stepID, dep)
			}
		}
	}

	// Check for cycles using DFS
	visited := make(map[string]bool)
	recStack := make(map[string]bool)

	for stepID := range graph.Nodes {
		if !visited[stepID] {
			if e.hasCycle(stepID, graph, visited, recStack) {
				return fmt.Errorf("circular dependency detected involving step %s", stepID)
			}
		}
	}

	return nil
}

// hasCycle detects cycles in the execution graph using DFS
func (e *Executor) hasCycle(stepID string, graph *ExecutionGraph, visited, recStack map[string]bool) bool {
	visited[stepID] = true
	recStack[stepID] = true

	for _, dep := range graph.Edges[stepID] {
		if !visited[dep] {
			if e.hasCycle(dep, graph, visited, recStack) {
				return true
			}
		} else if recStack[dep] {
			return true
		}
	}

	recStack[stepID] = false
	return false
}

// executeGraph executes the pipeline according to the dependency graph
func (e *Executor) executeGraph(ctx context.Context, graph *ExecutionGraph, execution *PipelineExecution, pipeline *Pipeline) error {
	stepOutputs := make(map[string]map[string]interface{})
	var wg sync.WaitGroup
	errorChan := make(chan error, len(graph.Nodes))

	// Continue execution until all steps are complete or error occurs
	for {
		readySteps := e.getReadySteps(graph, stepOutputs)
		if len(readySteps) == 0 {
			break // No more steps to execute
		}

		// Execute ready steps
		for _, stepID := range readySteps {
			wg.Add(1)
			go func(id string) {
				defer wg.Done()

				node := graph.Nodes[id]
				step := node.Step

				// Check if step should be executed based on condition
				if step.Condition != nil {
					shouldExecute, err := e.evaluateCondition(step.Condition, execution.Variables, stepOutputs)
					if err != nil {
						errorChan <- fmt.Errorf("failed to evaluate condition for step %s: %w", id, err)
						return
					}
					if !shouldExecute {
						node.Status = ExecutionStatusCompleted
						e.logStepEvent(execution, id, "Step skipped due to condition")
						return
					}
				}

				// Execute step
				err := e.executeStep(ctx, step, execution, stepOutputs)
				if err != nil {
					node.Status = ExecutionStatusFailed
					node.Error = err

					// Handle error based on pipeline error policy
					if !step.Optional && pipeline.Configuration.ErrorPolicy.Mode == "fail_fast" {
						errorChan <- fmt.Errorf("step %s failed: %w", id, err)
						return
					}

					e.logStepEvent(execution, id, fmt.Sprintf("Step failed: %v", err))
				} else {
					node.Status = ExecutionStatusCompleted
					e.logStepEvent(execution, id, "Step completed successfully")
				}
			}(stepID)
		}

		// Wait for current batch to complete
		wg.Wait()

		// Check for errors
		select {
		case err := <-errorChan:
			return err
		default:
		}

		// Check if all steps are complete
		if e.allStepsComplete(graph) {
			break
		}
	}

	// Generate final results
	execution.Results = e.generateExecutionResults(graph, stepOutputs, execution)

	return nil
}

// getReadySteps returns steps that are ready to execute (all dependencies satisfied)
func (e *Executor) getReadySteps(graph *ExecutionGraph, stepOutputs map[string]map[string]interface{}) []string {
	var ready []string

	for stepID, node := range graph.Nodes {
		if node.Status != ExecutionStatusPending {
			continue
		}

		// Check if all dependencies are satisfied
		allDepsSatisfied := true
		for _, dep := range node.Dependencies {
			depNode := graph.Nodes[dep]
			if depNode.Status != ExecutionStatusCompleted {
				allDepsSatisfied = false
				break
			}
		}

		if allDepsSatisfied {
			ready = append(ready, stepID)
		}
	}

	return ready
}

// executeStep executes a single pipeline step
func (e *Executor) executeStep(ctx context.Context, step *PipelineStep, execution *PipelineExecution, stepOutputs map[string]map[string]interface{}) error {
	startTime := time.Now()

	// Create step execution record
	stepExecution := &StepExecution{
		ID:        fmt.Sprintf("%s-%s", execution.ID, step.ID),
		StepID:    step.ID,
		Status:    ExecutionStatusRunning,
		StartTime: startTime,
		Inputs:    make(map[string]interface{}),
		Outputs:   make(map[string]interface{}),
		Logs:      make([]ExecutionLog, 0),
	}

	execution.Steps[step.ID] = stepExecution

	// Prepare step inputs
	inputs, err := e.prepareStepInputs(step, execution.Variables, stepOutputs)
	if err != nil {
		return fmt.Errorf("failed to prepare inputs: %w", err)
	}
	stepExecution.Inputs = inputs

	// Get step handler
	handler, exists := e.stepHandlers[step.Type]
	if !exists {
		return fmt.Errorf("no handler found for step type: %s", step.Type)
	}

	// Execute step with timeout
	stepCtx := ctx
	if step.Timeout > 0 {
		var cancel context.CancelFunc
		stepCtx, cancel = context.WithTimeout(ctx, step.Timeout)
		defer cancel()
	}

	// Execute step with retry logic
	var outputs map[string]interface{}
	err = e.executeWithRetry(stepCtx, func() error {
		var execErr error
		outputs, execErr = handler.Execute(stepCtx, step, inputs)
		return execErr
	}, step.Retry)

	// Record end time and duration
	endTime := time.Now()
	stepExecution.EndTime = &endTime
	stepExecution.Duration = endTime.Sub(startTime)

	if err != nil {
		stepExecution.Status = ExecutionStatusFailed
		stepExecution.Error = &ExecutionError{
			Code:      "STEP_EXECUTION_FAILED",
			Message:   err.Error(),
			StepID:    step.ID,
			Type:      "step_error",
			Timestamp: endTime,
			Retryable: true,
		}
		return err
	}

	// Record outputs
	stepExecution.Status = ExecutionStatusCompleted
	stepExecution.Outputs = outputs
	stepOutputs[step.ID] = outputs

	return nil
}

// prepareStepInputs prepares inputs for step execution
func (e *Executor) prepareStepInputs(step *PipelineStep, variables map[string]interface{}, stepOutputs map[string]map[string]interface{}) (map[string]interface{}, error) {
	inputs := make(map[string]interface{})

	for _, input := range step.Inputs {
		var value interface{}
		var err error

		// Resolve input value from source
		if input.Source != "" {
			value, err = e.resolveInputSource(input.Source, variables, stepOutputs)
			if err != nil {
				if input.Required {
					return nil, fmt.Errorf("failed to resolve required input %s: %w", input.Name, err)
				}
				value = input.Default
			}
		} else {
			value = input.Default
		}

		// Validate input if validation rules are defined
		if input.Validation != nil {
			if err := e.validateInput(input, value); err != nil {
				return nil, fmt.Errorf("input validation failed for %s: %w", input.Name, err)
			}
		}

		inputs[input.Name] = value
	}

	return inputs, nil
}

// resolveInputSource resolves an input source to its actual value
func (e *Executor) resolveInputSource(source string, variables map[string]interface{}, stepOutputs map[string]map[string]interface{}) (interface{}, error) {
	// Parse source (format: step_id.output_name or variable_name)
	if len(source) == 0 {
		return nil, fmt.Errorf("empty source")
	}

	// Check if it's a step output reference
	if strings.Contains(source, ".") {
		parts := strings.SplitN(source, ".", 2)
		if len(parts) != 2 {
			return nil, fmt.Errorf("invalid step output reference: %s", source)
		}

		stepID := parts[0]
		outputName := parts[1]

		stepOutput, exists := stepOutputs[stepID]
		if !exists {
			return nil, fmt.Errorf("step output not found: %s", stepID)
		}

		value, exists := stepOutput[outputName]
		if !exists {
			return nil, fmt.Errorf("output %s not found in step %s", outputName, stepID)
		}

		return value, nil
	}

	// Check if it's a variable reference
	value, exists := variables[source]
	if !exists {
		return nil, fmt.Errorf("variable not found: %s", source)
	}

	return value, nil
}

// validateInput validates an input value against validation rules
func (e *Executor) validateInput(input StepInput, value interface{}) error {
	if input.Validation == nil {
		return nil
	}

	// Apply validation rules
	for _, rule := range input.Validation.Rules {
		if err := e.applyValidationRule(rule, value); err != nil {
			return err
		}
	}

	return nil
}

// applyValidationRule applies a single validation rule
func (e *Executor) applyValidationRule(rule ValidationRule, value interface{}) error {
	switch rule.Type {
	case "required":
		if value == nil {
			return fmt.Errorf("value is required")
		}
	case "type":
		expectedType := rule.Parameter.(string)
		if !e.isTypeValid(value, expectedType) {
			return fmt.Errorf("expected type %s, got %T", expectedType, value)
		}
	case "min_length":
		if str, ok := value.(string); ok {
			minLen := rule.Parameter.(int)
			if len(str) < minLen {
				return fmt.Errorf("string length %d is less than minimum %d", len(str), minLen)
			}
		}
	case "max_length":
		if str, ok := value.(string); ok {
			maxLen := rule.Parameter.(int)
			if len(str) > maxLen {
				return fmt.Errorf("string length %d exceeds maximum %d", len(str), maxLen)
			}
		}
	}

	return nil
}

// isTypeValid checks if a value matches the expected type
func (e *Executor) isTypeValid(value interface{}, expectedType string) bool {
	switch expectedType {
	case "string":
		_, ok := value.(string)
		return ok
	case "int":
		_, ok := value.(int)
		return ok
	case "float":
		_, ok := value.(float64)
		return ok
	case "bool":
		_, ok := value.(bool)
		return ok
	case "array":
		_, ok := value.([]interface{})
		return ok
	case "object":
		_, ok := value.(map[string]interface{})
		return ok
	default:
		return false
	}
}

// executeWithRetry executes a function with retry logic
func (e *Executor) executeWithRetry(ctx context.Context, fn func() error, retryPolicy *RetryPolicy) error {
	if retryPolicy == nil {
		return fn()
	}

	var lastErr error
	delay := retryPolicy.InitialDelay

	for attempt := 0; attempt <= retryPolicy.MaxRetries; attempt++ {
		// Check context cancellation
		if ctx.Err() != nil {
			return ctx.Err()
		}

		// Execute function
		err := fn()
		if err == nil {
			return nil
		}

		lastErr = err

		// Check if error should be retried
		if !e.shouldRetry(err, retryPolicy) {
			return err
		}

		// Last attempt
		if attempt == retryPolicy.MaxRetries {
			break
		}

		// Wait before retry
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(delay):
		}

		// Increase delay for next attempt
		delay = time.Duration(float64(delay) * retryPolicy.BackoffFactor)
		if delay > retryPolicy.MaxDelay {
			delay = retryPolicy.MaxDelay
		}
	}

	return lastErr
}

// shouldRetry determines if an error should be retried
func (e *Executor) shouldRetry(err error, retryPolicy *RetryPolicy) bool {
	if len(retryPolicy.RetryOn) == 0 {
		return true // Retry all errors by default
	}

	errorType := fmt.Sprintf("%T", err)
	for _, retryType := range retryPolicy.RetryOn {
		if errorType == retryType {
			return true
		}
	}

	return false
}

// evaluateCondition evaluates a step condition
func (e *Executor) evaluateCondition(condition *StepCondition, variables map[string]interface{}, stepOutputs map[string]map[string]interface{}) (bool, error) {
	// Simple expression evaluation - in a real implementation, this would use a proper expression engine
	expression := condition.Expression

	// Replace variables in expression
	for key, value := range variables {
		placeholder := fmt.Sprintf("{{.%s}}", key)
		valueStr := fmt.Sprintf("%v", value)
		expression = strings.ReplaceAll(expression, placeholder, valueStr)
	}

	// For now, return true for any non-empty expression
	return expression != "" && expression != "false", nil
}

// allStepsComplete checks if all steps in the graph are complete
func (e *Executor) allStepsComplete(graph *ExecutionGraph) bool {
	for _, node := range graph.Nodes {
		if node.Status == ExecutionStatusPending || node.Status == ExecutionStatusRunning {
			return false
		}
	}
	return true
}

// generateExecutionResults generates the final execution results
func (e *Executor) generateExecutionResults(graph *ExecutionGraph, stepOutputs map[string]map[string]interface{}, execution *PipelineExecution) ExecutionResults {
	totalSteps := len(graph.Nodes)
	completedSteps := 0
	failedSteps := 0
	skippedSteps := 0

	outputs := make(map[string]interface{})

	for stepID, node := range graph.Nodes {
		switch node.Status {
		case ExecutionStatusCompleted:
			completedSteps++
			// Include step outputs in final results
			if stepOutput, exists := stepOutputs[stepID]; exists {
				for key, value := range stepOutput {
					outputs[fmt.Sprintf("%s_%s", stepID, key)] = value
				}
			}
		case ExecutionStatusFailed:
			failedSteps++
		default:
			skippedSteps++
		}
	}

	successRate := float64(completedSteps) / float64(totalSteps)

	return ExecutionResults{
		Success: failedSteps == 0,
		Outputs: outputs,
		Summary: ExecutionSummary{
			TotalSteps:     totalSteps,
			CompletedSteps: completedSteps,
			FailedSteps:    failedSteps,
			SkippedSteps:   skippedSteps,
			SuccessRate:    successRate,
		},
	}
}

// logStepEvent logs a step event
func (e *Executor) logStepEvent(execution *PipelineExecution, stepID, message string) {
	log := ExecutionLog{
		Timestamp: time.Now(),
		Level:     "info",
		StepID:    stepID,
		Message:   message,
	}
	execution.Logs = append(execution.Logs, log)
}

// registerDefaultHandlers registers default step handlers
func (e *Executor) registerDefaultHandlers() {
	e.stepHandlers[StepTypeModelInference] = &ModelInferenceHandler{}
	e.stepHandlers[StepTypeDataTransform] = &DataTransformHandler{}
	e.stepHandlers[StepTypeValidation] = &ValidationHandler{}
	e.stepHandlers[StepTypeAggregation] = &AggregationHandler{}
	e.stepHandlers[StepTypeCustom] = &CustomHandler{}
}

// RegisterStepHandler registers a custom step handler
func (e *Executor) RegisterStepHandler(stepType StepType, handler StepHandler) {
	e.mutex.Lock()
	defer e.mutex.Unlock()
	e.stepHandlers[stepType] = handler
}
