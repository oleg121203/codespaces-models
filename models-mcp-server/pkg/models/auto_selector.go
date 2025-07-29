package models

import (
	"context"
	"fmt"
	"sort"
	"strings"
	"time"
)

// AutoSelector implements intelligent model selection
type AutoSelector struct {
	modelManager *ModelManager
	ratingSystem RatingSystem
	selectionRules []SelectionRule
	performanceHistory map[string]*ModelPerformance
}

// SelectionRule represents a rule for model selection
type SelectionRule struct {
	Name        string
	Weight      float64
	Evaluator   func(context.Context, InferenceRequest, Model) float64
}

// ModelPerformance tracks model performance over time
type ModelPerformance struct {
	ModelID        string
	LatencyHistory []time.Duration
	CostHistory    []float64
	QualityHistory []float64
	TaskSuccess    map[string]float64
	LastUsed       time.Time
}

// NewAutoSelector creates a new auto selector
func NewAutoSelector(mm *ModelManager, rs RatingSystem) *AutoSelector {
	as := &AutoSelector{
		modelManager: mm,
		ratingSystem: rs,
		performanceHistory: make(map[string]*ModelPerformance),
	}
	
	as.initializeDefaultRules()
	return as
}

// SelectModel automatically selects the best model for a request
func (as *AutoSelector) SelectModel(ctx context.Context, request InferenceRequest) (string, error) {
	models, err := as.modelManager.GetModels(ctx)
	if err != nil {
		return "", err
	}

	// Filter models based on requirements
	candidateModels := as.filterCandidates(request, models)
	if len(candidateModels) == 0 {
		return "", fmt.Errorf("no suitable models found")
	}

	// Score each candidate model
	modelScores := make(map[string]float64)
	for _, model := range candidateModels {
		score := as.calculateModelScore(ctx, request, model)
		modelScores[model.ID] = score
	}

	// Select the best model
	bestModel := as.selectBestModel(modelScores)
	return bestModel, nil
}

// UpdateModelPerformance updates performance metrics for a model
func (as *AutoSelector) UpdateModelPerformance(ctx context.Context, modelID string, latency time.Duration, cost float64, quality float64) error {
	if as.performanceHistory[modelID] == nil {
		as.performanceHistory[modelID] = &ModelPerformance{
			ModelID:     modelID,
			TaskSuccess: make(map[string]float64),
		}
	}

	perf := as.performanceHistory[modelID]
	perf.LatencyHistory = append(perf.LatencyHistory, latency)
	perf.CostHistory = append(perf.CostHistory, cost)
	perf.QualityHistory = append(perf.QualityHistory, quality)
	perf.LastUsed = time.Now()

	// Keep only recent history (last 100 entries)
	maxHistory := 100
	if len(perf.LatencyHistory) > maxHistory {
		perf.LatencyHistory = perf.LatencyHistory[len(perf.LatencyHistory)-maxHistory:]
		perf.CostHistory = perf.CostHistory[len(perf.CostHistory)-maxHistory:]
		perf.QualityHistory = perf.QualityHistory[len(perf.QualityHistory)-maxHistory:]
	}

	return nil
}

func (as *AutoSelector) initializeDefaultRules() {
	as.selectionRules = []SelectionRule{
		{
			Name:   "task_compatibility",
			Weight: 0.3,
			Evaluator: func(ctx context.Context, req InferenceRequest, model Model) float64 {
				return as.evaluateTaskCompatibility(req, model)
			},
		},
		{
			Name:   "performance_rating",
			Weight: 0.25,
			Evaluator: func(ctx context.Context, req InferenceRequest, model Model) float64 {
				rating, _ := as.ratingSystem.GetModelRating(ctx, model.ID)
				return rating / 5.0 // Normalize to 0-1
			},
		},
		{
			Name:   "latency_optimization",
			Weight: 0.2,
			Evaluator: func(ctx context.Context, req InferenceRequest, model Model) float64 {
				return as.evaluateLatency(model)
			},
		},
		{
			Name:   "cost_efficiency",
			Weight: 0.15,
			Evaluator: func(ctx context.Context, req InferenceRequest, model Model) float64 {
				return as.evaluateCostEfficiency(req, model)
			},
		},
		{
			Name:   "capability_match",
			Weight: 0.1,
			Evaluator: func(ctx context.Context, req InferenceRequest, model Model) float64 {
				return as.evaluateCapabilityMatch(req, model)
			},
		},
	}
}

