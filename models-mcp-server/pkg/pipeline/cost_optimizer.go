package pipeline

import (
	"context"
	"fmt"
	"math"
	"sync"
	"time"
)

// CostOptimizer handles cost optimization for pipeline execution
type CostOptimizer struct {
	mutex         sync.RWMutex
	budgetManager *BudgetManager
	costPredictor *CostPredictor
	optimizer     *ExecutionOptimizer
	alertManager  *AlertManager
	costHistory   []*CostEvent
	optimizations map[string]*OptimizationRule
}

// BudgetManager manages cost budgets and limits
type BudgetManager struct {
	budgets map[string]*Budget
	alerts  map[string]*BudgetAlert
	mutex   sync.RWMutex
}

// Budget represents a cost budget
type Budget struct {
	ID              string    `json:"id"`
	Name            string    `json:"name"`
	Type            string    `json:"type"` // "daily", "weekly", "monthly", "project"
	Limit           float64   `json:"limit"`
	Used            float64   `json:"used"`
	Period          string    `json:"period"`
	StartDate       time.Time `json:"start_date"`
	EndDate         time.Time `json:"end_date"`
	Currency        string    `json:"currency"`
	AlertThresholds []float64 `json:"alert_thresholds"` // [0.5, 0.8, 0.9] for 50%, 80%, 90%
	LastReset       time.Time `json:"last_reset"`
	AutoReset       bool      `json:"auto_reset"`
	IsActive        bool      `json:"is_active"`
}

// BudgetAlert represents a budget alert
type BudgetAlert struct {
	ID           string    `json:"id"`
	BudgetID     string    `json:"budget_id"`
	Threshold    float64   `json:"threshold"`
	CurrentUsage float64   `json:"current_usage"`
	Message      string    `json:"message"`
	Severity     string    `json:"severity"` // "warning", "critical"
	Triggered    bool      `json:"triggered"`
	TriggeredAt  time.Time `json:"triggered_at"`
}

// CostEvent represents a cost-related event
type CostEvent struct {
	ID           string                 `json:"id"`
	Type         string                 `json:"type"` // "execution", "optimization", "alert"
	PipelineID   string                 `json:"pipeline_id,omitempty"`
	ModelID      string                 `json:"model_id,omitempty"`
	Cost         float64                `json:"cost"`
	Currency     string                 `json:"currency"`
	Timestamp    time.Time              `json:"timestamp"`
	Details      map[string]interface{} `json:"details"`
	Optimization *OptimizationResult    `json:"optimization,omitempty"`
}

// CostPredictor predicts costs for pipeline execution
type CostPredictor struct {
	historicalData map[string][]*ExecutionCost
	models         map[string]*CostModel
	mutex          sync.RWMutex
}

// ExecutionCost represents the cost of a pipeline execution
type ExecutionCost struct {
	PipelineID    string             `json:"pipeline_id"`
	ExecutionID   string             `json:"execution_id"`
	TotalCost     float64            `json:"total_cost"`
	StepCosts     map[string]float64 `json:"step_costs"`
	ModelCosts    map[string]float64 `json:"model_costs"`
	TokensUsed    int                `json:"tokens_used"`
	Duration      time.Duration      `json:"duration"`
	Timestamp     time.Time          `json:"timestamp"`
	OptimizedCost float64            `json:"optimized_cost,omitempty"`
	Savings       float64            `json:"savings,omitempty"`
}

// CostModel represents a cost prediction model
type CostModel struct {
	ModelID      string                 `json:"model_id"`
	Type         string                 `json:"type"` // "linear", "polynomial", "ml"
	Parameters   map[string]float64     `json:"parameters"`
	Accuracy     float64                `json:"accuracy"`
	LastTrained  time.Time              `json:"last_trained"`
	TrainingData int                    `json:"training_data_points"`
	Features     []string               `json:"features"`
	Metadata     map[string]interface{} `json:"metadata"`
}

// ExecutionOptimizer optimizes pipeline execution for cost
type ExecutionOptimizer struct {
	strategies map[string]OptimizationStrategy
	rules      []*OptimizationRule
	mutex      sync.RWMutex
}

// OptimizationStrategy defines how to optimize pipeline execution
type OptimizationStrategy interface {
	Optimize(ctx context.Context, pipeline *Pipeline, criteria *OptimizationCriteria) (*OptimizationResult, error)
	GetName() string
	GetDescription() string
}

