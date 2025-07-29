package models

import (
	"context"
	"fmt"
	"log"
	"strings"
	"sync"
)

// CapabilityAnalyzer analyzes and categorizes model capabilities
type CapabilityAnalyzer struct {
	models []Model
	mutex  sync.RWMutex
	logger *log.Logger
}

// Capability represents a specific model capability
type Capability struct {
	Name        string   `json:"name"`
	Category    string   `json:"category"`
	Description string   `json:"description"`
	Keywords    []string `json:"keywords"`
	Models      []string `json:"models"` // Model IDs that have this capability
}

// CapabilityCategory represents a category of capabilities
type CapabilityCategory struct {
	Name         string       `json:"name"`
	Description  string       `json:"description"`
	Capabilities []Capability `json:"capabilities"`
}

// AnalysisResult represents the result of capability analysis
type AnalysisResult struct {
	ModelID      string             `json:"model_id"`
	Capabilities map[string]float64 `json:"capabilities"` // capability -> confidence score
	Category     string             `json:"category"`
	Strengths    []string           `json:"strengths"`
	Weaknesses   []string           `json:"weaknesses"`
	UseCase      []string           `json:"use_cases"`
}

// NewCapabilityAnalyzer creates a new capability analyzer
func NewCapabilityAnalyzer(models []Model, logger *log.Logger) *CapabilityAnalyzer {
	return &CapabilityAnalyzer{
		models: models,
		logger: logger,
	}
}

// AnalyzeModel analyzes capabilities of a specific model
func (ca *CapabilityAnalyzer) AnalyzeModel(ctx context.Context, modelID string) (*AnalysisResult, error) {
	ca.mutex.RLock()
	defer ca.mutex.RUnlock()

	// Find the model
	var targetModel *Model
	for _, model := range ca.models {
		if model.ID == modelID {
			targetModel = &model
			break
		}
	}

	if targetModel == nil {
		return nil, fmt.Errorf("model %s not found", modelID)
	}

	result := &AnalysisResult{
		ModelID:      modelID,
		Capabilities: make(map[string]float64),
		Strengths:    []string{},
		Weaknesses:   []string{},
		UseCase:      []string{},
	}

	// Analyze based on model metadata
	ca.analyzeFromMetadata(targetModel, result)

	// Analyze based on capabilities list
	ca.analyzeFromCapabilities(targetModel, result)

	// Analyze based on model type
	ca.analyzeFromType(targetModel, result)

	// Determine category
	result.Category = ca.determineCategory(result)

	// Generate use cases
	result.UseCase = ca.generateUseCases(result)

	return result, nil
}

// analyzeFromMetadata analyzes capabilities based on model metadata
func (ca *CapabilityAnalyzer) analyzeFromMetadata(model *Model, result *AnalysisResult) {
	// Analyze max tokens
	if model.MaxTokens > 100000 {
		result.Capabilities["long-context"] = 0.9
		result.Strengths = append(result.Strengths, "Long context processing")
	} else if model.MaxTokens < 4000 {
		result.Weaknesses = append(result.Weaknesses, "Limited context length")
	}

	// Analyze pricing - lower price might indicate efficiency
	if model.InputPrice < 0.001 {
		result.Capabilities["cost-effective"] = 0.8
		result.Strengths = append(result.Strengths, "Cost-effective")
	}

	if model.OutputPrice < 0.001 {
		result.Capabilities["cost-effective"] = 0.8
	}

	// Analyze latency
	if model.Latency.Milliseconds() < 500 {
		result.Capabilities["low-latency"] = 0.9
		result.Strengths = append(result.Strengths, "Fast response time")
	} else if model.Latency.Milliseconds() > 2000 {
		result.Weaknesses = append(result.Weaknesses, "High latency")
	}

	// Analyze rating
	if model.Rating > 4.5 {
		result.Capabilities["high-quality"] = 0.9
		result.Strengths = append(result.Strengths, "High user rating")
	} else if model.Rating < 3.0 {
		result.Weaknesses = append(result.Weaknesses, "Low user rating")
	}
}

// analyzeFromCapabilities analyzes based on declared capabilities
func (ca *CapabilityAnalyzer) analyzeFromCapabilities(model *Model, result *AnalysisResult) {
	for _, capability := range model.Capabilities {
		switch strings.ToLower(capability) {
		case "text-generation", "text_generation":
			result.Capabilities["text-generation"] = 0.95
		case "vision", "image-understanding":
			result.Capabilities["vision"] = 0.95
		case "function-calling", "function_calling", "tool-use":
			result.Capabilities["function-calling"] = 0.95
		case "code-generation", "code_generation", "coding":
			result.Capabilities["code-generation"] = 0.95
		case "reasoning", "logical-reasoning":
			result.Capabilities["reasoning"] = 0.9
		case "multilingual":
			result.Capabilities["multilingual"] = 0.9
		case "instruction-following", "instruction_following":
			result.Capabilities["instruction-following"] = 0.85
		case "summarization":
			result.Capabilities["summarization"] = 0.85
		case "translation":
			result.Capabilities["translation"] = 0.85
		case "creative-writing", "creative_writing":
			result.Capabilities["creative-writing"] = 0.8
		case "analysis", "analytical":
			result.Capabilities["analysis"] = 0.8
		}
	}
}

