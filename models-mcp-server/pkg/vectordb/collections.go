package vectordb

import (
	"context"
	"fmt"
	"time"
)

// CollectionManager manages vector database collections
type CollectionManager struct {
	client VectorDBClient
}

// NewCollectionManager creates a new collection manager
func NewCollectionManager(client VectorDBClient) *CollectionManager {
	return &CollectionManager{
		client: client,
	}
}

// CollectionInfo holds information about a collection
type CollectionInfo struct {
	Name        string    `json:"name"`
	VectorSize  uint64    `json:"vector_size"`
	CreatedAt   time.Time `json:"created_at"`
	VectorCount int64     `json:"vector_count"`
	Status      string    `json:"status"`
}

// CreateModelCollection creates a collection for storing model embeddings
func (c *CollectionManager) CreateModelCollection(ctx context.Context, name string) error {
	// Model embeddings typically use 1536 dimensions (OpenAI text-embedding-ada-002)
	const defaultVectorSize = 1536
	
	err := c.client.CreateCollection(ctx, name, defaultVectorSize)
	if err != nil {
		return fmt.Errorf("failed to create model collection %s: %w", name, err)
	}
	
	return nil
}

// CreateCapabilityCollection creates a collection for storing capability embeddings
func (c *CollectionManager) CreateCapabilityCollection(ctx context.Context, name string, vectorSize uint64) error {
	err := c.client.CreateCollection(ctx, name, vectorSize)
	if err != nil {
		return fmt.Errorf("failed to create capability collection %s: %w", name, err)
	}
	
	return nil
}

// ListCollections returns all collections
func (c *CollectionManager) ListCollections(ctx context.Context) ([]string, error) {
	collections, err := c.client.ListCollections(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to list collections: %w", err)
	}
	
	return collections, nil
}

// DeleteCollection deletes a collection
func (c *CollectionManager) DeleteCollection(ctx context.Context, name string) error {
	err := c.client.DeleteCollection(ctx, name)
	if err != nil {
		return fmt.Errorf("failed to delete collection %s: %w", name, err)
	}
	
	return nil
}

// CollectionExists checks if a collection exists
func (c *CollectionManager) CollectionExists(ctx context.Context, name string) (bool, error) {
	collections, err := c.ListCollections(ctx)
	if err != nil {
		return false, err
	}
	
	for _, collection := range collections {
		if collection == name {
			return true, nil
		}
	}
	
	return false, nil
}

// EnsureCollection creates a collection if it doesn't exist
func (c *CollectionManager) EnsureCollection(ctx context.Context, name string, vectorSize uint64) error {
	exists, err := c.CollectionExists(ctx, name)
	if err != nil {
		return fmt.Errorf("failed to check if collection exists: %w", err)
	}
	
	if !exists {
		err = c.client.CreateCollection(ctx, name, vectorSize)
		if err != nil {
			return fmt.Errorf("failed to create collection %s: %w", name, err)
		}
	}
	
	return nil
}

// DefaultCollections defines standard collection names
const (
	ModelsCollection      = "models"
	CapabilitiesCollection = "capabilities"
	ConfigurationsCollection = "configurations"
	PipelinesCollection   = "pipelines"
)

// InitializeDefaultCollections creates all default collections
func (c *CollectionManager) InitializeDefaultCollections(ctx context.Context) error {
	collections := map[string]uint64{
		ModelsCollection:         1536, // OpenAI embedding size
		CapabilitiesCollection:   1536,
		ConfigurationsCollection: 1536,
		PipelinesCollection:      1536,
	}
	
	for name, vectorSize := range collections {
		err := c.EnsureCollection(ctx, name, vectorSize)
		if err != nil {
			return fmt.Errorf("failed to initialize collection %s: %w", name, err)
		}
	}
	
	return nil
}
