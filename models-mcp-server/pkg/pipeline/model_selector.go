package pipeline

import (
	"context"
	"fmt"
	"math"
	"sort"
	"time"
)

// ModelSelector handles dynamic model selection within pipelines
type ModelSelector struct {
	models         map[string]*ModelInfo
	strategies     map[string]SelectionStrategy
	costCalculator *CostCalculator
	performanceDB  *PerformanceDB
}

// ModelInfo contains information about available models
type ModelInfo struct {
	ID              string                 `json:"id"`
	Name            string                 `json:"name"`
	Provider        string                 `json:"provider"`
	Type            string                 `json:"type"` // "llm", "vision", "audio", etc.
	Version         string                 `json:"version"`
	Capabilities    []string               `json:"capabilities"`
	InputTokenCost  float64                `json:"input_token_cost"`
	OutputTokenCost float64                `json:"output_token_cost"`
	MaxTokens       int                    `json:"max_tokens"`
	AvgLatency      time.Duration          `json:"avg_latency"`
	Accuracy        float64                `json:"accuracy"`    // 0.0 - 1.0
	Reliability     float64                `json:"reliability"` // 0.0 - 1.0
	Metadata        map[string]interface{} `json:"metadata"`
	IsAvailable     bool                   `json:"is_available"`
	LastChecked     time.Time              `json:"last_checked"`
}

// SelectionStrategy defines how models should be selected
type SelectionStrategy interface {
	SelectModel(ctx context.Context, criteria *SelectionCriteria, models []*ModelInfo) (*ModelInfo, error)
	GetName() string
}

// SelectionCriteria defines the criteria for model selection
type SelectionCriteria struct {
	TaskType         string                 `json:"task_type"`
	InputSize        int                    `json:"input_size"`
	MaxCost          float64                `json:"max_cost"`
	MaxLatency       time.Duration          `json:"max_latency"`
	MinAccuracy      float64                `json:"min_accuracy"`
	MinReliability   float64                `json:"min_reliability"`
	RequiredFeatures []string               `json:"required_features"`
	PreferredModels  []string               `json:"preferred_models"`
	ExcludedModels   []string               `json:"excluded_models"`
	Strategy         string                 `json:"strategy"`
	Weights          SelectionWeights       `json:"weights"`
	Context          map[string]interface{} `json:"context"`
}

// SelectionWeights defines importance weights for different factors
type SelectionWeights struct {
	Cost        float64 `json:"cost"`        // 0.0 - 1.0
	Accuracy    float64 `json:"accuracy"`    // 0.0 - 1.0
	Latency     float64 `json:"latency"`     // 0.0 - 1.0
	Reliability float64 `json:"reliability"` // 0.0 - 1.0
}

// ModelScore represents a model with its calculated score
type ModelScore struct {
	Model     *ModelInfo         `json:"model"`
	Score     float64            `json:"score"`
	Breakdown map[string]float64 `json:"breakdown"`
}

// CostCalculator calculates the cost of using a model for a given task
type CostCalculator struct {
	baseCosts map[string]float64
}

// PerformanceDB tracks model performance metrics
type PerformanceDB struct {
	metrics map[string]*PerformanceMetrics
}

// PerformanceMetrics tracks runtime performance of models
type PerformanceMetrics struct {
	ModelID         string          `json:"model_id"`
	TotalRequests   int64           `json:"total_requests"`
	SuccessfulReqs  int64           `json:"successful_requests"`
	FailedRequests  int64           `json:"failed_requests"`
	AvgLatency      time.Duration   `json:"avg_latency"`
	P95Latency      time.Duration   `json:"p95_latency"`
	AvgCost         float64         `json:"avg_cost"`
	LastUpdated     time.Time       `json:"last_updated"`
	AccuracyHistory []float64       `json:"accuracy_history"`
	LatencyHistory  []time.Duration `json:"latency_history"`
}

