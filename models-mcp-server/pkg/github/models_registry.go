package github

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"
)

// ModelCapability represents model capabilities
type ModelCapability string

const (
	CapabilityTextGeneration  ModelCapability = "text-generation"
	CapabilityImageGeneration ModelCapability = "image-generation"
	CapabilityVision          ModelCapability = "vision"
	CapabilityFunctionCalling ModelCapability = "function-calling"
	CapabilityCodeGeneration  ModelCapability = "code-generation"
	CapabilityEmbeddings      ModelCapability = "embeddings"
)

// ModelProvider represents the model provider
type ModelProvider string

const (
	ProviderOpenAI    ModelProvider = "openai"
	ProviderAnthropic ModelProvider = "anthropic"
	ProviderMeta      ModelProvider = "meta"
	ProviderMistral   ModelProvider = "mistral"
	ProviderCohere    ModelProvider = "cohere"
	ProviderAI21      ModelProvider = "ai21"
	ProviderMicrosoft ModelProvider = "microsoft"
)

// GitHubModel represents an enhanced GitHub model with extended metadata
type GitHubModel struct {
	ID                string            `json:"id"`
	Name              string            `json:"name"`
	Description       string            `json:"description"`
	Provider          ModelProvider     `json:"provider"`
	Capabilities      []ModelCapability `json:"capabilities"`
	ContextLength     int               `json:"context_length"`
	MaxOutputTokens   int               `json:"max_output_tokens"`
	InputPricing      *PricingInfo      `json:"input_pricing,omitempty"`
	OutputPricing     *PricingInfo      `json:"output_pricing,omitempty"`
	Languages         []string          `json:"languages"`
	CreatedAt         time.Time         `json:"created_at"`
	UpdatedAt         time.Time         `json:"updated_at"`
	Available         bool              `json:"available"`
	Deprecated        bool              `json:"deprecated"`
	RecommendedFor    []string          `json:"recommended_for"`
	Performance       *PerformanceInfo  `json:"performance,omitempty"`
	ModelVersion      string            `json:"model_version"`
	FineTuningSupport bool              `json:"fine_tuning_support"`
}

// PricingInfo represents model pricing information
type PricingInfo struct {
	PerToken    float64   `json:"per_token"`
	Per1MTokens float64   `json:"per_1m_tokens"`
	Currency    string    `json:"currency"`
	LastUpdated time.Time `json:"last_updated"`
}

// PerformanceInfo represents model performance metrics
type PerformanceInfo struct {
	Latency          time.Duration `json:"latency"`           // Average response time
	Throughput       float64       `json:"throughput"`        // Tokens per second
	QualityScore     float64       `json:"quality_score"`     // 0-10 quality rating
	ReliabilityScore float64       `json:"reliability_score"` // 0-10 reliability rating
	LastBenchmark    time.Time     `json:"last_benchmark"`
}

// ModelsRegistry manages GitHub Models discovery and metadata
type ModelsRegistry struct {
	client       *Client
	cacheTimeout time.Duration
}

// NewModelsRegistry creates a new models registry
func NewModelsRegistry(client *Client) *ModelsRegistry {
	return &ModelsRegistry{
		client:       client,
		cacheTimeout: 1 * time.Hour, // Cache models for 1 hour
	}
}

// GetAvailableModels retrieves all available GitHub models
func (r *ModelsRegistry) GetAvailableModels(ctx context.Context) ([]GitHubModel, error) {
	// Try to get from cache first
	cacheKey := "github:models:all"
	if r.client.cache != nil {
		cached, err := r.client.cache.Get(ctx, cacheKey).Result()
		if err == nil {
			var models []GitHubModel
			if err := json.Unmarshal([]byte(cached), &models); err == nil {
				return models, nil
			}
		}
	}

	// Fetch from GitHub API
	models, err := r.fetchModelsFromAPI(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch models: %w", err)
	}

	// Cache the result
	if r.client.cache != nil {
		modelsJSON, _ := json.Marshal(models)
		r.client.cache.Set(ctx, cacheKey, modelsJSON, r.cacheTimeout)
	}

	return models, nil
}

// GetModel retrieves a specific model by ID
func (r *ModelsRegistry) GetModel(ctx context.Context, modelID string) (*GitHubModel, error) {
	// Try cache first
	cacheKey := fmt.Sprintf("github:model:%s", modelID)
	if r.client.cache != nil {
		cached, err := r.client.cache.Get(ctx, cacheKey).Result()
		if err == nil {
			var model GitHubModel
			if err := json.Unmarshal([]byte(cached), &model); err == nil {
				return &model, nil
			}
		}
	}

	// Get all models and find the specific one
	models, err := r.GetAvailableModels(ctx)
	if err != nil {
		return nil, err
	}

	for _, model := range models {
		if model.ID == modelID {
			// Cache the individual model
			if r.client.cache != nil {
				modelJSON, _ := json.Marshal(model)
				r.client.cache.Set(ctx, cacheKey, modelJSON, r.cacheTimeout)
			}
			return &model, nil
		}
	}

	return nil, fmt.Errorf("model %s not found", modelID)
}

