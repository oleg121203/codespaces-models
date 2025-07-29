package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/oleg121203/models-mcp-server/internal/api"
	"github.com/oleg121203/models-mcp-server/pkg/cache"
	"github.com/oleg121203/models-mcp-server/pkg/vectordb"
	"github.com/spf13/viper"
)

func main() {
	// Load configuration
	config, err := loadConfig()
	if err != nil {
		log.Fatalf("Failed to load configuration: %v", err)
	}

	// Initialize cache layers
	cacheClients, err := initializeCacheClients(config)
	if err != nil {
		log.Fatalf("Failed to initialize cache clients: %v", err)
	}
	defer cacheClients.Close()

	// Initialize vector database
	vectorClient, err := initializeVectorDB(config)
	if err != nil {
		log.Fatalf("Failed to initialize vector database: %v", err)
	}
	defer vectorClient.Close()

	// Create multi-layer cache
	multiCache := cache.NewMultiLayerCache(
		cacheClients.Memory,
		cacheClients.Redis,
		&VectorCacheAdapter{client: vectorClient},
		cache.DefaultStrategy(),
	)

	// Initialize API server
	apiServer, err := api.NewServer(&api.Config{
		Port:         config.GetString("api.port"),
		CORSOrigins:  config.GetStringSlice("api.cors_origins"),
		JWTSecret:    config.GetString("api.jwt_secret"),
		RateLimits:   config.GetStringMapString("api.rate_limits"),
		Cache:        multiCache,
		VectorClient: vectorClient,
	})
	if err != nil {
		log.Fatalf("Failed to create API server: %v", err)
	}

	// Start server
	server := &http.Server{
		Addr:    ":" + config.GetString("api.port"),
		Handler: apiServer.Handler(),
	}

	// Graceful shutdown
	go func() {
		sigChan := make(chan os.Signal, 1)
		signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)
		<-sigChan

		log.Println("Shutting down API server...")
		ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
		defer cancel()

		if err := server.Shutdown(ctx); err != nil {
			log.Printf("Error during server shutdown: %v", err)
		}
	}()

	log.Printf("Starting API server on port %s", config.GetString("api.port"))
	if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatalf("Server failed to start: %v", err)
	}

	log.Println("API server stopped")
}

// Config represents the application configuration
type Config struct {
	*viper.Viper
}

// CacheClients holds all cache client instances
type CacheClients struct {
	Memory *cache.MemoryCache
	Redis  *cache.RedisClient
}

func (c *CacheClients) Close() {
	if c.Redis != nil {
		c.Redis.Close()
	}
}

// VectorCacheAdapter adapts vectordb.VectorDBClient to cache.VectorCache interface
type VectorCacheAdapter struct {
	client vectordb.VectorDBClient
}

func (v *VectorCacheAdapter) SetEmbedding(key string, embedding []float32, metadata map[string]interface{}, ttl time.Duration) error {
	vector := vectordb.Vector{
		ID:       key,
		Vector:   embedding,
		Metadata: metadata,
	}
	return v.client.UpsertVectors(context.Background(), "default", []vectordb.Vector{vector})
}

func (v *VectorCacheAdapter) GetEmbedding(key string) ([]float32, map[string]interface{}, error) {
	// Note: VectorDBClient interface doesn't have GetPoint method
	// This would need to be implemented differently or the interface extended
	return nil, nil, fmt.Errorf("GetEmbedding not implemented - VectorDBClient interface doesn't support point retrieval")
}

func (v *VectorCacheAdapter) SearchSimilar(embedding []float32, limit int, threshold float64) ([]cache.SimilarResult, error) {
	results, err := v.client.SearchSimilar(context.Background(), "default", embedding, uint64(limit))
	if err != nil {
		return nil, err
	}

	similarResults := make([]cache.SimilarResult, len(results))
	for i, result := range results {
		// Filter by threshold
		if float64(result.Score) < threshold {
			continue
		}
		similarResults[i] = cache.SimilarResult{
			Key:       result.ID,
			Score:     float64(result.Score),
			Embedding: nil, // SearchResult doesn't include vector in our interface
			Metadata:  result.Metadata,
		}
	}

	return similarResults, nil
}