// NewModelSelector creates a new model selector
func NewModelSelector() *ModelSelector {
	ms := &ModelSelector{
		models:         make(map[string]*ModelInfo),
		strategies:     make(map[string]SelectionStrategy),
		costCalculator: NewCostCalculator(),
		performanceDB:  NewPerformanceDB(),
	}

	// Register default strategies
	ms.RegisterStrategy(&CostOptimizedStrategy{})
	ms.RegisterStrategy(&PerformanceOptimizedStrategy{})
	ms.RegisterStrategy(&BalancedStrategy{})
	ms.RegisterStrategy(&LatencyOptimizedStrategy{})
	ms.RegisterStrategy(&AccuracyOptimizedStrategy{})

	return ms
}

// RegisterModel adds a model to the selector
func (ms *ModelSelector) RegisterModel(model *ModelInfo) {
	ms.models[model.ID] = model
}

// RegisterStrategy adds a selection strategy
func (ms *ModelSelector) RegisterStrategy(strategy SelectionStrategy) {
	ms.strategies[strategy.GetName()] = strategy
}

// SelectModel selects the best model based on criteria
func (ms *ModelSelector) SelectModel(ctx context.Context, criteria *SelectionCriteria) (*ModelInfo, error) {
	// Get available models
	availableModels := ms.getAvailableModels(criteria)
	if len(availableModels) == 0 {
		return nil, fmt.Errorf("no available models match the criteria")
	}

	// Get strategy
	strategy, exists := ms.strategies[criteria.Strategy]
	if !exists {
		strategy = ms.strategies["balanced"] // Default strategy
	}

	// Select model using strategy
	selectedModel, err := strategy.SelectModel(ctx, criteria, availableModels)
	if err != nil {
		return nil, fmt.Errorf("model selection failed: %w", err)
	}

	// Update performance metrics
	ms.performanceDB.RecordSelection(selectedModel.ID)

	return selectedModel, nil
}

// getAvailableModels filters models based on basic criteria
func (ms *ModelSelector) getAvailableModels(criteria *SelectionCriteria) []*ModelInfo {
	var available []*ModelInfo

	for _, model := range ms.models {
		if !model.IsAvailable {
			continue
		}

		// Check excluded models
		if containsString(criteria.ExcludedModels, model.ID) {
			continue
		}

		// Check required features
		if !hasAllFeatures(model.Capabilities, criteria.RequiredFeatures) {
			continue
		}

		// Check basic thresholds
		if criteria.MinAccuracy > 0 && model.Accuracy < criteria.MinAccuracy {
			continue
		}

		if criteria.MinReliability > 0 && model.Reliability < criteria.MinReliability {
			continue
		}

		if criteria.MaxLatency > 0 && model.AvgLatency > criteria.MaxLatency {
			continue
		}

		available = append(available, model)
	}

	return available
}

// UpdateModelMetrics updates performance metrics for a model
func (ms *ModelSelector) UpdateModelMetrics(modelID string, latency time.Duration, cost float64, success bool) {
	ms.performanceDB.UpdateMetrics(modelID, latency, cost, success)
}

// GetModelInfo returns information about a specific model
func (ms *ModelSelector) GetModelInfo(modelID string) (*ModelInfo, error) {
	model, exists := ms.models[modelID]
	if !exists {
		return nil, fmt.Errorf("model not found: %s", modelID)
	}
	return model, nil
}

// ListModels returns all registered models
func (ms *ModelSelector) ListModels() []*ModelInfo {
	models := make([]*ModelInfo, 0, len(ms.models))
	for _, model := range ms.models {
		models = append(models, model)
	}
	return models
}

// CostOptimizedStrategy selects the cheapest model that meets requirements
type CostOptimizedStrategy struct{}

func (s *CostOptimizedStrategy) GetName() string { return "cost_optimized" }

func (s *CostOptimizedStrategy) SelectModel(ctx context.Context, criteria *SelectionCriteria, models []*ModelInfo) (*ModelInfo, error) {
	if len(models) == 0 {
		return nil, fmt.Errorf("no models available")
	}

	// Calculate cost for each model and sort by cost
	type modelCost struct {
		model *ModelInfo
		cost  float64
	}

	var costs []modelCost
	for _, model := range models {
		cost := calculateModelCost(model, criteria.InputSize)
		if criteria.MaxCost > 0 && cost > criteria.MaxCost {
			continue
		}
		costs = append(costs, modelCost{model: model, cost: cost})
	}

	if len(costs) == 0 {
		return nil, fmt.Errorf("no models within cost budget")
	}

	sort.Slice(costs, func(i, j int) bool {
		return costs[i].cost < costs[j].cost
	})

	return costs[0].model, nil
}

