package vectordb

import (
	"context"
)

// VectorDB interface for vector database operations
type VectorDB interface {
	// GenerateEmbedding generates an embedding for the given text
	GenerateEmbedding(ctx context.Context, text string) ([]float32, error)

	// Upsert inserts or updates a vector with metadata
	Upsert(ctx context.Context, collection string, id string, vector []float32, metadata map[string]interface{}) error

	// Search performs similarity search
	Search(ctx context.Context, collection string, vector []float32, limit int) ([]SearchResult, error)

	// Delete removes a vector by ID
	Delete(ctx context.Context, collection string, id string) error

	// Health checks database connectivity
	Health(ctx context.Context) error
}

// SearchResult represents a vector search result
type SearchResult struct {
	ID       string                 `json:"id"`
	Score    float32                `json:"score"`
	Vector   []float32              `json:"vector,omitempty"`
	Metadata map[string]interface{} `json:"metadata,omitempty"`
}