// OptimizationCriteria defines optimization parameters
type OptimizationCriteria struct {
	MaxCost     float64                `json:"max_cost"`
	MaxLatency  time.Duration          `json:"max_latency"`
	MinAccuracy float64                `json:"min_accuracy"`
	Strategy    string                 `json:"strategy"`
	Priorities  map[string]float64     `json:"priorities"` // cost, speed, accuracy
	Constraints []string               `json:"constraints"`
	Context     map[string]interface{} `json:"context"`
}

// OptimizationResult represents the result of optimization
type OptimizationResult struct {
	OriginalCost    float64               `json:"original_cost"`
	OptimizedCost   float64               `json:"optimized_cost"`
	Savings         float64               `json:"savings"`
	SavingsPercent  float64               `json:"savings_percent"`
	Strategy        string                `json:"strategy"`
	Changes         []*OptimizationChange `json:"changes"`
	Metrics         map[string]float64    `json:"metrics"`
	Confidence      float64               `json:"confidence"`
	EstimatedImpact *ImpactEstimate       `json:"estimated_impact"`
}

// OptimizationChange represents a change made during optimization
type OptimizationChange struct {
	Type       string      `json:"type"` // "model_switch", "batch_size", "concurrency"
	StepID     string      `json:"step_id,omitempty"`
	OldValue   interface{} `json:"old_value"`
	NewValue   interface{} `json:"new_value"`
	CostImpact float64     `json:"cost_impact"`
	Reason     string      `json:"reason"`
}

// ImpactEstimate estimates the impact of optimizations
type ImpactEstimate struct {
	CostReduction    float64 `json:"cost_reduction"`
	LatencyChange    float64 `json:"latency_change"`    // percentage change
	AccuracyChange   float64 `json:"accuracy_change"`   // percentage change
	ThroughputChange float64 `json:"throughput_change"` // percentage change
	Confidence       float64 `json:"confidence"`
}

// OptimizationRule defines automatic optimization rules
type OptimizationRule struct {
	ID          string                 `json:"id"`
	Name        string                 `json:"name"`
	Description string                 `json:"description"`
	Condition   string                 `json:"condition"`
	Action      string                 `json:"action"`
	Parameters  map[string]interface{} `json:"parameters"`
	Priority    int                    `json:"priority"`
	IsActive    bool                   `json:"is_active"`
	CreatedAt   time.Time              `json:"created_at"`
	UpdatedAt   time.Time              `json:"updated_at"`
}

// AlertManager manages cost alerts
type AlertManager struct {
	alerts   []*CostAlert
	channels map[string]AlertChannel
	rules    []*AlertRule
	mutex    sync.RWMutex
}

// CostAlert represents a cost alert
type CostAlert struct {
	ID          string                 `json:"id"`
	Type        string                 `json:"type"`
	Severity    string                 `json:"severity"`
	Message     string                 `json:"message"`
	Details     map[string]interface{} `json:"details"`
	Triggered   bool                   `json:"triggered"`
	TriggeredAt time.Time              `json:"triggered_at"`
	ResolvedAt  *time.Time             `json:"resolved_at,omitempty"`
}

// AlertChannel defines how alerts are delivered
type AlertChannel interface {
	SendAlert(alert *CostAlert) error
	GetName() string
}

// AlertRule defines when to trigger alerts
type AlertRule struct {
	ID        string        `json:"id"`
	Name      string        `json:"name"`
	Condition string        `json:"condition"`
	Threshold float64       `json:"threshold"`
	Window    time.Duration `json:"window"`
	Channels  []string      `json:"channels"`
	IsActive  bool          `json:"is_active"`
}

// NewCostOptimizer creates a new cost optimizer
func NewCostOptimizer() *CostOptimizer {
	co := &CostOptimizer{
		budgetManager: NewBudgetManager(),
		costPredictor: NewCostPredictor(),
		optimizer:     NewExecutionOptimizer(),
		alertManager:  NewAlertManager(),
		costHistory:   make([]*CostEvent, 0),
		optimizations: make(map[string]*OptimizationRule),
	}

	// Initialize default optimization rules
	co.initializeDefaultRules()

	return co
}

