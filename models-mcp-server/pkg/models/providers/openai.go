package providers

import (
	"context"
	"fmt"
	"time"

	"github.com/oleg121203/models-mcp-server/pkg/github"
)

// OpenAIProvider implements GitHub Models provider for OpenAI models
type OpenAIProvider struct {
	client   *github.Client
	registry *github.ModelsRegistry
	baseURL  string
}

// OpenAIModelConfig represents OpenAI-specific model configuration
type OpenAIModelConfig struct {
	ModelID          string          `json:"model_id"`
	MaxTokens        int             `json:"max_tokens"`
	Temperature      float64         `json:"temperature"`
	TopP             float64         `json:"top_p"`
	PresencePenalty  float64         `json:"presence_penalty"`
	FrequencyPenalty float64         `json:"frequency_penalty"`
	Stop             []string        `json:"stop,omitempty"`
	LogitBias        map[string]int  `json:"logit_bias,omitempty"`
	User             string          `json:"user,omitempty"`
	VisionEnabled    bool            `json:"vision_enabled"`
	FunctionCalling  bool            `json:"function_calling"`
	ResponseFormat   *ResponseFormat `json:"response_format,omitempty"`
}

// ResponseFormat specifies the format of the model response
type ResponseFormat struct {
	Type string `json:"type"` // "text" or "json_object"
}

// NewOpenAIProvider creates a new OpenAI provider
func NewOpenAIProvider(client *github.Client, registry *github.ModelsRegistry) *OpenAIProvider {
	return &OpenAIProvider{
		client:   client,
		registry: registry,
		baseURL:  "https://models.inference.ai.azure.com",
	}
}

// GetAvailableModels returns all available OpenAI models
func (p *OpenAIProvider) GetAvailableModels(ctx context.Context) ([]github.GitHubModel, error) {
	return p.registry.GetModelsByProvider(ctx, github.ProviderOpenAI)
}

// GetModel retrieves a specific OpenAI model
func (p *OpenAIProvider) GetModel(ctx context.Context, modelID string) (*github.GitHubModel, error) {
	model, err := p.registry.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	// Verify this is an OpenAI model
	if model.Provider != github.ProviderOpenAI {
		return nil, fmt.Errorf("model %s is not an OpenAI model", modelID)
	}

	return model, nil
}

// GetModelCapabilities returns the capabilities of an OpenAI model
func (p *OpenAIProvider) GetModelCapabilities(ctx context.Context, modelID string) ([]github.ModelCapability, error) {
	model, err := p.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	return model.Capabilities, nil
}

// GetOptimalConfig returns optimal configuration for a specific OpenAI model
func (p *OpenAIProvider) GetOptimalConfig(ctx context.Context, modelID string, useCase string) (*OpenAIModelConfig, error) {
	model, err := p.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	config := &OpenAIModelConfig{
		ModelID:     modelID,
		MaxTokens:   model.MaxOutputTokens,
		Temperature: 0.7,
		TopP:        1.0,
	}

	// Adjust configuration based on use case
	switch useCase {
	case "code_generation":
		config.Temperature = 0.1 // Lower temperature for more deterministic code
		config.TopP = 0.95

	case "creative_writing":
		config.Temperature = 0.9 // Higher temperature for creativity
		config.TopP = 1.0

	case "analysis":
		config.Temperature = 0.3 // Medium temperature for analytical tasks
		config.TopP = 0.9

	case "function_calling":
		config.Temperature = 0.1 // Very deterministic for function calls
		config.FunctionCalling = true

	default:
		// Keep default values
	}

	// Enable vision for vision-capable models
	for _, cap := range model.Capabilities {
		if cap == github.CapabilityVision {
			config.VisionEnabled = true
			break
		}
	}

	return config, nil
}

// ValidateConfig validates an OpenAI model configuration
func (p *OpenAIProvider) ValidateConfig(ctx context.Context, config *OpenAIModelConfig) error {
	model, err := p.GetModel(ctx, config.ModelID)
	if err != nil {
		return err
	}

	// Check max tokens
	if config.MaxTokens > model.MaxOutputTokens {
		return fmt.Errorf("max_tokens %d exceeds model limit %d", config.MaxTokens, model.MaxOutputTokens)
	}

	// Validate temperature
	if config.Temperature < 0 || config.Temperature > 2 {
		return fmt.Errorf("temperature must be between 0 and 2, got %f", config.Temperature)
	}

	// Validate top_p
	if config.TopP < 0 || config.TopP > 1 {
		return fmt.Errorf("top_p must be between 0 and 1, got %f", config.TopP)
	}

	// Validate penalties
	if config.PresencePenalty < -2 || config.PresencePenalty > 2 {
		return fmt.Errorf("presence_penalty must be between -2 and 2, got %f", config.PresencePenalty)
	}

	if config.FrequencyPenalty < -2 || config.FrequencyPenalty > 2 {
		return fmt.Errorf("frequency_penalty must be between -2 and 2, got %f", config.FrequencyPenalty)
	}

	// Check vision capability
	if config.VisionEnabled {
		hasVision := false
		for _, cap := range model.Capabilities {
			if cap == github.CapabilityVision {
				hasVision = true
				break
			}
		}
		if !hasVision {
			return fmt.Errorf("model %s does not support vision", config.ModelID)
		}
	}

	// Check function calling capability
	if config.FunctionCalling {
		hasFunctionCalling := false
		for _, cap := range model.Capabilities {
			if cap == github.CapabilityFunctionCalling {
				hasFunctionCalling = true
				break
			}
		}
		if !hasFunctionCalling {
			return fmt.Errorf("model %s does not support function calling", config.ModelID)
		}
	}

	return nil
}