func (as *AutoSelector) filterCandidates(request InferenceRequest, models []Model) []Model {
	var candidates []Model

	for _, model := range models {
		// Check basic requirements
		if !as.meetsBasicRequirements(request, model) {
			continue
		}

		// Check multimodal requirements
		if len(request.Messages) > 0 {
			hasImages := false
			for _, msg := range request.Messages {
				if len(msg.Images) > 0 {
					hasImages = true
					break
				}
			}
			
			if hasImages && !as.hasCapability(model, "vision") {
				continue
			}
		}

		// Check function calling requirements
		if len(request.Tools) > 0 && !as.hasCapability(model, "function_calling") {
			continue
		}

		candidates = append(candidates, model)
	}

	return candidates
}

func (as *AutoSelector) meetsBasicRequirements(request InferenceRequest, model Model) bool {
	// Check token requirements
	estimatedTokens := as.estimateTokens(request)
	if estimatedTokens > model.MaxTokens {
		return false
	}

	// Check if model is available
	// In practice, you'd check if the model is currently operational
	return true
}

func (as *AutoSelector) hasCapability(model Model, capability string) bool {
	for _, cap := range model.Capabilities {
		if cap == capability {
			return true
		}
	}
	return false
}

func (as *AutoSelector) estimateTokens(request InferenceRequest) int {
	// Rough estimation: ~4 characters per token
	totalChars := 0
	for _, msg := range request.Messages {
		totalChars += len(msg.Content)
	}
	return totalChars / 4
}

func (as *AutoSelector) calculateModelScore(ctx context.Context, request InferenceRequest, model Model) float64 {
	totalScore := 0.0
	totalWeight := 0.0

	for _, rule := range as.selectionRules {
		score := rule.Evaluator(ctx, request, model)
		totalScore += score * rule.Weight
		totalWeight += rule.Weight
	}

	if totalWeight == 0 {
		return 0
	}

	return totalScore / totalWeight
}

func (as *AutoSelector) evaluateTaskCompatibility(request InferenceRequest, model Model) float64 {
	taskType := as.determineTaskType(request)
	
	// Model-specific task compatibility scores
	taskScores := map[string]map[string]float64{
		"gpt-4o-mini": {
			"general_chat":    0.9,
			"code_generation": 0.8,
			"vision":          1.0,
			"summarization":   0.9,
			"function_calling": 0.9,
		},
		"gpt-4o": {
			"general_chat":    1.0,
			"code_generation": 0.9,
			"vision":          1.0,
			"summarization":   1.0,
			"function_calling": 1.0,
		},
		"claude-3.5-sonnet": {
			"general_chat":    1.0,
			"code_generation": 1.0,
			"vision":          0.8,
			"summarization":   1.0,
			"function_calling": 0.9,
		},
		"mistral-large": {
			"general_chat":    0.9,
			"code_generation": 0.9,
			"vision":          0.0,
			"summarization":   0.8,
			"function_calling": 0.8,
		},
	}

	if scores, exists := taskScores[model.ID]; exists {
		if score, exists := scores[taskType]; exists {
			return score
		}
	}

	// Default compatibility based on model type
	switch model.Type {
	case "multimodal":
		return 0.9
	case "text":
		return 0.7
	case "embedding":
		if taskType == "embedding" {
			return 1.0
		}
		return 0.0
	default:
		return 0.5
	}
}

func (as *AutoSelector) evaluateLatency(model Model) float64 {
	perf := as.performanceHistory[model.ID]
	if perf == nil || len(perf.LatencyHistory) == 0 {
		// Use model's default latency if available
		defaultLatency := model.Latency
		if defaultLatency == 0 {
			defaultLatency = 2 * time.Second // Default assumption
		}
		return as.normalizeLatency(defaultLatency)
	}

	// Calculate average latency from history
	total := time.Duration(0)
	for _, latency := range perf.LatencyHistory {
		total += latency
	}
	avgLatency := total / time.Duration(len(perf.LatencyHistory))

	return as.normalizeLatency(avgLatency)
}