// PerformanceOptimizedStrategy selects the highest accuracy model
type PerformanceOptimizedStrategy struct{}

func (s *PerformanceOptimizedStrategy) GetName() string { return "performance_optimized" }

func (s *PerformanceOptimizedStrategy) SelectModel(ctx context.Context, criteria *SelectionCriteria, models []*ModelInfo) (*ModelInfo, error) {
	if len(models) == 0 {
		return nil, fmt.Errorf("no models available")
	}

	// Sort by accuracy (descending)
	sort.Slice(models, func(i, j int) bool {
		return models[i].Accuracy > models[j].Accuracy
	})

	// Check if the best model meets cost constraints
	bestModel := models[0]
	if criteria.MaxCost > 0 {
		cost := calculateModelCost(bestModel, criteria.InputSize)
		if cost > criteria.MaxCost {
			// Find the best model within budget
			for _, model := range models {
				cost := calculateModelCost(model, criteria.InputSize)
				if cost <= criteria.MaxCost {
					return model, nil
				}
			}
			return nil, fmt.Errorf("no high-performance models within budget")
		}
	}

	return bestModel, nil
}

// LatencyOptimizedStrategy selects the fastest model
type LatencyOptimizedStrategy struct{}

func (s *LatencyOptimizedStrategy) GetName() string { return "latency_optimized" }

func (s *LatencyOptimizedStrategy) SelectModel(ctx context.Context, criteria *SelectionCriteria, models []*ModelInfo) (*ModelInfo, error) {
	if len(models) == 0 {
		return nil, fmt.Errorf("no models available")
	}

	// Sort by latency (ascending)
	sort.Slice(models, func(i, j int) bool {
		return models[i].AvgLatency < models[j].AvgLatency
	})

	return models[0], nil
}

// AccuracyOptimizedStrategy selects models prioritizing accuracy
type AccuracyOptimizedStrategy struct{}

func (s *AccuracyOptimizedStrategy) GetName() string { return "accuracy_optimized" }

func (s *AccuracyOptimizedStrategy) SelectModel(ctx context.Context, criteria *SelectionCriteria, models []*ModelInfo) (*ModelInfo, error) {
	if len(models) == 0 {
		return nil, fmt.Errorf("no models available")
	}

	// Sort by accuracy (descending)
	sort.Slice(models, func(i, j int) bool {
		return models[i].Accuracy > models[j].Accuracy
	})

	return models[0], nil
}

// BalancedStrategy uses weighted scoring for balanced selection
type BalancedStrategy struct{}

func (s *BalancedStrategy) GetName() string { return "balanced" }

func (s *BalancedStrategy) SelectModel(ctx context.Context, criteria *SelectionCriteria, models []*ModelInfo) (*ModelInfo, error) {
	if len(models) == 0 {
		return nil, fmt.Errorf("no models available")
	}

	// Default weights if not specified
	weights := criteria.Weights
	if weights.Cost == 0 && weights.Accuracy == 0 && weights.Latency == 0 && weights.Reliability == 0 {
		weights = SelectionWeights{
			Cost:        0.3,
			Accuracy:    0.3,
			Latency:     0.2,
			Reliability: 0.2,
		}
	}

	// Calculate scores for each model
	var scores []ModelScore
	for _, model := range models {
		score := s.calculateScore(model, criteria, weights)
		scores = append(scores, score)
	}

	// Sort by score (descending)
	sort.Slice(scores, func(i, j int) bool {
		return scores[i].Score > scores[j].Score
	})

	return scores[0].Model, nil
}