// OptimizePipeline optimizes a pipeline for cost
func (co *CostOptimizer) OptimizePipeline(ctx context.Context, pipeline *Pipeline, criteria *OptimizationCriteria) (*OptimizationResult, error) {
	co.mutex.Lock()
	defer co.mutex.Unlock()

	// Predict baseline cost
	originalCost, err := co.costPredictor.PredictCost(pipeline)
	if err != nil {
		return nil, fmt.Errorf("failed to predict baseline cost: %w", err)
	}

	// Check budget constraints
	if criteria.MaxCost > 0 && originalCost > criteria.MaxCost {
		return nil, fmt.Errorf("predicted cost (%.2f) exceeds budget (%.2f)", originalCost, criteria.MaxCost)
	}

	// Apply optimization strategies
	result, err := co.optimizer.Optimize(ctx, pipeline, criteria)
	if err != nil {
		return nil, fmt.Errorf("optimization failed: %w", err)
	}

	// Record optimization event
	event := &CostEvent{
		ID:           fmt.Sprintf("opt_%d", time.Now().Unix()),
		Type:         "optimization",
		PipelineID:   pipeline.ID,
		Cost:         result.OptimizedCost,
		Currency:     "USD",
		Timestamp:    time.Now(),
		Optimization: result,
	}
	co.costHistory = append(co.costHistory, event)

	return result, nil
}

// TrackExecution tracks the cost of a pipeline execution
func (co *CostOptimizer) TrackExecution(execution *PipelineExecution, cost *ExecutionCost) error {
	co.mutex.Lock()
	defer co.mutex.Unlock()

	// Update cost predictor with actual costs
	co.costPredictor.UpdateWithActualCost(cost)

	// Check budgets
	co.budgetManager.RecordUsage(cost.TotalCost)

	// Record cost event
	event := &CostEvent{
		ID:         fmt.Sprintf("exec_%s", execution.ID),
		Type:       "execution",
		PipelineID: execution.PipelineID,
		Cost:       cost.TotalCost,
		Currency:   "USD",
		Timestamp:  time.Now(),
		Details: map[string]interface{}{
			"execution_id": execution.ID,
			"duration":     cost.Duration,
			"tokens_used":  cost.TokensUsed,
		},
	}
	co.costHistory = append(co.costHistory, event)

	// Check for optimization opportunities
	go co.checkOptimizationOpportunities(execution, cost)

	return nil
}

// PredictCost predicts the cost of executing a pipeline
func (co *CostOptimizer) PredictCost(pipeline *Pipeline) (float64, error) {
	return co.costPredictor.PredictCost(pipeline)
}

// GetCostReport generates a cost report
func (co *CostOptimizer) GetCostReport(period time.Duration) (*CostReport, error) {
	co.mutex.RLock()
	defer co.mutex.RUnlock()

	cutoff := time.Now().Add(-period)
	var totalCost float64
	var executionCount int
	var optimizationSavings float64

	for _, event := range co.costHistory {
		if event.Timestamp.After(cutoff) {
			totalCost += event.Cost
			if event.Type == "execution" {
				executionCount++
			}
			if event.Optimization != nil {
				optimizationSavings += event.Optimization.Savings
			}
		}
	}

	return &CostReport{
		Period:              period,
		TotalCost:           totalCost,
		ExecutionCount:      executionCount,
		AverageCostPerExec:  totalCost / float64(executionCount),
		OptimizationSavings: optimizationSavings,
		Currency:            "USD",
		GeneratedAt:         time.Now(),
	}, nil
}

// CostReport represents a cost analysis report
type CostReport struct {
	Period              time.Duration          `json:"period"`
	TotalCost           float64                `json:"total_cost"`
	ExecutionCount      int                    `json:"execution_count"`
	AverageCostPerExec  float64                `json:"average_cost_per_execution"`
	OptimizationSavings float64                `json:"optimization_savings"`
	Currency            string                 `json:"currency"`
	TopCostlyPipelines  []*PipelineCostSummary `json:"top_costly_pipelines"`
	CostByModel         map[string]float64     `json:"cost_by_model"`
	Trends              *CostTrends            `json:"trends"`
	GeneratedAt         time.Time              `json:"generated_at"`
}

// PipelineCostSummary summarizes costs for a pipeline
type PipelineCostSummary struct {
	PipelineID     string    `json:"pipeline_id"`
	PipelineName   string    `json:"pipeline_name"`
	TotalCost      float64   `json:"total_cost"`
	ExecutionCount int       `json:"execution_count"`
	AverageCost    float64   `json:"average_cost"`
	LastExecution  time.Time `json:"last_execution"`
}

