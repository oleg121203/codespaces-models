package providers

import (
	"context"
	"fmt"
	"time"

	"github.com/oleg121203/models-mcp-server/pkg/github"
	"github.com/oleg121203/models-mcp-server/pkg/models"
)

// AI21Provider implements the Provider interface for AI21 models
type AI21Provider struct {
	client   *github.Client
	registry *github.ModelsRegistry
	baseURL  string
}

// NewAI21Provider creates a new AI21 provider
func NewAI21Provider(token string) *AI21Provider {
	config := github.Config{
		Token:   token,
		BaseURL: "https://api.github.com",
		Timeout: 30 * time.Second,
	}
	client := github.NewClient(config)
	registry := github.NewModelsRegistry(client)

	return &AI21Provider{
		client:   client,
		registry: registry,
		baseURL:  "https://models.inference.ai.azure.com",
	}
}

// GetModels returns available AI21 models
func (p *AI21Provider) GetModels(ctx context.Context) ([]models.Model, error) {
	// TODO: Implement AI21 models discovery
	return []models.Model{
		{
			ID:          "ai21-jamba-instruct",
			Name:        "Jamba Instruct",
			Provider:    "ai21",
			Type:        "text",
			MaxTokens:   70000,
			InputPrice:  0.0005,
			OutputPrice: 0.0007,
			Capabilities: []string{
				"text-generation",
				"instruction-following",
				"long-context",
			},
			Rating:  4.1,
			Latency: 1000 * time.Millisecond,
			Metadata: map[string]string{
				"family":         "jamba",
				"version":        "instruct",
				"context_length": "70000",
			},
		},
	}, nil
}

// Invoke performs inference using AI21 models
func (p *AI21Provider) Invoke(ctx context.Context, request *models.InferenceRequest) (*models.InferenceResponse, error) {
	// TODO: Implement AI21 API integration
	return nil, fmt.Errorf("ai21 inference not implemented yet")
}