// GetModelsByProvider retrieves models from a specific provider
func (r *ModelsRegistry) GetModelsByProvider(ctx context.Context, provider ModelProvider) ([]GitHubModel, error) {
	models, err := r.GetAvailableModels(ctx)
	if err != nil {
		return nil, err
	}

	var filtered []GitHubModel
	for _, model := range models {
		if model.Provider == provider {
			filtered = append(filtered, model)
		}
	}

	return filtered, nil
}

// GetModelsByCapability retrieves models with specific capabilities
func (r *ModelsRegistry) GetModelsByCapability(ctx context.Context, capability ModelCapability) ([]GitHubModel, error) {
	models, err := r.GetAvailableModels(ctx)
	if err != nil {
		return nil, err
	}

	var filtered []GitHubModel
	for _, model := range models {
		for _, cap := range model.Capabilities {
			if cap == capability {
				filtered = append(filtered, model)
				break
			}
		}
	}

	return filtered, nil
}

// fetchModelsFromAPI fetches models from GitHub API and enriches them with metadata
func (r *ModelsRegistry) fetchModelsFromAPI(ctx context.Context) ([]GitHubModel, error) {
	// This is a placeholder - in real implementation this would call the actual GitHub API
	// For now, we'll return a comprehensive list of known GitHub models

	models := []GitHubModel{
		// OpenAI Models
		{
			ID:              "gpt-4o",
			Name:            "GPT-4o",
			Description:     "Latest flagship model with vision and advanced reasoning",
			Provider:        ProviderOpenAI,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityVision, CapabilityFunctionCalling, CapabilityCodeGeneration},
			ContextLength:   128000,
			MaxOutputTokens: 4096,
			InputPricing:    &PricingInfo{Per1MTokens: 5.0, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 15.0, Currency: "USD"},
			Languages:       []string{"en", "es", "fr", "de", "it", "pt", "ru", "ja", "ko", "zh"},
			Available:       true,
			RecommendedFor:  []string{"complex reasoning", "vision tasks", "code generation"},
			ModelVersion:    "2024-08-06",
		},
		{
			ID:              "gpt-4o-mini",
			Name:            "GPT-4o Mini",
			Description:     "Efficient model balancing cost and capability",
			Provider:        ProviderOpenAI,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityVision, CapabilityFunctionCalling},
			ContextLength:   128000,
			MaxOutputTokens: 16384,
			InputPricing:    &PricingInfo{Per1MTokens: 0.15, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 0.6, Currency: "USD"},
			Languages:       []string{"en", "es", "fr", "de", "it", "pt", "ru", "ja", "ko", "zh"},
			Available:       true,
			RecommendedFor:  []string{"cost-effective tasks", "high-volume processing"},
			ModelVersion:    "2024-07-18",
		},

		// Anthropic Models
		{
			ID:              "claude-3-5-sonnet-20241022",
			Name:            "Claude 3.5 Sonnet",
			Description:     "Most capable Claude model for complex tasks",
			Provider:        ProviderAnthropic,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityVision, CapabilityCodeGeneration},
			ContextLength:   200000,
			MaxOutputTokens: 8192,
			InputPricing:    &PricingInfo{Per1MTokens: 3.0, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 15.0, Currency: "USD"},
			Languages:       []string{"en", "es", "fr", "de", "it", "pt", "ru", "ja", "ko", "zh"},
			Available:       true,
			RecommendedFor:  []string{"analysis", "writing", "code generation"},
			ModelVersion:    "20241022",
		},
		{
			ID:              "claude-3-haiku-20240307",
			Name:            "Claude 3 Haiku",
			Description:     "Fastest Claude model for simple tasks",
			Provider:        ProviderAnthropic,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityVision},
			ContextLength:   200000,
			MaxOutputTokens: 4096,
			InputPricing:    &PricingInfo{Per1MTokens: 0.25, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 1.25, Currency: "USD"},
			Languages:       []string{"en", "es", "fr", "de", "it", "pt", "ru", "ja", "ko", "zh"},
			Available:       true,
			RecommendedFor:  []string{"fast responses", "simple tasks", "customer support"},
			ModelVersion:    "20240307",
		},

		// Meta Models
		{
			ID:              "llama-3.2-90b-vision-instruct",
			Name:            "Llama 3.2 90B Vision Instruct",
			Description:     "Large multimodal model with vision capabilities",
			Provider:        ProviderMeta,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityVision, CapabilityCodeGeneration},
			ContextLength:   131072,
			MaxOutputTokens: 4096,
			InputPricing:    &PricingInfo{Per1MTokens: 1.2, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 1.2, Currency: "USD"},
			Languages:       []string{"en", "es", "fr", "de", "it", "pt", "hi", "th"},
			Available:       true,
			RecommendedFor:  []string{"vision tasks", "multimodal reasoning"},
			ModelVersion:    "3.2",
		},
		{
			ID:              "llama-3.2-11b-vision-instruct",
			Name:            "Llama 3.2 11B Vision Instruct",
			Description:     "Efficient multimodal model with vision capabilities",
			Provider:        ProviderMeta,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityVision, CapabilityCodeGeneration},
			ContextLength:   131072,
			MaxOutputTokens: 4096,
			InputPricing:    &PricingInfo{Per1MTokens: 0.35, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 0.35, Currency: "USD"},
			Languages:       []string{"en", "es", "fr", "de", "it", "pt", "hi", "th"},
			Available:       true,
			RecommendedFor:  []string{"cost-effective vision", "edge deployment"},
			ModelVersion:    "3.2",
		},
		{
			ID:              "llama-3.1-405b-instruct",
			Name:            "Llama 3.1 405B Instruct",
			Description:     "Largest and most capable Llama model",
			Provider:        ProviderMeta,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityCodeGeneration, CapabilityFunctionCalling},
			ContextLength:   131072,
			MaxOutputTokens: 4096,
			InputPricing:    &PricingInfo{Per1MTokens: 3.0, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 3.0, Currency: "USD"},
			Languages:       []string{"en", "es", "fr", "de", "it", "pt", "hi", "th"},
			Available:       true,
			RecommendedFor:  []string{"complex reasoning", "advanced coding"},
			ModelVersion:    "3.1",
		},
		{
			ID:              "llama-3.1-70b-instruct",
			Name:            "Llama 3.1 70B Instruct",
			Description:     "High-performance model balancing capability and efficiency",
			Provider:        ProviderMeta,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityCodeGeneration, CapabilityFunctionCalling},
			ContextLength:   131072,
			MaxOutputTokens: 4096,
			InputPricing:    &PricingInfo{Per1MTokens: 0.9, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 0.9, Currency: "USD"},
			Languages:       []string{"en", "es", "fr", "de", "it", "pt", "hi", "th"},
			Available:       true,
			RecommendedFor:  []string{"general purpose", "balanced performance"},
			ModelVersion:    "3.1",
		},

		// Mistral Models
		{
			ID:              "mistral-large-2407",
			Name:            "Mistral Large",
			Description:     "Flagship model with top-tier reasoning capabilities",
			Provider:        ProviderMistral,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityCodeGeneration, CapabilityFunctionCalling},
			ContextLength:   131072,
			MaxOutputTokens: 4096,
			InputPricing:    &PricingInfo{Per1MTokens: 2.0, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 6.0, Currency: "USD"},
			Languages:       []string{"en", "fr", "de", "es", "it", "pt", "ru", "ja", "ko", "zh"},
			Available:       true,
			RecommendedFor:  []string{"complex reasoning", "multilingual tasks"},
			ModelVersion:    "2407",
		},
		{
			ID:              "mistral-small-2409",
			Name:            "Mistral Small",
			Description:     "Cost-effective model for simple tasks",
			Provider:        ProviderMistral,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityCodeGeneration},
			ContextLength:   131072,
			MaxOutputTokens: 4096,
			InputPricing:    &PricingInfo{Per1MTokens: 0.2, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 0.6, Currency: "USD"},
			Languages:       []string{"en", "fr", "de", "es", "it"},
			Available:       true,
			RecommendedFor:  []string{"simple tasks", "cost optimization"},
			ModelVersion:    "2409",
		},
		{
			ID:              "codestral-2405",
			Name:            "Codestral",
			Description:     "Specialized model for code generation and completion",
			Provider:        ProviderMistral,
			Capabilities:    []ModelCapability{CapabilityCodeGeneration, CapabilityTextGeneration},
			ContextLength:   32000,
			MaxOutputTokens: 4096,
			InputPricing:    &PricingInfo{Per1MTokens: 1.0, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 3.0, Currency: "USD"},
			Languages:       []string{"python", "javascript", "typescript", "go", "rust", "java", "c++"},
			Available:       true,
			RecommendedFor:  []string{"code generation", "programming assistance"},
			ModelVersion:    "2405",
		},

		// Cohere Models
		{
			ID:              "command-r-plus-08-2024",
			Name:            "Command R+",
			Description:     "Advanced model with enhanced reasoning and tool use",
			Provider:        ProviderCohere,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityFunctionCalling},
			ContextLength:   128000,
			MaxOutputTokens: 4096,
			InputPricing:    &PricingInfo{Per1MTokens: 2.5, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 10.0, Currency: "USD"},
			Languages:       []string{"en", "fr", "de", "es", "it", "pt", "ja", "ko", "zh", "ar"},
			Available:       true,
			RecommendedFor:  []string{"tool use", "RAG applications"},
			ModelVersion:    "08-2024",
		},
		{
			ID:              "command-r-08-2024",
			Name:            "Command R",
			Description:     "Efficient model for retrieval-augmented generation",
			Provider:        ProviderCohere,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityFunctionCalling},
			ContextLength:   128000,
			MaxOutputTokens: 4096,
			InputPricing:    &PricingInfo{Per1MTokens: 0.15, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 0.6, Currency: "USD"},
			Languages:       []string{"en", "fr", "de", "es", "it", "pt", "ja", "ko", "zh", "ar"},
			Available:       true,
			RecommendedFor:  []string{"RAG applications", "cost-effective tasks"},
			ModelVersion:    "08-2024",
		},

		// AI21 Models
		{
			ID:              "jamba-1.5-large-instruct",
			Name:            "Jamba 1.5 Large",
			Description:     "Hybrid Transformer-Mamba model with long context",
			Provider:        ProviderAI21,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityCodeGeneration},
			ContextLength:   256000,
			MaxOutputTokens: 4096,
			InputPricing:    &PricingInfo{Per1MTokens: 2.0, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 8.0, Currency: "USD"},
			Languages:       []string{"en", "es", "fr", "de", "it", "pt", "ru", "ja", "ko", "zh"},
			Available:       true,
			RecommendedFor:  []string{"long context", "document analysis"},
			ModelVersion:    "1.5",
		},
		{
			ID:              "jamba-1.5-mini-instruct",
			Name:            "Jamba 1.5 Mini",
			Description:     "Efficient hybrid model for cost-effective applications",
			Provider:        ProviderAI21,
			Capabilities:    []ModelCapability{CapabilityTextGeneration, CapabilityCodeGeneration},
			ContextLength:   256000,
			MaxOutputTokens: 4096,
			InputPricing:    &PricingInfo{Per1MTokens: 0.2, Currency: "USD"},
			OutputPricing:   &PricingInfo{Per1MTokens: 0.4, Currency: "USD"},
			Languages:       []string{"en", "es", "fr", "de", "it", "pt"},
			Available:       true,
			RecommendedFor:  []string{"cost optimization", "high throughput"},
			ModelVersion:    "1.5",
		},
	}

	// Add timestamps
	now := time.Now()
	for i := range models {
		models[i].CreatedAt = now.Add(-time.Duration(i) * time.Hour) // Stagger creation times
		models[i].UpdatedAt = now
	}

	return models, nil
}

