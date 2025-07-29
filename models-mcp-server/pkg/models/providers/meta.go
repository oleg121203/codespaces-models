package providers

import (
	"context"
	"fmt"
	"time"

	"github.com/oleg121203/models-mcp-server/pkg/github"
)

// MetaProvider implements GitHub Models provider for Meta (Llama) models
type MetaProvider struct {
	client   *github.Client
	registry *github.ModelsRegistry
	baseURL  string
}

// MetaModelConfig represents Meta-specific model configuration
type MetaModelConfig struct {
	ModelID           string   `json:"model_id"`
	MaxTokens         int      `json:"max_tokens"`
	Temperature       float64  `json:"temperature"`
	TopP              float64  `json:"top_p"`
	TopK              int      `json:"top_k"`
	RepetitionPenalty float64  `json:"repetition_penalty"`
	StopSequences     []string `json:"stop_sequences,omitempty"`
	SystemPrompt      string   `json:"system_prompt,omitempty"`
	VisionEnabled     bool     `json:"vision_enabled"`
	FunctionCalling   bool     `json:"function_calling"`
}

// NewMetaProvider creates a new Meta provider
func NewMetaProvider(client *github.Client, registry *github.ModelsRegistry) *MetaProvider {
	return &MetaProvider{
		client:   client,
		registry: registry,
		baseURL:  "https://models.inference.ai.azure.com",
	}
}

// GetAvailableModels returns all available Meta models
func (p *MetaProvider) GetAvailableModels(ctx context.Context) ([]github.GitHubModel, error) {
	return p.registry.GetModelsByProvider(ctx, github.ProviderMeta)
}

// GetModel retrieves a specific Meta model
func (p *MetaProvider) GetModel(ctx context.Context, modelID string) (*github.GitHubModel, error) {
	model, err := p.registry.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	if model.Provider != github.ProviderMeta {
		return nil, fmt.Errorf("model %s is not a Meta model", modelID)
	}

	return model, nil
}

// GetOptimalConfig returns optimal configuration for Meta models
func (p *MetaProvider) GetOptimalConfig(ctx context.Context, modelID string, useCase string) (*MetaModelConfig, error) {
	model, err := p.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	config := &MetaModelConfig{
		ModelID:           modelID,
		MaxTokens:         model.MaxOutputTokens,
		Temperature:       0.7,
		TopP:              0.9,
		TopK:              40,
		RepetitionPenalty: 1.1,
	}

	// Adjust configuration based on use case
	switch useCase {
	case "code_generation":
		config.Temperature = 0.2
		config.TopP = 0.8
		config.TopK = 20
		config.RepetitionPenalty = 1.0
		config.SystemPrompt = "You are an expert programmer. Generate clean, efficient, and well-documented code."

	case "creative_writing":
		config.Temperature = 0.9
		config.TopP = 0.95
		config.TopK = 50
		config.RepetitionPenalty = 1.2
		config.SystemPrompt = "You are a creative writing assistant. Generate engaging and original content."

	case "instruction_following":
		config.Temperature = 0.3
		config.TopP = 0.85
		config.TopK = 30
		config.RepetitionPenalty = 1.1
		config.SystemPrompt = "You are a helpful assistant that follows instructions precisely."

	case "conversational":
		config.Temperature = 0.8
		config.TopP = 0.9
		config.TopK = 40
		config.RepetitionPenalty = 1.15
		config.SystemPrompt = "You are a helpful, harmless, and honest assistant."

	case "reasoning":
		config.Temperature = 0.4
		config.TopP = 0.85
		config.TopK = 25
		config.RepetitionPenalty = 1.0
		config.SystemPrompt = "You are an expert reasoning assistant. Think step by step and provide logical analysis."

	case "vision_analysis":
		config.Temperature = 0.3
		config.TopP = 0.8
		config.TopK = 20
		config.VisionEnabled = true
		config.SystemPrompt = "You are an expert at analyzing images. Provide detailed and accurate descriptions."
	}

	// Enable capabilities based on model
	for _, cap := range model.Capabilities {
		switch cap {
		case github.CapabilityVision:
			config.VisionEnabled = true
		case github.CapabilityFunctionCalling:
			config.FunctionCalling = true
		}
	}

	return config, nil
}

