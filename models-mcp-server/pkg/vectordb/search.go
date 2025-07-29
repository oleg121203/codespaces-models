package vectordb

import (
	"context"
	"fmt"
	"sort"
)

// SearchService provides semantic search functionality
type SearchService struct {
	client   VectorDBClient
	embedder Embedder
}

// NewSearchService creates a new search service
func NewSearchService(client VectorDBClient, embedder Embedder) *SearchService {
	return &SearchService{
		client:   client,
		embedder: embedder,
	}
}

// SearchQuery represents a search query with filters
type SearchQuery struct {
	Text       string                 `json:"text"`
	Collection string                 `json:"collection"`
	Limit      int                    `json:"limit"`
	Filters    map[string]interface{} `json:"filters"`
	MinScore   float32                `json:"min_score"`
}

// SearchResponse represents search results
type SearchResponse struct {
	Results []SearchResult `json:"results"`
	Total   int            `json:"total"`
	Query   string         `json:"query"`
}

// SemanticSearch performs semantic search using text embeddings
func (s *SearchService) SemanticSearch(ctx context.Context, query SearchQuery) (*SearchResponse, error) {
	if query.Text == "" {
		return nil, fmt.Errorf("search text cannot be empty")
	}
	
	if query.Limit <= 0 {
		query.Limit = 10
	}
	
	// Generate embedding for search query
	embedding, err := s.embedder.GenerateEmbedding(ctx, query.Text)
	if err != nil {
		return nil, fmt.Errorf("failed to generate embedding for query: %w", err)
	}
	
	// Perform vector search
	results, err := s.client.SearchSimilar(ctx, query.Collection, embedding, uint64(query.Limit))
	if err != nil {
		return nil, fmt.Errorf("failed to search vectors: %w", err)
	}
	
	// Filter results by minimum score
	filteredResults := make([]SearchResult, 0, len(results))
	for _, result := range results {
		if result.Score >= query.MinScore {
			filteredResults = append(filteredResults, result)
		}
	}
	
	return &SearchResponse{
		Results: filteredResults,
		Total:   len(filteredResults),
		Query:   query.Text,
	}, nil
}

// BatchSearch performs multiple searches in batch
func (s *SearchService) BatchSearch(ctx context.Context, queries []SearchQuery) ([]*SearchResponse, error) {
	responses := make([]*SearchResponse, len(queries))
	
	for i, query := range queries {
		response, err := s.SemanticSearch(ctx, query)
		if err != nil {
			return nil, fmt.Errorf("failed to process query %d: %w", i, err)
		}
		responses[i] = response
	}
	
	return responses, nil
}

// ModelSearchService specializes in searching for models based on capabilities
type ModelSearchService struct {
	searchService *SearchService
	collection    string
}

// NewModelSearchService creates a new model search service
func NewModelSearchService(searchService *SearchService, collection string) *ModelSearchService {
	return &ModelSearchService{
		searchService: searchService,
		collection:    collection,
	}
}

// ModelSearchCriteria defines criteria for model search
type ModelSearchCriteria struct {
	Task           string   `json:"task"`
	RequiredFeatures []string `json:"required_features"`
	PreferredCost  string   `json:"preferred_cost"`
	Performance    string   `json:"performance"`
	MaxTokens      int      `json:"max_tokens"`
	Limit          int      `json:"limit"`
}

// ModelSearchResult represents a model search result
type ModelSearchResult struct {
	ModelID      string                 `json:"model_id"`
	ModelName    string                 `json:"model_name"`
	Provider     string                 `json:"provider"`
	Relevance    float32                `json:"relevance"`
	Capabilities ModelCapabilities      `json:"capabilities"`
	Metadata     map[string]interface{} `json:"metadata"`
}

// SearchModels searches for models based on criteria
func (m *ModelSearchService) SearchModels(ctx context.Context, criteria ModelSearchCriteria) ([]ModelSearchResult, error) {
	// Construct search query from criteria
	queryText := m.buildSearchQuery(criteria)
	
	if criteria.Limit <= 0 {
		criteria.Limit = 10
	}
	
	query := SearchQuery{
		Text:       queryText,
		Collection: m.collection,
		Limit:      criteria.Limit,
		MinScore:   0.7, // Require reasonable similarity
	}
	
	response, err := m.searchService.SemanticSearch(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("failed to search models: %w", err)
	}
	
	// Convert to model search results
	results := make([]ModelSearchResult, len(response.Results))
	for i, result := range response.Results {
		results[i] = ModelSearchResult{
			ModelID:   result.ID,
			Relevance: result.Score,
			Metadata:  result.Metadata,
		}
		
		// Extract model information from metadata
		if name, ok := result.Metadata["model_name"].(string); ok {
			results[i].ModelName = name
		}
		if provider, ok := result.Metadata["provider"].(string); ok {
			results[i].Provider = provider
		}
	}
	
	// Sort by relevance (highest first)
	sort.Slice(results, func(i, j int) bool {
		return results[i].Relevance > results[j].Relevance
	})
	
	return results, nil
}

// buildSearchQuery constructs a search query from criteria
func (m *ModelSearchService) buildSearchQuery(criteria ModelSearchCriteria) string {
	var parts []string
	
	if criteria.Task != "" {
		parts = append(parts, fmt.Sprintf("Task: %s", criteria.Task))
	}
	
	if len(criteria.RequiredFeatures) > 0 {
		for _, feature := range criteria.RequiredFeatures {
			parts = append(parts, fmt.Sprintf("Feature: %s", feature))
		}
	}
	
	if criteria.PreferredCost != "" {
		parts = append(parts, fmt.Sprintf("Cost: %s", criteria.PreferredCost))
	}
	
	if criteria.Performance != "" {
		parts = append(parts, fmt.Sprintf("Performance: %s", criteria.Performance))
	}
	
	if criteria.MaxTokens > 0 {
		parts = append(parts, fmt.Sprintf("Max tokens: %d", criteria.MaxTokens))
	}
	
	return fmt.Sprintf("Find model for: %s", parts)
}

// UpdateModelEmbedding updates a model's embedding in the vector database
func (m *ModelSearchService) UpdateModelEmbedding(ctx context.Context, modelID string, capabilities ModelCapabilities) error {
	embedder := NewModelCapabilityEmbedder(m.searchService.embedder)
	
	embedding, err := embedder.EmbedModelCapabilities(ctx, capabilities)
	if err != nil {
		return fmt.Errorf("failed to generate embedding for model capabilities: %w", err)
	}
	
	vector := Vector{
		ID:     modelID,
		Vector: embedding,
		Metadata: map[string]interface{}{
			"model_name":        capabilities.Name,
			"provider":          capabilities.Provider,
			"type":              capabilities.Type,
			"max_tokens":        capabilities.MaxTokens,
			"supports_images":   capabilities.SupportsImages,
			"supports_functions": capabilities.SupportsFunctions,
			"performance":       capabilities.Performance,
			"cost_tier":         capabilities.CostTier,
		},
	}
	
	err = m.searchService.client.UpsertVectors(ctx, m.collection, []Vector{vector})
	if err != nil {
		return fmt.Errorf("failed to upsert model embedding: %w", err)
	}
	
	return nil
}