// CostTrends represents cost trends over time
type CostTrends struct {
	DailyCosts   []float64 `json:"daily_costs"`
	WeeklyCosts  []float64 `json:"weekly_costs"`
	MonthlyCosts []float64 `json:"monthly_costs"`
	Trend        string    `json:"trend"` // "increasing", "decreasing", "stable"
	TrendPercent float64   `json:"trend_percent"`
}

// checkOptimizationOpportunities checks for potential optimizations
func (co *CostOptimizer) checkOptimizationOpportunities(execution *PipelineExecution, cost *ExecutionCost) {
	// Implementation would analyze execution patterns and suggest optimizations
	// This is a placeholder for the actual implementation
}

// initializeDefaultRules sets up default optimization rules
func (co *CostOptimizer) initializeDefaultRules() {
	// Rule 1: Switch to cheaper model if accuracy is maintained
	rule1 := &OptimizationRule{
		ID:          "switch_cheaper_model",
		Name:        "Switch to Cheaper Model",
		Description: "Switch to a cheaper model if accuracy requirements are still met",
		Condition:   "accuracy >= min_accuracy AND cost_reduction > 0.1",
		Action:      "switch_model",
		Parameters: map[string]interface{}{
			"min_accuracy_threshold": 0.05,
			"min_cost_reduction":     0.1,
		},
		Priority:  1,
		IsActive:  true,
		CreatedAt: time.Now(),
	}
	co.optimizations[rule1.ID] = rule1

	// Rule 2: Batch similar requests
	rule2 := &OptimizationRule{
		ID:          "batch_requests",
		Name:        "Batch Similar Requests",
		Description: "Batch similar requests to reduce overhead costs",
		Condition:   "request_similarity > 0.8 AND batch_size < max_batch_size",
		Action:      "increase_batch_size",
		Parameters: map[string]interface{}{
			"similarity_threshold": 0.8,
			"max_batch_size":       100,
		},
		Priority:  2,
		IsActive:  true,
		CreatedAt: time.Now(),
	}
	co.optimizations[rule2.ID] = rule2
}

// NewBudgetManager creates a new budget manager
func NewBudgetManager() *BudgetManager {
	return &BudgetManager{
		budgets: make(map[string]*Budget),
		alerts:  make(map[string]*BudgetAlert),
	}
}

// RecordUsage records budget usage
func (bm *BudgetManager) RecordUsage(cost float64) {
	bm.mutex.Lock()
	defer bm.mutex.Unlock()

	for _, budget := range bm.budgets {
		if budget.IsActive {
			budget.Used += cost
			bm.checkBudgetAlerts(budget)
		}
	}
}

// checkBudgetAlerts checks if budget alerts should be triggered
func (bm *BudgetManager) checkBudgetAlerts(budget *Budget) {
	usage := budget.Used / budget.Limit

	for _, threshold := range budget.AlertThresholds {
		if usage >= threshold {
			alertID := fmt.Sprintf("%s_%.0f", budget.ID, threshold*100)
			if _, exists := bm.alerts[alertID]; !exists {
				alert := &BudgetAlert{
					ID:           alertID,
					BudgetID:     budget.ID,
					Threshold:    threshold,
					CurrentUsage: usage,
					Message:      fmt.Sprintf("Budget %s has reached %.0f%% usage", budget.Name, threshold*100),
					Severity:     getSeverity(threshold),
					Triggered:    true,
					TriggeredAt:  time.Now(),
				}
				bm.alerts[alertID] = alert
			}
		}
	}
}

func getSeverity(threshold float64) string {
	if threshold >= 0.9 {
		return "critical"
	} else if threshold >= 0.8 {
		return "warning"
	}
	return "info"
}

// NewCostPredictor creates a new cost predictor
func NewCostPredictor() *CostPredictor {
	return &CostPredictor{
		historicalData: make(map[string][]*ExecutionCost),
		models:         make(map[string]*CostModel),
	}
}

// PredictCost predicts the cost of executing a pipeline
func (cp *CostPredictor) PredictCost(pipeline *Pipeline) (float64, error) {
	cp.mutex.RLock()
	defer cp.mutex.RUnlock()

	// Simple prediction based on historical data
	if history, exists := cp.historicalData[pipeline.ID]; exists && len(history) > 0 {
		// Use average of recent executions
		var totalCost float64
		count := math.Min(float64(len(history)), 10) // Use last 10 executions

		for i := len(history) - int(count); i < len(history); i++ {
			totalCost += history[i].TotalCost
		}

		return totalCost / count, nil
	}

	// Fallback: estimate based on pipeline structure
	estimatedCost := 0.0
	for _, step := range pipeline.Steps {
		// Basic cost estimation per step
		estimatedCost += 0.01 // Base cost per step

		// Add model-specific costs if available
		if step.Type == "model_inference" {
			estimatedCost += 0.05 // Estimated model cost
		}
	}

	return estimatedCost, nil
}