// ValidateConfig validates a Meta model configuration
func (p *MetaProvider) ValidateConfig(ctx context.Context, config *MetaModelConfig) error {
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

	// Validate top_k
	if config.TopK < 1 || config.TopK > 100 {
		return fmt.Errorf("top_k must be between 1 and 100, got %d", config.TopK)
	}

	// Validate repetition penalty
	if config.RepetitionPenalty < 0.5 || config.RepetitionPenalty > 2.0 {
		return fmt.Errorf("repetition_penalty must be between 0.5 and 2.0, got %f", config.RepetitionPenalty)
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

// GetModelRecommendations returns recommendations for Meta models
func (p *MetaProvider) GetModelRecommendations(ctx context.Context, useCase string) ([]string, error) {
	models, err := p.GetAvailableModels(ctx)
	if err != nil {
		return nil, err
	}

	var recommendations []string

	switch useCase {
	case "maximum_capability":
		for _, model := range models {
			if model.ID == "llama-3.1-405b-instruct" {
				recommendations = append(recommendations, fmt.Sprintf("%s - Most capable Llama model for complex tasks", model.Name))
			}
		}

	case "balanced_performance":
		for _, model := range models {
			if model.ID == "llama-3.1-70b-instruct" {
				recommendations = append(recommendations, fmt.Sprintf("%s - Best balance of capability and efficiency", model.Name))
			}
		}

	case "vision_tasks":
		for _, model := range models {
			for _, cap := range model.Capabilities {
				if cap == github.CapabilityVision {
					recommendations = append(recommendations, fmt.Sprintf("%s - Supports multimodal vision tasks", model.Name))
					break
				}
			}
		}

	case "cost_optimization":
		for _, model := range models {
			if model.ID == "llama-3.2-11b-vision-instruct" {
				recommendations = append(recommendations, fmt.Sprintf("%s - Cost-effective with vision support", model.Name))
			}
		}

	case "code_generation":
		recommendations = append(recommendations, "Llama models excel at code generation with proper prompting")
		recommendations = append(recommendations, "Use lower temperature (0.1-0.3) for more deterministic code")
		recommendations = append(recommendations, "Consider using instruction-tuned variants for better following of coding instructions")

	case "multilingual":
		recommendations = append(recommendations, "Llama 3.1+ models have improved multilingual capabilities")
		recommendations = append(recommendations, "Supports English, Spanish, French, German, Italian, Portuguese, Hindi, Thai")
	}

	return recommendations, nil
}

// GetModelLimitations returns known limitations for Meta models
func (p *MetaProvider) GetModelLimitations(ctx context.Context, modelID string) ([]string, error) {
	model, err := p.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	limitations := []string{}

	switch modelID {
	case "llama-3.1-405b-instruct":
		limitations = append(limitations, "Very high computational requirements")
		limitations = append(limitations, "Higher latency due to model size")
		limitations = append(limitations, "Most expensive option per token")

	case "llama-3.2-90b-vision-instruct":
		limitations = append(limitations, "Large model with higher latency")
		limitations = append(limitations, "Significant computational requirements")

	case "llama-3.2-11b-vision-instruct":
		limitations = append(limitations, "May not perform as well on highly complex reasoning tasks")
		limitations = append(limitations, "Smaller parameter count may limit capability depth")
	}

	// Add general limitations
	limitations = append(limitations, fmt.Sprintf("Context length limited to %d tokens", model.ContextLength))
	limitations = append(limitations, fmt.Sprintf("Output limited to %d tokens", model.MaxOutputTokens))

	// Check for missing capabilities
	hasVision := false
	hasFunctionCalling := false
	for _, cap := range model.Capabilities {
		switch cap {
		case github.CapabilityVision:
			hasVision = true
		case github.CapabilityFunctionCalling:
			hasFunctionCalling = true
		}
	}

	if !hasVision {
		limitations = append(limitations, "Does not support image analysis")
	}
	if !hasFunctionCalling {
		limitations = append(limitations, "Limited function calling support compared to OpenAI models")
	}

	// Add model-specific behavioral limitations
	limitations = append(limitations, "May require more specific prompting compared to other model families")
	limitations = append(limitations, "Performance can be sensitive to system prompt quality")

	return limitations, nil
}

// GetPerformanceMetrics returns performance metrics for Meta models
func (p *MetaProvider) GetPerformanceMetrics(ctx context.Context, modelID string) (*github.PerformanceInfo, error) {
	model, err := p.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	if model.Performance != nil {
		return model.Performance, nil
	}

	var performance github.PerformanceInfo

	switch modelID {
	case "llama-3.1-405b-instruct":
		performance = github.PerformanceInfo{
			Latency:          5 * time.Second,
			Throughput:       20.0,
			QualityScore:     9.8,
			ReliabilityScore: 9.5,
			LastBenchmark:    time.Now().Add(-24 * time.Hour),
		}

	case "llama-3.1-70b-instruct":
		performance = github.PerformanceInfo{
			Latency:          3 * time.Second,
			Throughput:       45.0,
			QualityScore:     9.2,
			ReliabilityScore: 9.3,
			LastBenchmark:    time.Now().Add(-24 * time.Hour),
		}

	case "llama-3.2-90b-vision-instruct":
		performance = github.PerformanceInfo{
			Latency:          4 * time.Second,
			Throughput:       35.0,
			QualityScore:     9.4,
			ReliabilityScore: 9.4,
			LastBenchmark:    time.Now().Add(-24 * time.Hour),
		}

	case "llama-3.2-11b-vision-instruct":
		performance = github.PerformanceInfo{
			Latency:          time.Duration(1.5 * float64(time.Second)),
			Throughput:       80.0,
			QualityScore:     8.5,
			ReliabilityScore: 9.1,
			LastBenchmark:    time.Now().Add(-24 * time.Hour),
		}

	default:
		performance = github.PerformanceInfo{
			Latency:          3 * time.Second,
			Throughput:       50.0,
			QualityScore:     8.8,
			ReliabilityScore: 9.2,
			LastBenchmark:    time.Now().Add(-24 * time.Hour),
		}
	}

	return &performance, nil
}

// GetPromptOptimization returns prompt optimization suggestions for Llama models
func (p *MetaProvider) GetPromptOptimization(ctx context.Context, modelID string, task string) ([]string, error) {
	suggestions := []string{}

	// General Llama prompting best practices
	suggestions = append(suggestions, "Use clear, specific instructions")
	suggestions = append(suggestions, "Provide context and examples when possible")
	suggestions = append(suggestions, "Use structured formats (lists, numbered steps) for complex tasks")

	// Task-specific optimizations
	switch task {
	case "code_generation":
		suggestions = append(suggestions, "Specify the programming language explicitly")
		suggestions = append(suggestions, "Include requirements and constraints")
		suggestions = append(suggestions, "Ask for comments and documentation")
		suggestions = append(suggestions, "Example: 'Write a Python function that...'")

	case "analysis":
		suggestions = append(suggestions, "Ask for step-by-step reasoning")
		suggestions = append(suggestions, "Request specific evidence or examples")
		suggestions = append(suggestions, "Use phrases like 'analyze', 'evaluate', 'assess'")

	case "creative_writing":
		suggestions = append(suggestions, "Provide genre, style, and tone preferences")
		suggestions = append(suggestions, "Specify length and format requirements")
		suggestions = append(suggestions, "Include character or setting details")

	case "conversation":
		suggestions = append(suggestions, "Set clear personality and behavior expectations")
		suggestions = append(suggestions, "Provide context about the conversation purpose")
		suggestions = append(suggestions, "Use conversational language in the system prompt")
	}

	// Model-specific suggestions
	if modelID == "llama-3.1-405b-instruct" {
		suggestions = append(suggestions, "Leverage the model's capability for complex multi-step reasoning")
		suggestions = append(suggestions, "Can handle longer, more detailed prompts effectively")
	} else if modelID == "llama-3.2-11b-vision-instruct" {
		suggestions = append(suggestions, "Keep prompts concise and focused")
		suggestions = append(suggestions, "For vision tasks, provide clear image description requests")
	}

	return suggestions, nil
}

// GetScalingRecommendations returns recommendations for scaling Llama model usage
func (p *MetaProvider) GetScalingRecommendations(ctx context.Context, modelID string, expectedVolume int) ([]string, error) {
	_, err := p.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	recommendations := []string{}

	// Volume-based recommendations
	if expectedVolume > 10000 {
		recommendations = append(recommendations, "Consider batch processing for efficiency")
		recommendations = append(recommendations, "Implement request queuing and rate limiting")
		recommendations = append(recommendations, "Monitor token usage and costs closely")
	}

	if expectedVolume > 100000 {
		recommendations = append(recommendations, "Consider model selection based on cost vs. quality trade-offs")
		recommendations = append(recommendations, "Implement sophisticated caching strategies")
		recommendations = append(recommendations, "Consider fine-tuning for specific use cases")
	}

	// Model-specific scaling advice
	switch modelID {
	case "llama-3.1-405b-instruct":
		recommendations = append(recommendations, "Reserve for highest-value, complex tasks")
		recommendations = append(recommendations, "Consider using smaller models for simpler tasks")
		recommendations = append(recommendations, "Implement smart routing based on request complexity")

	case "llama-3.2-11b-vision-instruct":
		recommendations = append(recommendations, "Good for high-volume vision tasks")
		recommendations = append(recommendations, "Cost-effective for mixed text and image processing")
		recommendations = append(recommendations, "Consider for real-time applications due to lower latency")
	}

	return recommendations, nil
}