func (v *VectorCacheAdapter) DeleteEmbedding(key string) error {
	// Note: VectorDBClient interface doesn't have DeletePoint method
	// This would need to be implemented differently or the interface extended
	return fmt.Errorf("DeleteEmbedding not implemented - VectorDBClient interface doesn't support point deletion")
}

func (v *VectorCacheAdapter) Health() error {
	return v.client.HealthCheck(context.Background())
}

func loadConfig() (*Config, error) {
	v := viper.New()

	// Set default values
	v.SetDefault("api.port", "8080")
	v.SetDefault("api.cors_origins", []string{"http://localhost:3000", "http://localhost:5173"})
	v.SetDefault("api.jwt_secret", "your-secret-key")
	v.SetDefault("api.rate_limits", map[string]string{
		"default": "100/m",
		"auth":    "1000/m",
	})

	// Redis configuration
	v.SetDefault("redis.addr", "localhost:6379")
	v.SetDefault("redis.password", "")
	v.SetDefault("redis.db", 0)
	v.SetDefault("redis.pool_size", 20)

	// Qdrant configuration
	v.SetDefault("qdrant.host", "localhost")
	v.SetDefault("qdrant.port", 6334)
	v.SetDefault("qdrant.collection", "models_embeddings")

	// Memory cache configuration
	v.SetDefault("cache.memory.max_size", 100*1024*1024) // 100MB
	v.SetDefault("cache.memory.default_ttl", "5m")

	// Environment variable binding
	v.AutomaticEnv()
	v.SetEnvPrefix("MODELS_API")

	// Try to read config file
	v.SetConfigName("config")
	v.SetConfigType("yaml")
	v.AddConfigPath("./configs")
	v.AddConfigPath(".")

	if err := v.ReadInConfig(); err != nil {
		if _, ok := err.(viper.ConfigFileNotFoundError); !ok {
			return nil, fmt.Errorf("error reading config file: %w", err)
		}
		log.Println("No config file found, using defaults and environment variables")
	}

	return &Config{v}, nil
}

func initializeCacheClients(config *Config) (*CacheClients, error) {
	// Initialize memory cache
	maxSize := config.GetInt64("cache.memory.max_size")
	defaultTTL := config.GetDuration("cache.memory.default_ttl")
	memoryCache := cache.NewMemoryCache(maxSize, defaultTTL)

	// Initialize Redis cache
	redisConfig := &cache.Config{
		Addr:         config.GetString("redis.addr"),
		Password:     config.GetString("redis.password"),
		DB:           config.GetInt("redis.db"),
		PoolSize:     config.GetInt("redis.pool_size"),
		MinIdleConns: 5,
		MaxRetries:   3,
		DialTimeout:  5 * time.Second,
		ReadTimeout:  3 * time.Second,
		WriteTimeout: 3 * time.Second,
	}

	redisClient, err := cache.NewRedisClient(redisConfig)
	if err != nil {
		return nil, fmt.Errorf("failed to create Redis client: %w", err)
	}

	return &CacheClients{
		Memory: memoryCache,
		Redis:  redisClient,
	}, nil
}

func initializeVectorDB(config *Config) (vectordb.VectorDBClient, error) {
	vectorConfig := &vectordb.QdrantConfig{
		Host:    config.GetString("qdrant.host"),
		Port:    config.GetInt("qdrant.port"),
		APIKey:  config.GetString("qdrant.api_key"),
		Timeout: 30 * time.Second,
	}

	client := vectordb.NewQdrantClient(vectorConfig)

	// Connect to Qdrant
	err := client.Connect(context.Background())
	if err != nil {
		return nil, fmt.Errorf("failed to connect to vector database: %w", err)
	}

	// Create default collection if it doesn't exist
	defaultCollection := config.GetString("qdrant.collection")
	if defaultCollection == "" {
		defaultCollection = "models"
	}

	err = client.CreateCollection(
		context.Background(),
		defaultCollection,
		384, // Default embedding size (adjust based on your embedding model)
	)
	if err != nil {
		log.Printf("Warning: Failed to create default collection: %v", err)
	}

	return client, nil
}