func (s *BalancedStrategy) calculateScore(model *ModelInfo, criteria *SelectionCriteria, weights SelectionWeights) ModelScore {
	breakdown := make(map[string]float64)

	// Cost score (inverse - lower cost = higher score)
	cost := calculateModelCost(model, criteria.InputSize)
	costScore := 1.0 - math.Min(cost/criteria.MaxCost, 1.0)
	if criteria.MaxCost == 0 {
		costScore = 1.0 // If no budget constraint, give full score
	}
	breakdown["cost"] = costScore

	// Accuracy score
	accuracyScore := model.Accuracy
	breakdown["accuracy"] = accuracyScore

	// Latency score (inverse - lower latency = higher score)
	latencyScore := 1.0
	if criteria.MaxLatency > 0 {
		latencyScore = 1.0 - math.Min(float64(model.AvgLatency)/float64(criteria.MaxLatency), 1.0)
	}
	breakdown["latency"] = latencyScore

	// Reliability score
	reliabilityScore := model.Reliability
	breakdown["reliability"] = reliabilityScore

	// Calculate weighted total
	totalScore := costScore*weights.Cost +
		accuracyScore*weights.Accuracy +
		latencyScore*weights.Latency +
		reliabilityScore*weights.Reliability

	return ModelScore{
		Model:     model,
		Score:     totalScore,
		Breakdown: breakdown,
	}
}

// Helper functions

func calculateModelCost(model *ModelInfo, inputSize int) float64 {
	// Simplified cost calculation
	inputCost := float64(inputSize) * model.InputTokenCost
	outputCost := float64(inputSize/2) * model.OutputTokenCost // Assume output is half of input
	return inputCost + outputCost
}

func containsString(slice []string, item string) bool {
	for _, s := range slice {
		if s == item {
			return true
		}
	}
	return false
}

func hasAllFeatures(capabilities, required []string) bool {
	for _, req := range required {
		found := false
		for _, cap := range capabilities {
			if cap == req {
				found = true
				break
			}
		}
		if !found {
			return false
		}
	}
	return true
}

// CostCalculator methods

func NewCostCalculator() *CostCalculator {
	return &CostCalculator{
		baseCosts: make(map[string]float64),
	}
}

// PerformanceDB methods

func NewPerformanceDB() *PerformanceDB {
	return &PerformanceDB{
		metrics: make(map[string]*PerformanceMetrics),
	}
}

func (pdb *PerformanceDB) RecordSelection(modelID string) {
	if metrics, exists := pdb.metrics[modelID]; exists {
		metrics.TotalRequests++
	} else {
		pdb.metrics[modelID] = &PerformanceMetrics{
			ModelID:         modelID,
			TotalRequests:   1,
			LastUpdated:     time.Now(),
			AccuracyHistory: make([]float64, 0),
			LatencyHistory:  make([]time.Duration, 0),
		}
	}
}

func (pdb *PerformanceDB) UpdateMetrics(modelID string, latency time.Duration, cost float64, success bool) {
	metrics, exists := pdb.metrics[modelID]
	if !exists {
		metrics = &PerformanceMetrics{
			ModelID:         modelID,
			AccuracyHistory: make([]float64, 0),
			LatencyHistory:  make([]time.Duration, 0),
		}
		pdb.metrics[modelID] = metrics
	}

	if success {
		metrics.SuccessfulReqs++
	} else {
		metrics.FailedRequests++
	}

	// Update latency
	if metrics.TotalRequests == 0 {
		metrics.AvgLatency = latency
	} else {
		metrics.AvgLatency = time.Duration(
			(int64(metrics.AvgLatency)*metrics.TotalRequests + int64(latency)) /
				(metrics.TotalRequests + 1))
	}

	// Update cost
	if metrics.TotalRequests == 0 {
		metrics.AvgCost = cost
	} else {
		metrics.AvgCost = (metrics.AvgCost*float64(metrics.TotalRequests) + cost) /
			float64(metrics.TotalRequests+1)
	}

	metrics.TotalRequests++
	metrics.LastUpdated = time.Now()

	// Add to history (keep last 100 entries)
	metrics.LatencyHistory = append(metrics.LatencyHistory, latency)
	if len(metrics.LatencyHistory) > 100 {
		metrics.LatencyHistory = metrics.LatencyHistory[1:]
	}
}