// GetModelPricing returns pricing information for an OpenAI model
func (p *OpenAIProvider) GetModelPricing(ctx context.Context, modelID string) (*github.PricingInfo, *github.PricingInfo, error) {
	model, err := p.GetModel(ctx, modelID)
	if err != nil {
		return nil, nil, err
	}

	return model.InputPricing, model.OutputPricing, nil
}

// EstimateCost estimates the cost for a request to an OpenAI model
func (p *OpenAIProvider) EstimateCost(ctx context.Context, modelID string, inputTokens, outputTokens int) (float64, error) {
	inputPricing, outputPricing, err := p.GetModelPricing(ctx, modelID)
	if err != nil {
		return 0, err
	}

	var totalCost float64

	if inputPricing != nil {
		totalCost += float64(inputTokens) * inputPricing.PerToken
	}

	if outputPricing != nil {
		totalCost += float64(outputTokens) * outputPricing.PerToken
	}

	return totalCost, nil
}

// GetModelRecommendations returns recommendations for using OpenAI models
func (p *OpenAIProvider) GetModelRecommendations(ctx context.Context, useCase string) ([]string, error) {
	models, err := p.GetAvailableModels(ctx)
	if err != nil {
		return nil, err
	}

	var recommendations []string

	switch useCase {
	case "complex_reasoning":
		for _, model := range models {
			if model.ID == "gpt-4o" {
				recommendations = append(recommendations, fmt.Sprintf("%s - Best for complex reasoning tasks", model.Name))
			}
		}

	case "cost_optimization":
		for _, model := range models {
			if model.ID == "gpt-4o-mini" {
				recommendations = append(recommendations, fmt.Sprintf("%s - Most cost-effective option", model.Name))
			}
		}

	case "vision_tasks":
		for _, model := range models {
			for _, cap := range model.Capabilities {
				if cap == github.CapabilityVision {
					recommendations = append(recommendations, fmt.Sprintf("%s - Supports image analysis", model.Name))
					break
				}
			}
		}

	case "function_calling":
		for _, model := range models {
			for _, cap := range model.Capabilities {
				if cap == github.CapabilityFunctionCalling {
					recommendations = append(recommendations, fmt.Sprintf("%s - Supports function calling", model.Name))
					break
				}
			}
		}

	case "code_generation":
		for _, model := range models {
			for _, cap := range model.Capabilities {
				if cap == github.CapabilityCodeGeneration {
					recommendations = append(recommendations, fmt.Sprintf("%s - Excellent for code generation", model.Name))
					break
				}
			}
		}
	}

	return recommendations, nil
}

// GetModelLimitations returns known limitations for OpenAI models
func (p *OpenAIProvider) GetModelLimitations(ctx context.Context, modelID string) ([]string, error) {
	model, err := p.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	limitations := []string{}

	// Add common limitations based on model
	switch modelID {
	case "gpt-4o":
		limitations = append(limitations, "Higher cost per token compared to smaller models")
		limitations = append(limitations, "May have longer response times for complex queries")

	case "gpt-4o-mini":
		limitations = append(limitations, "May not perform as well on highly complex reasoning tasks")
		limitations = append(limitations, "Limited context understanding compared to larger models")
	}

	// Add general limitations
	limitations = append(limitations, fmt.Sprintf("Context length limited to %d tokens", model.ContextLength))
	limitations = append(limitations, fmt.Sprintf("Output limited to %d tokens", model.MaxOutputTokens))

	// Add capability-specific limitations
	hasVision := false
	for _, cap := range model.Capabilities {
		if cap == github.CapabilityVision {
			hasVision = true
			break
		}
	}
	if !hasVision {
		limitations = append(limitations, "Does not support image analysis")
	}

	return limitations, nil
}

// GetPerformanceMetrics returns performance metrics for OpenAI models
func (p *OpenAIProvider) GetPerformanceMetrics(ctx context.Context, modelID string) (*github.PerformanceInfo, error) {
	model, err := p.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	// Return performance info if available
	if model.Performance != nil {
		return model.Performance, nil
	}

	// Provide default performance estimates
	var performance github.PerformanceInfo

	switch modelID {
	case "gpt-4o":
		performance = github.PerformanceInfo{
			Latency:          3 * time.Second,
			Throughput:       50.0, // tokens per second
			QualityScore:     9.5,
			ReliabilityScore: 9.8,
			LastBenchmark:    time.Now().Add(-24 * time.Hour),
		}

	case "gpt-4o-mini":
		performance = github.PerformanceInfo{
			Latency:          1 * time.Second,
			Throughput:       100.0, // tokens per second
			QualityScore:     8.5,
			ReliabilityScore: 9.5,
			LastBenchmark:    time.Now().Add(-24 * time.Hour),
		}

	default:
		performance = github.PerformanceInfo{
			Latency:          2 * time.Second,
			Throughput:       75.0,
			QualityScore:     8.0,
			ReliabilityScore: 9.0,
			LastBenchmark:    time.Now().Add(-24 * time.Hour),
		}
	}

	return &performance, nil
}
