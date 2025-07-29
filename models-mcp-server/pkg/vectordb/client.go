package vectordb

import (
	"context"
	"fmt"
	"time"

	"github.com/qdrant/go-client/qdrant"
	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"
)

// VectorDBClient defines the interface for vector database operations
type VectorDBClient interface {
	Connect(ctx context.Context) error
	Close() error
	CreateCollection(ctx context.Context, name string, vectorSize uint64) error
	DeleteCollection(ctx context.Context, name string) error
	ListCollections(ctx context.Context) ([]string, error)
	UpsertVectors(ctx context.Context, collection string, vectors []Vector) error
	SearchSimilar(ctx context.Context, collection string, vector []float32, limit uint64) ([]SearchResult, error)
	HealthCheck(ctx context.Context) error
}

// Vector represents a vector with metadata
type Vector struct {
	ID       string                 `json:"id"`
	Vector   []float32              `json:"vector"`
	Metadata map[string]interface{} `json:"metadata"`
}

// SearchResult represents a search result from vector database
type SearchResult struct {
	ID       string                 `json:"id"`
	Score    float32                `json:"score"`
	Metadata map[string]interface{} `json:"metadata"`
}

// QdrantClient implements VectorDBClient for Qdrant
type QdrantClient struct {
	client qdrant.PointsClient
	conn   *grpc.ClientConn
	config *QdrantConfig
}

// QdrantConfig holds Qdrant connection configuration
type QdrantConfig struct {
	Host    string
	Port    int
	APIKey  string
	Timeout time.Duration
}

// NewQdrantClient creates a new Qdrant client
func NewQdrantClient(config *QdrantConfig) *QdrantClient {
	if config.Timeout == 0 {
		config.Timeout = 30 * time.Second
	}
	
	return &QdrantClient{
		config: config,
	}
}

// Connect establishes connection to Qdrant
func (q *QdrantClient) Connect(ctx context.Context) error {
	address := fmt.Sprintf("%s:%d", q.config.Host, q.config.Port)
	
	opts := []grpc.DialOption{
		grpc.WithTransportCredentials(insecure.NewCredentials()),
	}
	
	conn, err := grpc.DialContext(ctx, address, opts...)
	if err != nil {
		return fmt.Errorf("failed to connect to Qdrant at %s: %w", address, err)
	}
	
	q.conn = conn
	q.client = qdrant.NewPointsClient(conn)
	
	// Test connection
	if err := q.HealthCheck(ctx); err != nil {
		q.Close()
		return fmt.Errorf("health check failed: %w", err)
	}
	
	return nil
}

// Close closes the connection to Qdrant
func (q *QdrantClient) Close() error {
	if q.conn != nil {
		return q.conn.Close()
	}
	return nil
}

// CreateCollection creates a new collection in Qdrant
func (q *QdrantClient) CreateCollection(ctx context.Context, name string, vectorSize uint64) error {
	collectionsClient := qdrant.NewCollectionsClient(q.conn)
	
	req := &qdrant.CreateCollection{
		CollectionName: name,
		VectorsConfig: &qdrant.VectorsConfig{
			Config: &qdrant.VectorsConfig_Params{
				Params: &qdrant.VectorParams{
					Size:     vectorSize,
					Distance: qdrant.Distance_Cosine,
				},
			},
		},
	}
	
	_, err := collectionsClient.Create(ctx, req)
	if err != nil {
		return fmt.Errorf("failed to create collection %s: %w", name, err)
	}
	
	return nil
}

// DeleteCollection deletes a collection from Qdrant
func (q *QdrantClient) DeleteCollection(ctx context.Context, name string) error {
	collectionsClient := qdrant.NewCollectionsClient(q.conn)
	
	req := &qdrant.DeleteCollection{
		CollectionName: name,
	}
	
	_, err := collectionsClient.Delete(ctx, req)
	if err != nil {
		return fmt.Errorf("failed to delete collection %s: %w", name, err)
	}
	
	return nil
}

// ListCollections lists all collections in Qdrant
func (q *QdrantClient) ListCollections(ctx context.Context) ([]string, error) {
	collectionsClient := qdrant.NewCollectionsClient(q.conn)
	
	resp, err := collectionsClient.List(ctx, &qdrant.ListCollectionsRequest{})
	if err != nil {
		return nil, fmt.Errorf("failed to list collections: %w", err)
	}
	
	var collections []string
	for _, collection := range resp.Collections {
		collections = append(collections, collection.Name)
	}
	
	return collections, nil
}

// UpsertVectors upserts vectors into a collection
func (q *QdrantClient) UpsertVectors(ctx context.Context, collection string, vectors []Vector) error {
	points := make([]*qdrant.PointStruct, len(vectors))
	
	for i, v := range vectors {
		payload := make(map[string]*qdrant.Value)
		for key, value := range v.Metadata {
			payload[key] = &qdrant.Value{
				Kind: &qdrant.Value_StringValue{
					StringValue: fmt.Sprintf("%v", value),
				},
			}
		}
		
		points[i] = &qdrant.PointStruct{
			Id: &qdrant.PointId{
				PointIdOptions: &qdrant.PointId_Uuid{
					Uuid: v.ID,
				},
			},
			Vectors: &qdrant.Vectors{
				VectorsOptions: &qdrant.Vectors_Vector{
					Vector: &qdrant.Vector{
						Data: v.Vector,
					},
				},
			},
			Payload: payload,
		}
	}
	
	req := &qdrant.UpsertPoints{
		CollectionName: collection,
		Points:         points,
	}
	
	_, err := q.client.Upsert(ctx, req)
	if err != nil {
		return fmt.Errorf("failed to upsert vectors: %w", err)
	}
	
	return nil
}

// SearchSimilar performs similarity search in a collection
func (q *QdrantClient) SearchSimilar(ctx context.Context, collection string, vector []float32, limit uint64) ([]SearchResult, error) {
	req := &qdrant.SearchPoints{
		CollectionName: collection,
		Vector:         vector,
		Limit:          limit,
		WithPayload: &qdrant.WithPayloadSelector{
			SelectorOptions: &qdrant.WithPayloadSelector_Enable{
				Enable: true,
			},
		},
	}
	
	resp, err := q.client.Search(ctx, req)
	if err != nil {
		return nil, fmt.Errorf("failed to search vectors: %w", err)
	}
	
	results := make([]SearchResult, len(resp.Result))
	for i, point := range resp.Result {
		metadata := make(map[string]interface{})
		for key, value := range point.Payload {
			if stringVal := value.GetStringValue(); stringVal != "" {
				metadata[key] = stringVal
			}
		}
		
		results[i] = SearchResult{
			ID:       point.Id.GetUuid(),
			Score:    point.Score,
			Metadata: metadata,
		}
	}
	
	return results, nil
}

// HealthCheck performs a health check on Qdrant
func (q *QdrantClient) HealthCheck(ctx context.Context) error {
	collectionsClient := qdrant.NewCollectionsClient(q.conn)
	
	_, err := collectionsClient.List(ctx, &qdrant.ListCollectionsRequest{})
	if err != nil {
		return fmt.Errorf("health check failed: %w", err)
	}
	
	return nil
}