// SearchModels searches models by query string
func (r *ModelsRegistry) SearchModels(ctx context.Context, query string) ([]GitHubModel, error) {
	models, err := r.GetAvailableModels(ctx)
	if err != nil {
		return nil, err
	}

	query = strings.ToLower(query)
	var results []GitHubModel

	for _, model := range models {
		// Search in ID, name, description, and provider
		if strings.Contains(strings.ToLower(model.ID), query) ||
			strings.Contains(strings.ToLower(model.Name), query) ||
			strings.Contains(strings.ToLower(model.Description), query) ||
			strings.Contains(strings.ToLower(string(model.Provider)), query) {
			results = append(results, model)
			continue
		}

		// Search in capabilities
		for _, cap := range model.Capabilities {
			if strings.Contains(strings.ToLower(string(cap)), query) {
				results = append(results, model)
				break
			}
		}

		// Search in recommended use cases
		for _, useCase := range model.RecommendedFor {
			if strings.Contains(strings.ToLower(useCase), query) {
				results = append(results, model)
				break
			}
		}
	}

	return results, nil
}

// InvalidateCache clears the models cache
func (r *ModelsRegistry) InvalidateCache(ctx context.Context) error {
	if r.client.cache == nil {
		return nil
	}

	// Delete all cached models
	pattern := "github:model*"
	keys, err := r.client.cache.Keys(ctx, pattern).Result()
	if err != nil {
		return err
	}

	if len(keys) > 0 {
		return r.client.cache.Del(ctx, keys...).Err()
	}

	return nil
}