// analyzeFromType analyzes based on model type
func (ca *CapabilityAnalyzer) analyzeFromType(model *Model, result *AnalysisResult) {
	switch model.Type {
	case "text":
		result.Capabilities["text-processing"] = 0.9
	case "vision":
		result.Capabilities["image-processing"] = 0.9
		result.Capabilities["multimodal"] = 0.8
	case "multimodal":
		result.Capabilities["multimodal"] = 0.95
		result.Capabilities["text-processing"] = 0.8
		result.Capabilities["image-processing"] = 0.8
	case "embedding":
		result.Capabilities["embedding-generation"] = 0.95
		result.Capabilities["semantic-search"] = 0.9
	}
}

// determineCategory determines the primary category for the model
func (ca *CapabilityAnalyzer) determineCategory(result *AnalysisResult) string {
	if result.Capabilities["multimodal"] > 0.7 {
		return "multimodal"
	}
	if result.Capabilities["vision"] > 0.7 {
		return "vision"
	}
	if result.Capabilities["code-generation"] > 0.7 {
		return "coding"
	}
	if result.Capabilities["reasoning"] > 0.8 {
		return "reasoning"
	}
	if result.Capabilities["embedding-generation"] > 0.7 {
		return "embedding"
	}
	if result.Capabilities["text-generation"] > 0.7 {
		return "text-generation"
	}
	return "general"
}

// generateUseCases generates potential use cases based on capabilities
func (ca *CapabilityAnalyzer) generateUseCases(result *AnalysisResult) []string {
	var useCases []string

	if result.Capabilities["text-generation"] > 0.7 {
		useCases = append(useCases, "Content creation", "Article writing", "Email drafting")
	}

	if result.Capabilities["code-generation"] > 0.7 {
		useCases = append(useCases, "Code generation", "Code completion", "Debugging assistance")
	}

	if result.Capabilities["vision"] > 0.7 {
		useCases = append(useCases, "Image analysis", "OCR", "Visual question answering")
	}

	if result.Capabilities["reasoning"] > 0.7 {
		useCases = append(useCases, "Problem solving", "Logical analysis", "Decision support")
	}

	if result.Capabilities["multilingual"] > 0.7 {
		useCases = append(useCases, "Translation", "Cross-language communication", "International content")
	}

	if result.Capabilities["long-context"] > 0.7 {
		useCases = append(useCases, "Document analysis", "Long document summarization", "Research assistance")
	}

	if result.Capabilities["function-calling"] > 0.7 {
		useCases = append(useCases, "Tool integration", "API interaction", "Workflow automation")
	}

	return useCases
}

// GetModelsByCapability returns models that have a specific capability
func (ca *CapabilityAnalyzer) GetModelsByCapability(ctx context.Context, capability string, minConfidence float64) ([]string, error) {
	ca.mutex.RLock()
	defer ca.mutex.RUnlock()

	var modelIDs []string

	for _, model := range ca.models {
		result, err := ca.AnalyzeModel(ctx, model.ID)
		if err != nil {
			continue
		}

		if confidence, exists := result.Capabilities[capability]; exists && confidence >= minConfidence {
			modelIDs = append(modelIDs, model.ID)
		}
	}

	return modelIDs, nil
}

// CompareModels compares capabilities of multiple models
func (ca *CapabilityAnalyzer) CompareModels(ctx context.Context, modelIDs []string) (map[string]*AnalysisResult, error) {
	results := make(map[string]*AnalysisResult)

	for _, modelID := range modelIDs {
		result, err := ca.AnalyzeModel(ctx, modelID)
		if err != nil {
			ca.logger.Printf("Failed to analyze model %s: %v", modelID, err)
			continue
		}
		results[modelID] = result
	}

	return results, nil
}

// GetCapabilityCategories returns predefined capability categories
func (ca *CapabilityAnalyzer) GetCapabilityCategories() []CapabilityCategory {
	return []CapabilityCategory{
		{
			Name:        "Text Processing",
			Description: "Capabilities related to text understanding and generation",
			Capabilities: []Capability{
				{Name: "text-generation", Category: "text", Description: "Generate human-like text"},
				{Name: "instruction-following", Category: "text", Description: "Follow complex instructions"},
				{Name: "summarization", Category: "text", Description: "Summarize long documents"},
				{Name: "translation", Category: "text", Description: "Translate between languages"},
			},
		},
		{
			Name:        "Vision and Multimodal",
			Description: "Capabilities for processing images and multimodal content",
			Capabilities: []Capability{
				{Name: "vision", Category: "multimodal", Description: "Understand and analyze images"},
				{Name: "multimodal", Category: "multimodal", Description: "Process multiple content types"},
			},
		},
		{
			Name:        "Reasoning and Analysis",
			Description: "Advanced reasoning and analytical capabilities",
			Capabilities: []Capability{
				{Name: "reasoning", Category: "reasoning", Description: "Logical reasoning and problem solving"},
				{Name: "analysis", Category: "reasoning", Description: "Analytical thinking"},
				{Name: "code-generation", Category: "reasoning", Description: "Generate and understand code"},
			},
		},
		{
			Name:        "Technical Features",
			Description: "Technical capabilities and performance characteristics",
			Capabilities: []Capability{
				{Name: "function-calling", Category: "technical", Description: "Interact with external tools"},
				{Name: "long-context", Category: "technical", Description: "Handle long context windows"},
				{Name: "low-latency", Category: "technical", Description: "Fast response times"},
				{Name: "cost-effective", Category: "technical", Description: "Efficient resource usage"},
			},
		},
	}
}