func (as *AutoSelector) normalizeLatency(latency time.Duration) float64 {
	// Normalize latency to 0-1 scale (lower is better)
	// Assume 10 seconds is the worst acceptable latency
	maxLatency := 10.0 * 1000.0 // 10 seconds in milliseconds
	latencyMs := float64(latency.Milliseconds())
	
	if latencyMs >= maxLatency {
		return 0.0
	}
	
	return 1.0 - (latencyMs / maxLatency)
}

func (as *AutoSelector) evaluateCostEfficiency(request InferenceRequest, model Model) float64 {
	estimatedTokens := as.estimateTokens(request)
	estimatedCost := (float64(estimatedTokens) * model.InputPrice) + 
					 (float64(estimatedTokens) * model.OutputPrice * 0.5) // Assume 50% output ratio

	// Normalize cost to 0-1 scale (lower is better)
	// Assume $1.00 is the maximum acceptable cost
	maxCost := 1.0
	if estimatedCost >= maxCost {
		return 0.0
	}
	
	return 1.0 - (estimatedCost / maxCost)
}

func (as *AutoSelector) evaluateCapabilityMatch(request InferenceRequest, model Model) float64 {
	requiredCapabilities := as.getRequiredCapabilities(request)
	if len(requiredCapabilities) == 0 {
		return 1.0 // No specific requirements
	}

	matchedCapabilities := 0
	for _, required := range requiredCapabilities {
		if as.hasCapability(model, required) {
			matchedCapabilities++
		}
	}

	return float64(matchedCapabilities) / float64(len(requiredCapabilities))
}

func (as *AutoSelector) getRequiredCapabilities(request InferenceRequest) []string {
	var capabilities []string

	// Check for vision requirements
	for _, msg := range request.Messages {
		if len(msg.Images) > 0 {
			capabilities = append(capabilities, "vision")
			break
		}
	}

	// Check for function calling
	if len(request.Tools) > 0 {
		capabilities = append(capabilities, "function_calling")
	}

	// Check for streaming
	if request.Stream {
		capabilities = append(capabilities, "streaming")
	}

	return capabilities
}

func (as *AutoSelector) determineTaskType(request InferenceRequest) string {
	if len(request.Messages) == 0 {
		return "unknown"
	}

	lastMessage := request.Messages[len(request.Messages)-1]
	content := strings.ToLower(lastMessage.Content)

	// Check for images
	if len(lastMessage.Images) > 0 {
		return "vision"
	}

	// Check for function calling
	if len(request.Tools) > 0 {
		return "function_calling"
	}

	// Keyword-based classification
	switch {
	case strings.Contains(content, "code") || strings.Contains(content, "function") || 
		 strings.Contains(content, "programming") || strings.Contains(content, "debug"):
		return "code_generation"
	case strings.Contains(content, "summarize") || strings.Contains(content, "summary"):
		return "summarization"
	case strings.Contains(content, "translate") || strings.Contains(content, "translation"):
		return "translation"
	case strings.Contains(content, "explain") || strings.Contains(content, "what is") ||
		 strings.Contains(content, "how does"):
		return "explanation"
	case strings.Contains(content, "creative") || strings.Contains(content, "story") ||
		 strings.Contains(content, "poem"):
		return "creative_writing"
	case strings.Contains(content, "analyze") || strings.Contains(content, "analysis"):
		return "analysis"
	default:
		return "general_chat"
	}
}

func (as *AutoSelector) selectBestModel(modelScores map[string]float64) string {
	type modelScore struct {
		ModelID string
		Score   float64
	}

	var scores []modelScore
	for modelID, score := range modelScores {
		scores = append(scores, modelScore{ModelID: modelID, Score: score})
	}

	// Sort by score (descending)
	sort.Slice(scores, func(i, j int) bool {
		return scores[i].Score > scores[j].Score
	})

	if len(scores) > 0 {
		return scores[0].ModelID
	}

	return ""
}

