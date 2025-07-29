package providers

import (
	"context"
	"fmt"
	"time"

	"github.com/oleg121203/models-mcp-server/pkg/github"
)

// AnthropicProvider implements GitHub Models provider for Anthropic models
type AnthropicProvider struct {
	client   *github.Client
	registry *github.ModelsRegistry
	baseURL  string
}

// AnthropicModelConfig represents Anthropic-specific model configuration
type AnthropicModelConfig struct {
	ModelID       string   `json:"model_id"`
	MaxTokens     int      `json:"max_tokens"`
	Temperature   float64  `json:"temperature"`
	TopP          float64  `json:"top_p"`
	TopK          int      `json:"top_k"`
	StopSequences []string `json:"stop_sequences,omitempty"`
	SystemPrompt  string   `json:"system_prompt,omitempty"`
	VisionEnabled bool     `json:"vision_enabled"`
}

// NewAnthropicProvider creates a new Anthropic provider
func NewAnthropicProvider(client *github.Client, registry *github.ModelsRegistry) *AnthropicProvider {
	return &AnthropicProvider{
		client:   client,
		registry: registry,
		baseURL:  "https://models.inference.ai.azure.com",
	}
}

// GetAvailableModels returns all available Anthropic models
func (p *AnthropicProvider) GetAvailableModels(ctx context.Context) ([]github.GitHubModel, error) {
	return p.registry.GetModelsByProvider(ctx, github.ProviderAnthropic)
}

// GetModel retrieves a specific Anthropic model
func (p *AnthropicProvider) GetModel(ctx context.Context, modelID string) (*github.GitHubModel, error) {
	model, err := p.registry.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	if model.Provider != github.ProviderAnthropic {
		return nil, fmt.Errorf("model %s is not an Anthropic model", modelID)
	}

	return model, nil
}

