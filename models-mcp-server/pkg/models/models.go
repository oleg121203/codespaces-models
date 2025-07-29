package models

import (
	"context"
	"encoding/json"
	"fmt"
	"time"
)

// Model represents an AI model configuration
type Model struct {
	ID           string            `json:"id"`
	Name         string            `json:"name"`
	Provider     string            `json:"provider"`
	Type         string            `json:"type"` // text, vision, multimodal, embedding
	MaxTokens    int               `json:"max_tokens"`
	InputPrice   float64           `json:"input_price"`   // per 1K tokens
	OutputPrice  float64           `json:"output_price"`  // per 1K tokens
	Capabilities []string          `json:"capabilities"`  // text, vision, function_calling, streaming
	Rating       float64           `json:"rating"`        // average rating
	Latency      time.Duration     `json:"latency"`       // average response time
	Metadata     map[string]string `json:"metadata"`
}

// Message represents a conversation message
type Message struct {
	Role      string                 `json:"role"`
	Content   string                 `json:"content,omitempty"`
	Images    []string               `json:"images,omitempty"`    // base64 encoded
	Metadata  map[string]interface{} `json:"metadata,omitempty"`
}

// InferenceRequest represents a model inference request
type InferenceRequest struct {
	Model       string                 `json:"model"`
	Messages    []Message              `json:"messages"`
	Parameters  map[string]interface{} `json:"parameters,omitempty"`
	Tools       []Tool                 `json:"tools,omitempty"`
	Stream      bool                   `json:"stream,omitempty"`
	AutoSelect  bool                   `json:"auto_select,omitempty"`
}

// InferenceResponse represents a model inference response
type InferenceResponse struct {
	ID         string                 `json:"id"`
	Model      string                 `json:"model"`
	Content    string                 `json:"content"`
	Usage      Usage                  `json:"usage"`
	Metadata   map[string]interface{} `json:"metadata,omitempty"`
	ToolCalls  []ToolCall             `json:"tool_calls,omitempty"`
	Latency    time.Duration          `json:"latency"`
	Cost       float64                `json:"cost"`
}

// Usage represents token usage information
type Usage struct {
	InputTokens  int `json:"input_tokens"`
	OutputTokens int `json:"output_tokens"`
	TotalTokens  int `json:"total_tokens"`
}

// Tool represents a function calling tool
type Tool struct {
	Type     string   `json:"type"`
	Function Function `json:"function"`
}

// Function represents a function definition
type Function struct {
	Name        string                 `json:"name"`
	Description string                 `json:"description"`
	Parameters  map[string]interface{} `json:"parameters"`
}

// ToolCall represents a function call
type ToolCall struct {
	ID       string `json:"id"`
	Type     string `json:"type"`
	Function struct {
		Name      string `json:"name"`
		Arguments string `json:"arguments"`
	} `json:"function"`
}

// ComparisonRequest represents a model comparison request
type ComparisonRequest struct {
	Models             []string               `json:"models"`
	Prompt             string                 `json:"prompt"`
	Messages           []Message              `json:"messages,omitempty"`
	EvaluationCriteria EvaluationCriteria     `json:"evaluation_criteria"`
	Parameters         map[string]interface{} `json:"parameters,omitempty"`
}

// EvaluationCriteria represents evaluation metrics
type EvaluationCriteria struct {
	Metrics    []string `json:"metrics"`    // accuracy, latency, cost, quality
	Weights    map[string]float64 `json:"weights,omitempty"`
	Threshold  float64  `json:"threshold,omitempty"`
}

// ComparisonResult represents the result of model comparison
type ComparisonResult struct {
	Models  map[string]ModelResult `json:"models"`
	Winner  string                 `json:"winner"`
	Summary string                 `json:"summary"`
}

// ModelResult represents individual model result in comparison
type ModelResult struct {
	Response InferenceResponse      `json:"response"`
	Scores   map[string]float64     `json:"scores"`
	Rank     int                    `json:"rank"`
}

// Provider interface for different AI providers
type Provider interface {
	GetModels(ctx context.Context) ([]Model, error)
	Inference(ctx context.Context, req InferenceRequest) (*InferenceResponse, error)
	Stream(ctx context.Context, req InferenceRequest) (<-chan InferenceResponse, error)
}

// ModelManager handles model operations
type ModelManager struct {
	providers    map[string]Provider
	models       []Model
	ratingSystem RatingSystem
	autoSelector AutoSelector
}

// RatingSystem interface for model rating
type RatingSystem interface {
	RateResponse(ctx context.Context, modelID string, request InferenceRequest, response InferenceResponse, userRating float64) error
	GetModelRating(ctx context.Context, modelID string) (float64, error)
	GetTopModels(ctx context.Context, criteria string, limit int) ([]Model, error)
}