// GetModelRecommendations returns model recommendations with explanations
func (as *AutoSelector) GetModelRecommendations(ctx context.Context, request InferenceRequest, limit int) ([]ModelRecommendation, error) {
	models, err := as.modelManager.GetModels(ctx)
	if err != nil {
		return nil, err
	}

	candidateModels := as.filterCandidates(request, models)
	var recommendations []ModelRecommendation

	for _, model := range candidateModels {
		score := as.calculateModelScore(ctx, request, model)
		explanation := as.generateExplanation(ctx, request, model, score)
		
		recommendation := ModelRecommendation{
			Model:       model,
			Score:       score,
			Explanation: explanation,
			EstimatedCost: as.estimateRequestCost(request, model),
			EstimatedLatency: as.estimateRequestLatency(model),
		}
		
		recommendations = append(recommendations, recommendation)
	}

	// Sort by score
	sort.Slice(recommendations, func(i, j int) bool {
		return recommendations[i].Score > recommendations[j].Score
	})

	// Limit results
	if limit > 0 && len(recommendations) > limit {
		recommendations = recommendations[:limit]
	}

	return recommendations, nil
}

// ModelRecommendation represents a model recommendation
type ModelRecommendation struct {
	Model            Model         `json:"model"`
	Score            float64       `json:"score"`
	Explanation      string        `json:"explanation"`
	EstimatedCost    float64       `json:"estimated_cost"`
	EstimatedLatency time.Duration `json:"estimated_latency"`
}

func (as *AutoSelector) generateExplanation(ctx context.Context, request InferenceRequest, model Model, score float64) string {
	var reasons []string

	// Task compatibility
	taskType := as.determineTaskType(request)
	taskScore := as.evaluateTaskCompatibility(request, model)
	if taskScore > 0.8 {
		reasons = append(reasons, fmt.Sprintf("Excellent for %s tasks", taskType))
	} else if taskScore > 0.6 {
		reasons = append(reasons, fmt.Sprintf("Good for %s tasks", taskType))
	}

	// Performance
	rating, _ := as.ratingSystem.GetModelRating(ctx, model.ID)
	if rating > 4.0 {
		reasons = append(reasons, "High user satisfaction")
	} else if rating > 3.0 {
		reasons = append(reasons, "Good user feedback")
	}

	// Cost efficiency
	costScore := as.evaluateCostEfficiency(request, model)
	if costScore > 0.8 {
		reasons = append(reasons, "Cost-effective")
	} else if costScore < 0.3 {
		reasons = append(reasons, "Higher cost")
	}

	// Latency
	latencyScore := as.evaluateLatency(model)
	if latencyScore > 0.8 {
		reasons = append(reasons, "Fast response")
	} else if latencyScore < 0.3 {
		reasons = append(reasons, "Slower response")
	}

	if len(reasons) == 0 {
		return "Standard model option"
	}

	return strings.Join(reasons, ", ")
}

func (as *AutoSelector) estimateRequestCost(request InferenceRequest, model Model) float64 {
	estimatedTokens := as.estimateTokens(request)
	return (float64(estimatedTokens) * model.InputPrice) + 
		   (float64(estimatedTokens) * model.OutputPrice * 0.5)
}

func (as *AutoSelector) estimateRequestLatency(model Model) time.Duration {
	perf := as.performanceHistory[model.ID]
	if perf != nil && len(perf.LatencyHistory) > 0 {
		// Calculate median latency
		latencies := make([]time.Duration, len(perf.LatencyHistory))
		copy(latencies, perf.LatencyHistory)
		sort.Slice(latencies, func(i, j int) bool {
			return latencies[i] < latencies[j]
		})
		return latencies[len(latencies)/2]
	}

	// Use model's default latency or estimate based on model type
	if model.Latency > 0 {
		return model.Latency
	}

	// Default estimates
	switch model.Type {
	case "multimodal":
		return 3 * time.Second
	case "text":
		return 2 * time.Second
	default:
		return 2 * time.Second
	}
}