// GetOptimalConfig returns optimal configuration for Anthropic models
func (p *AnthropicProvider) GetOptimalConfig(ctx context.Context, modelID string, useCase string) (*AnthropicModelConfig, error) {
	model, err := p.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	config := &AnthropicModelConfig{
		ModelID:     modelID,
		MaxTokens:   model.MaxOutputTokens,
		Temperature: 0.7,
		TopP:        0.9,
		TopK:        40,
	}

	// Adjust configuration based on use case
	switch useCase {
	case "analysis":
		config.Temperature = 0.3
		config.TopP = 0.9
		config.SystemPrompt = "You are a helpful assistant focused on providing accurate and detailed analysis."

	case "creative_writing":
		config.Temperature = 1.0
		config.TopP = 0.95
		config.TopK = 50
		config.SystemPrompt = "You are a creative writing assistant focused on generating engaging and original content."

	case "code_generation":
		config.Temperature = 0.2
		config.TopP = 0.8
		config.TopK = 20
		config.SystemPrompt = "You are a programming assistant focused on generating clean, efficient, and well-documented code."

	case "conversation":
		config.Temperature = 0.8
		config.TopP = 0.9
		config.SystemPrompt = "You are Claude, a helpful, harmless, and honest AI assistant."

	case "document_analysis":
		config.Temperature = 0.1
		config.TopP = 0.8
		config.SystemPrompt = "You are an expert document analyst. Provide thorough, accurate analysis of the given content."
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

// ValidateConfig validates an Anthropic model configuration
func (p *AnthropicProvider) ValidateConfig(ctx context.Context, config *AnthropicModelConfig) error {
	model, err := p.GetModel(ctx, config.ModelID)
	if err != nil {
		return err
	}

	// Check max tokens
	if config.MaxTokens > model.MaxOutputTokens {
		return fmt.Errorf("max_tokens %d exceeds model limit %d", config.MaxTokens, model.MaxOutputTokens)
	}

	// Validate temperature
	if config.Temperature < 0 || config.Temperature > 1 {
		return fmt.Errorf("temperature must be between 0 and 1, got %f", config.Temperature)
	}

	// Validate top_p
	if config.TopP < 0 || config.TopP > 1 {
		return fmt.Errorf("top_p must be between 0 and 1, got %f", config.TopP)
	}

	// Validate top_k
	if config.TopK < 1 || config.TopK > 500 {
		return fmt.Errorf("top_k must be between 1 and 500, got %d", config.TopK)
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

	return nil
}

// GetModelRecommendations returns recommendations for Anthropic models
func (p *AnthropicProvider) GetModelRecommendations(ctx context.Context, useCase string) ([]string, error) {
	models, err := p.GetAvailableModels(ctx)
	if err != nil {
		return nil, err
	}

	var recommendations []string

	switch useCase {
	case "complex_analysis":
		for _, model := range models {
			if model.ID == "claude-3-5-sonnet-20241022" {
				recommendations = append(recommendations, fmt.Sprintf("%s - Best for complex analysis and reasoning", model.Name))
			}
		}

	case "fast_responses":
		for _, model := range models {
			if model.ID == "claude-3-haiku-20240307" {
				recommendations = append(recommendations, fmt.Sprintf("%s - Fastest response times", model.Name))
			}
		}

	case "long_context":
		for _, model := range models {
			recommendations = append(recommendations, fmt.Sprintf("%s - Supports %d token context", model.Name, model.ContextLength))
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

	case "writing_assistance":
		recommendations = append(recommendations, "Claude models excel at writing assistance and content generation")
		recommendations = append(recommendations, "Use higher temperature (0.8-1.0) for creative writing")
		recommendations = append(recommendations, "Use lower temperature (0.3-0.5) for technical writing")
	}

	return recommendations, nil
}

// GetModelLimitations returns known limitations for Anthropic models
func (p *AnthropicProvider) GetModelLimitations(ctx context.Context, modelID string) ([]string, error) {
	model, err := p.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	limitations := []string{}

	switch modelID {
	case "claude-3-5-sonnet-20241022":
		limitations = append(limitations, "Higher cost compared to smaller models")
		limitations = append(limitations, "May have longer response times for complex queries")

	case "claude-3-haiku-20240307":
		limitations = append(limitations, "May not perform as well on highly complex reasoning tasks")
		limitations = append(limitations, "Smaller context window for very long documents")
	}

	// Add general limitations
	limitations = append(limitations, fmt.Sprintf("Context length limited to %d tokens", model.ContextLength))
	limitations = append(limitations, fmt.Sprintf("Output limited to %d tokens", model.MaxOutputTokens))
	limitations = append(limitations, "Does not support function calling (use structured outputs instead)")

	// Check vision capability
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

// GetPerformanceMetrics returns performance metrics for Anthropic models
func (p *AnthropicProvider) GetPerformanceMetrics(ctx context.Context, modelID string) (*github.PerformanceInfo, error) {
	model, err := p.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	if model.Performance != nil {
		return model.Performance, nil
	}

	var performance github.PerformanceInfo

	switch modelID {
	case "claude-3-5-sonnet-20241022":
		performance = github.PerformanceInfo{
			Latency:          time.Duration(2.5 * float64(time.Second)),
			Throughput:       60.0,
			QualityScore:     9.7,
			ReliabilityScore: 9.8,
			LastBenchmark:    time.Now().Add(-24 * time.Hour),
		}

	case "claude-3-haiku-20240307":
		performance = github.PerformanceInfo{
			Latency:          800 * time.Millisecond,
			Throughput:       120.0,
			QualityScore:     8.8,
			ReliabilityScore: 9.6,
			LastBenchmark:    time.Now().Add(-24 * time.Hour),
		}

	default:
		performance = github.PerformanceInfo{
			Latency:          2 * time.Second,
			Throughput:       80.0,
			QualityScore:     9.0,
			ReliabilityScore: 9.5,
			LastBenchmark:    time.Now().Add(-24 * time.Hour),
		}
	}

	return &performance, nil
}

// GetContextOptimization returns context optimization recommendations
func (p *AnthropicProvider) GetContextOptimization(ctx context.Context, modelID string, contentLength int) ([]string, error) {
	model, err := p.GetModel(ctx, modelID)
	if err != nil {
		return nil, err
	}

	recommendations := []string{}

	contextUsage := float64(contentLength) / float64(model.ContextLength)

	if contextUsage > 0.9 {
		recommendations = append(recommendations, "Context is near capacity - consider chunking content")
		recommendations = append(recommendations, "Use document summarization for very long texts")
	} else if contextUsage > 0.7 {
		recommendations = append(recommendations, "Context usage is high - monitor for truncation")
		recommendations = append(recommendations, "Consider using key sections instead of full content")
	} else if contextUsage < 0.1 {
		recommendations = append(recommendations, "Context is underutilized - you could include more relevant information")
	}

	// Model-specific recommendations
	if modelID == "claude-3-5-sonnet-20241022" {
		recommendations = append(recommendations, "Sonnet excels with long context - leverage full capacity for complex analysis")
	} else if modelID == "claude-3-haiku-20240307" {
		recommendations = append(recommendations, "Haiku is optimized for concise interactions - keep content focused")
	}

	return recommendations, nil
}

// GetSystemPromptSuggestions returns system prompt suggestions for different use cases
func (p *AnthropicProvider) GetSystemPromptSuggestions(useCase string) []string {
	suggestions := []string{}

	switch useCase {
	case "analysis":
		suggestions = append(suggestions, "You are an expert analyst. Provide thorough, evidence-based analysis with clear reasoning.")
		suggestions = append(suggestions, "You are a data analyst focused on extracting insights and identifying patterns.")

	case "creative_writing":
		suggestions = append(suggestions, "You are a creative writing assistant. Help generate engaging, original content with vivid descriptions.")
		suggestions = append(suggestions, "You are an expert storyteller. Craft compelling narratives with strong character development.")

	case "code_review":
		suggestions = append(suggestions, "You are a senior software engineer. Review code for best practices, security, and performance.")
		suggestions = append(suggestions, "You are a code quality expert. Identify issues and suggest improvements.")

	case "education":
		suggestions = append(suggestions, "You are a patient tutor. Explain concepts clearly with examples and check for understanding.")
		suggestions = append(suggestions, "You are an educational assistant. Break down complex topics into digestible parts.")

	case "research":
		suggestions = append(suggestions, "You are a research assistant. Provide accurate, well-sourced information with citations.")
		suggestions = append(suggestions, "You are an academic researcher. Maintain objectivity and cite relevant sources.")

	default:
		suggestions = append(suggestions, "You are Claude, a helpful, harmless, and honest AI assistant.")
		suggestions = append(suggestions, "You are a knowledgeable assistant focused on providing accurate and helpful responses.")
	}

	return suggestions
}
