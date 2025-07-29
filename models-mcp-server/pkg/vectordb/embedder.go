package vectordb

import (
	"context"
	"fmt"
	"strings"

	"github.com/sashabaranov/go-openai"
)

// Embedder interface for generating embeddings
type Embedder interface {
	GenerateEmbedding(ctx context.Context, text string) ([]float32, error)
	GenerateBatchEmbeddings(ctx context.Context, texts []string) ([][]float32, error)
	GetEmbeddingDimension() int
}

// OpenAIEmbedder implements Embedder using OpenAI's text-embedding models
type OpenAIEmbedder struct {
	client *openai.Client
	model  string
	dimensions int
}

// NewOpenAIEmbedder creates a new OpenAI embedder
func NewOpenAIEmbedder(apiKey, model string) *OpenAIEmbedder {
	client := openai.NewClient(apiKey)
	
	// Set default dimensions based on model
	dimensions := 1536 // Default for text-embedding-ada-002
	switch model {
	case "text-embedding-3-small":
		dimensions = 1536
	case "text-embedding-3-large":
		dimensions = 3072
	case "text-embedding-ada-002":
		dimensions = 1536
	}
	
	return &OpenAIEmbedder{
		client: client,
		model:  model,
		dimensions: dimensions,
	}
}

// GenerateEmbedding generates embedding for a single text
func (e *OpenAIEmbedder) GenerateEmbedding(ctx context.Context, text string) ([]float32, error) {
	// Clean and prepare text
	text = strings.TrimSpace(text)
	if text == "" {
		return nil, fmt.Errorf("empty text provided")
	}
	
	req := openai.EmbeddingRequest{
		Input: []string{text},
		Model: openai.EmbeddingModel(e.model),
	}
	
	resp, err := e.client.CreateEmbeddings(ctx, req)
	if err != nil {
		return nil, fmt.Errorf("failed to generate embedding: %w", err)
	}
	
	if len(resp.Data) == 0 {
		return nil, fmt.Errorf("no embeddings returned")
	}
	
	return resp.Data[0].Embedding, nil
}

// GenerateBatchEmbeddings generates embeddings for multiple texts
func (e *OpenAIEmbedder) GenerateBatchEmbeddings(ctx context.Context, texts []string) ([][]float32, error) {
	if len(texts) == 0 {
		return nil, fmt.Errorf("no texts provided")
	}
	
	// Clean texts
	cleanTexts := make([]string, 0, len(texts))
	for _, text := range texts {
		text = strings.TrimSpace(text)
		if text != "" {
			cleanTexts = append(cleanTexts, text)
		}
	}
	
	if len(cleanTexts) == 0 {
		return nil, fmt.Errorf("no valid texts after cleaning")
	}
	
	req := openai.EmbeddingRequest{
		Input: cleanTexts,
		Model: openai.EmbeddingModel(e.model),
	}
	
	resp, err := e.client.CreateEmbeddings(ctx, req)
	if err != nil {
		return nil, fmt.Errorf("failed to generate batch embeddings: %w", err)
	}
	
	if len(resp.Data) != len(cleanTexts) {
		return nil, fmt.Errorf("mismatch between input count (%d) and output count (%d)", 
			len(cleanTexts), len(resp.Data))
	}
	
	embeddings := make([][]float32, len(resp.Data))
	for i, data := range resp.Data {
		embeddings[i] = data.Embedding
	}
	
	return embeddings, nil
}

// GetEmbeddingDimension returns the dimension of embeddings
func (e *OpenAIEmbedder) GetEmbeddingDimension() int {
	return e.dimensions
}

// ModelCapabilityEmbedder specializes in embedding model capabilities
type ModelCapabilityEmbedder struct {
	embedder Embedder
}

// NewModelCapabilityEmbedder creates a new model capability embedder
func NewModelCapabilityEmbedder(embedder Embedder) *ModelCapabilityEmbedder {
	return &ModelCapabilityEmbedder{
		embedder: embedder,
	}
}

// EmbedModelCapabilities generates embeddings for model capabilities
func (m *ModelCapabilityEmbedder) EmbedModelCapabilities(ctx context.Context, capabilities ModelCapabilities) ([]float32, error) {
	// Create a descriptive text from capabilities
	text := m.capabilitiesToText(capabilities)
	return m.embedder.GenerateEmbedding(ctx, text)
}

// ModelCapabilities represents the capabilities of a model
type ModelCapabilities struct {
	Name           string   `json:"name"`
	Provider       string   `json:"provider"`
	Type           string   `json:"type"` // "text", "vision", "multimodal"
	MaxTokens      int      `json:"max_tokens"`
	SupportsImages bool     `json:"supports_images"`
	SupportsFunctions bool  `json:"supports_functions"`
	Languages      []string `json:"languages"`
	UseCases       []string `json:"use_cases"`
	Performance    string   `json:"performance"` // "fast", "balanced", "quality"
	CostTier       string   `json:"cost_tier"`   // "low", "medium", "high"
}

// capabilitiesToText converts model capabilities to descriptive text
func (m *ModelCapabilityEmbedder) capabilitiesToText(cap ModelCapabilities) string {
	var parts []string
	
	parts = append(parts, fmt.Sprintf("Model: %s by %s", cap.Name, cap.Provider))
	parts = append(parts, fmt.Sprintf("Type: %s", cap.Type))
	parts = append(parts, fmt.Sprintf("Max tokens: %d", cap.MaxTokens))
	
	if cap.SupportsImages {
		parts = append(parts, "Supports image processing and vision tasks")
	}
	
	if cap.SupportsFunctions {
		parts = append(parts, "Supports function calling and tool use")
	}
	
	if len(cap.Languages) > 0 {
		parts = append(parts, fmt.Sprintf("Languages: %s", strings.Join(cap.Languages, ", ")))
	}
	
	if len(cap.UseCases) > 0 {
		parts = append(parts, fmt.Sprintf("Use cases: %s", strings.Join(cap.UseCases, ", ")))
	}
	
	parts = append(parts, fmt.Sprintf("Performance: %s", cap.Performance))
	parts = append(parts, fmt.Sprintf("Cost tier: %s", cap.CostTier))
	
	return strings.Join(parts, ". ")
}