// AutoSelector interface for automatic model selection
type AutoSelector interface {
	SelectModel(ctx context.Context, request InferenceRequest) (string, error)
	UpdateModelPerformance(ctx context.Context, modelID string, latency time.Duration, cost float64, quality float64) error
}

// NewModelManager creates a new model manager
func NewModelManager() *ModelManager {
	return &ModelManager{
		providers: make(map[string]Provider),
		models:    []Model{},
	}
}

// RegisterProvider registers a new AI provider
func (mm *ModelManager) RegisterProvider(name string, provider Provider) {
	mm.providers[name] = provider
}

// GetModels returns all available models
func (mm *ModelManager) GetModels(ctx context.Context) ([]Model, error) {
	var allModels []Model
	
	for _, provider := range mm.providers {
		models, err := provider.GetModels(ctx)
		if err != nil {
			continue // Continue with other providers
		}
		allModels = append(allModels, models...)
	}
	
	mm.models = allModels
	return allModels, nil
}

// Inference performs inference with automatic model selection if requested
func (mm *ModelManager) Inference(ctx context.Context, req InferenceRequest) (*InferenceResponse, error) {
	modelID := req.Model
	
	if req.AutoSelect && mm.autoSelector != nil {
		selectedModel, err := mm.autoSelector.SelectModel(ctx, req)
		if err == nil {
			modelID = selectedModel
		}
	}
	
	// Find the provider for this model
	provider, err := mm.findProvider(modelID)
	if err != nil {
		return nil, err
	}
	
	req.Model = modelID
	return provider.Inference(ctx, req)
}

// CompareModels compares multiple models on the same task
func (mm *ModelManager) CompareModels(ctx context.Context, req ComparisonRequest) (*ComparisonResult, error) {
	results := make(map[string]ModelResult)
	
	for _, modelID := range req.Models {
		provider, err := mm.findProvider(modelID)
		if err != nil {
			continue
		}
		
		inferenceReq := InferenceRequest{
			Model:      modelID,
			Messages:   req.Messages,
			Parameters: req.Parameters,
		}
		
		if req.Prompt != "" {
			inferenceReq.Messages = []Message{
				{Role: "user", Content: req.Prompt},
			}
		}
		
		response, err := provider.Inference(ctx, inferenceReq)
		if err != nil {
			continue
		}
		
		scores := mm.evaluateResponse(response, req.EvaluationCriteria)
		results[modelID] = ModelResult{
			Response: *response,
			Scores:   scores,
		}
	}
	
	// Rank models
	winner := mm.rankModels(results, req.EvaluationCriteria)
	
	return &ComparisonResult{
		Models:  results,
		Winner:  winner,
		Summary: mm.generateComparisonSummary(results, winner),
	}, nil
}

func (mm *ModelManager) findProvider(modelID string) (Provider, error) {
	for _, provider := range mm.providers {
		// This is a simplified check - in reality, you'd want to maintain
		// a mapping of models to providers
		return provider, nil
	}
	return nil, fmt.Errorf("no provider found for model %s", modelID)
}

func (mm *ModelManager) evaluateResponse(response *InferenceResponse, criteria EvaluationCriteria) map[string]float64 {
	scores := make(map[string]float64)
	
	for _, metric := range criteria.Metrics {
		switch metric {
		case "latency":
			// Lower latency is better, normalize to 0-1 scale
			scores[metric] = 1.0 - (float64(response.Latency.Milliseconds()) / 10000.0)
		case "cost":
			// Lower cost is better
			scores[metric] = 1.0 - (response.Cost / 1.0) // Normalize based on expected max cost
		case "quality":
			// This would require more sophisticated evaluation
			scores[metric] = 0.8 // Placeholder
		}
	}
	
	return scores
}

func (mm *ModelManager) rankModels(results map[string]ModelResult, criteria EvaluationCriteria) string {
	var bestModel string
	var bestScore float64
	
	for modelID, result := range results {
		totalScore := 0.0
		totalWeight := 0.0
		
		for metric, score := range result.Scores {
			weight := 1.0
			if criteria.Weights != nil {
				if w, exists := criteria.Weights[metric]; exists {
					weight = w
				}
			}
			totalScore += score * weight
			totalWeight += weight
		}
		
		avgScore := totalScore / totalWeight
		if avgScore > bestScore {
			bestScore = avgScore
			bestModel = modelID
		}
	}
	
	return bestModel
}

func (mm *ModelManager) generateComparisonSummary(results map[string]ModelResult, winner string) string {
	return fmt.Sprintf("Compared %d models. Winner: %s", len(results), winner)
}