// UpdateWithActualCost updates the predictor with actual execution costs
func (cp *CostPredictor) UpdateWithActualCost(cost *ExecutionCost) {
	cp.mutex.Lock()
	defer cp.mutex.Unlock()

	if _, exists := cp.historicalData[cost.PipelineID]; !exists {
		cp.historicalData[cost.PipelineID] = make([]*ExecutionCost, 0)
	}

	cp.historicalData[cost.PipelineID] = append(cp.historicalData[cost.PipelineID], cost)

	// Keep only last 100 entries per pipeline
	if len(cp.historicalData[cost.PipelineID]) > 100 {
		cp.historicalData[cost.PipelineID] = cp.historicalData[cost.PipelineID][1:]
	}
}

// NewExecutionOptimizer creates a new execution optimizer
func NewExecutionOptimizer() *ExecutionOptimizer {
	eo := &ExecutionOptimizer{
		strategies: make(map[string]OptimizationStrategy),
		rules:      make([]*OptimizationRule, 0),
	}

	// Register default strategies
	eo.strategies["cost_reduction"] = &CostReductionStrategy{}
	eo.strategies["balanced"] = &BalancedOptimizationStrategy{}

	return eo
}

// Optimize applies optimization strategies to a pipeline
func (eo *ExecutionOptimizer) Optimize(ctx context.Context, pipeline *Pipeline, criteria *OptimizationCriteria) (*OptimizationResult, error) {
	strategy, exists := eo.strategies[criteria.Strategy]
	if !exists {
		strategy = eo.strategies["balanced"] // Default strategy
	}

	return strategy.Optimize(ctx, pipeline, criteria)
}

// CostReductionStrategy focuses on reducing costs
type CostReductionStrategy struct{}

func (s *CostReductionStrategy) GetName() string        { return "cost_reduction" }
func (s *CostReductionStrategy) GetDescription() string { return "Focuses primarily on cost reduction" }

func (s *CostReductionStrategy) Optimize(ctx context.Context, pipeline *Pipeline, criteria *OptimizationCriteria) (*OptimizationResult, error) {
	// Simplified optimization - would be much more complex in reality
	changes := make([]*OptimizationChange, 0)
	originalCost := 100.0               // Placeholder
	optimizedCost := originalCost * 0.8 // 20% reduction

	change := &OptimizationChange{
		Type:       "model_switch",
		OldValue:   "expensive_model",
		NewValue:   "cheaper_model",
		CostImpact: -20.0,
		Reason:     "Switched to more cost-effective model",
	}
	changes = append(changes, change)

	return &OptimizationResult{
		OriginalCost:   originalCost,
		OptimizedCost:  optimizedCost,
		Savings:        originalCost - optimizedCost,
		SavingsPercent: 20.0,
		Strategy:       s.GetName(),
		Changes:        changes,
		Confidence:     0.85,
	}, nil
}

// BalancedOptimizationStrategy balances cost, performance, and accuracy
type BalancedOptimizationStrategy struct{}

func (s *BalancedOptimizationStrategy) GetName() string { return "balanced" }
func (s *BalancedOptimizationStrategy) GetDescription() string {
	return "Balances cost, performance, and accuracy"
}

func (s *BalancedOptimizationStrategy) Optimize(ctx context.Context, pipeline *Pipeline, criteria *OptimizationCriteria) (*OptimizationResult, error) {
	// Simplified balanced optimization
	changes := make([]*OptimizationChange, 0)
	originalCost := 100.0               // Placeholder
	optimizedCost := originalCost * 0.9 // 10% reduction

	return &OptimizationResult{
		OriginalCost:   originalCost,
		OptimizedCost:  optimizedCost,
		Savings:        originalCost - optimizedCost,
		SavingsPercent: 10.0,
		Strategy:       s.GetName(),
		Changes:        changes,
		Confidence:     0.75,
	}, nil
}

// NewAlertManager creates a new alert manager
func NewAlertManager() *AlertManager {
	return &AlertManager{
		alerts:   make([]*CostAlert, 0),
		channels: make(map[string]AlertChannel),
		rules:    make([]*AlertRule, 0),
	}
}
