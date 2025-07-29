package cache

import (
	"errors"
	"fmt"
	"log"
	"time"
)

var (
	ErrKeyNotFound = errors.New("key not found")
	ErrCacheMiss   = errors.New("cache miss")
)

// Cache interface defines the basic cache operations
type Cache interface {
	Set(key string, value interface{}, ttl time.Duration) error
	Get(key string, target interface{}) error
	Delete(key string) error
	Exists(key string) (bool, error)
	Clear() error
	Health() error
}

// MultiLayerCache implements a multi-layer caching strategy
type MultiLayerCache struct {
	l1Memory *MemoryCache
	l2Redis  *RedisClient
	l3Vector VectorCache // Interface for vector database cache
	strategy *Strategy
}

// VectorCache interface for vector database caching
type VectorCache interface {
	SetEmbedding(key string, embedding []float32, metadata map[string]interface{}, ttl time.Duration) error
	GetEmbedding(key string) ([]float32, map[string]interface{}, error)
	SearchSimilar(embedding []float32, limit int, threshold float64) ([]SimilarResult, error)
	DeleteEmbedding(key string) error
	Health() error
}

// SimilarResult represents a similarity search result
type SimilarResult struct {
	Key        string                 `json:"key"`
	Score      float64                `json:"score"`
	Embedding  []float32              `json:"embedding,omitempty"`
	Metadata   map[string]interface{} `json:"metadata,omitempty"`
}

// NewMultiLayerCache creates a new multi-layer cache
func NewMultiLayerCache(l1 *MemoryCache, l2 *RedisClient, l3 VectorCache, strategy *Strategy) *MultiLayerCache {
	if strategy == nil {
		strategy = DefaultStrategy()
	}

	cache := &MultiLayerCache{
		l1Memory: l1,
		l2Redis:  l2,
		l3Vector: l3,
		strategy: strategy,
	}

	// Start cleanup routine for L1 cache
	if l1 != nil {
		l1.StartCleanupRoutine(5 * time.Minute)
	}

	return cache
}

// Set stores a value in appropriate cache layers
func (m *MultiLayerCache) Set(namespace KeyNamespace, key string, value interface{}, params map[string]string) error {
	fullKey := CacheKeyWithParams(namespace, key, params)
	l1TTL, l2TTL, l3TTL := m.strategy.TTLByNamespace(namespace)

	var errs []error

	// L1: Memory Cache
	if m.l1Memory != nil && m.strategy.ShouldUseLayer(namespace, L1Memory) {
		if err := m.l1Memory.Set(fullKey, value, l1TTL); err != nil {
			errs = append(errs, fmt.Errorf("L1 cache error: %w", err))
		}
	}

	// L2: Redis Cache
	if m.l2Redis != nil && m.strategy.ShouldUseLayer(namespace, L2Redis) {
		if err := m.l2Redis.Set(fullKey, value, l2TTL); err != nil {
			errs = append(errs, fmt.Errorf("L2 cache error: %w", err))
		}
	}

	// L3: Vector Cache (only for embeddings)
	if m.l3Vector != nil && namespace == EmbeddingNamespace {
		if embedding, ok := value.([]float32); ok {
			metadata := map[string]interface{}{
				"key":       key,
				"namespace": string(namespace),
				"timestamp": time.Now().Unix(),
			}
			if err := m.l3Vector.SetEmbedding(fullKey, embedding, metadata, l3TTL); err != nil {
				errs = append(errs, fmt.Errorf("L3 cache error: %w", err))
			}
		}
	}

	if len(errs) > 0 {
		return fmt.Errorf("cache errors: %v", errs)
	}

	return nil
}

// Get retrieves a value from cache layers (L1 -> L2 -> L3)
func (m *MultiLayerCache) Get(namespace KeyNamespace, key string, params map[string]string, target interface{}) error {
	fullKey := CacheKeyWithParams(namespace, key, params)

	// Try L1: Memory Cache first
	if m.l1Memory != nil && m.strategy.ShouldUseLayer(namespace, L1Memory) {
		if value, found := m.l1Memory.Get(fullKey); found {
			// Copy value to target (this is a simplified approach)
			if targetPtr, ok := target.(*interface{}); ok {
				*targetPtr = value
				return nil
			}
		}
	}

	// Try L2: Redis Cache
	if m.l2Redis != nil && m.strategy.ShouldUseLayer(namespace, L2Redis) {
		if err := m.l2Redis.Get(fullKey, target); err == nil {
			// Write back to L1 if found in L2
			if m.l1Memory != nil {
				l1TTL, _, _ := m.strategy.TTLByNamespace(namespace)
				m.l1Memory.Set(fullKey, target, l1TTL)
			}
			return nil
		}
	}

	// Try L3: Vector Cache (only for embeddings)
	if m.l3Vector != nil && namespace == EmbeddingNamespace {
		if embedding, metadata, err := m.l3Vector.GetEmbedding(fullKey); err == nil {
			// Write back to L1 and L2
			if m.l1Memory != nil {
				l1TTL, _, _ := m.strategy.TTLByNamespace(namespace)
				m.l1Memory.Set(fullKey, embedding, l1TTL)
			}
			if m.l2Redis != nil {
				_, l2TTL, _ := m.strategy.TTLByNamespace(namespace)
				m.l2Redis.Set(fullKey, map[string]interface{}{
					"embedding": embedding,
					"metadata":  metadata,
				}, l2TTL)
			}
			
			if targetPtr, ok := target.(*interface{}); ok {
				*targetPtr = embedding
				return nil
			}
		}
	}

	return ErrKeyNotFound
}

// Delete removes a key from all cache layers
func (m *MultiLayerCache) Delete(namespace KeyNamespace, key string, params map[string]string) error {
	fullKey := CacheKeyWithParams(namespace, key, params)
	var errs []error

	// Delete from L1
	if m.l1Memory != nil {
		m.l1Memory.Delete(fullKey)
	}

	// Delete from L2
	if m.l2Redis != nil {
		if err := m.l2Redis.Delete(fullKey); err != nil {
			errs = append(errs, fmt.Errorf("L2 delete error: %w", err))
		}
	}

	// Delete from L3
	if m.l3Vector != nil && namespace == EmbeddingNamespace {
		if err := m.l3Vector.DeleteEmbedding(fullKey); err != nil {
			errs = append(errs, fmt.Errorf("L3 delete error: %w", err))
		}
	}

	if len(errs) > 0 {
		return fmt.Errorf("delete errors: %v", errs)
	}

	return nil
}

// Invalidate removes keys matching patterns from all layers
func (m *MultiLayerCache) Invalidate(namespace KeyNamespace, identifier string) error {
	patterns := InvalidationPattern(namespace, identifier)
	var errs []error

	for _, pattern := range patterns {
		// Invalidate L1 (memory cache doesn't support patterns, so clear matching keys)
		if m.l1Memory != nil {
			keys := m.l1Memory.Keys()
			for _, key := range keys {
				if matchesPattern(key, pattern) {
					m.l1Memory.Delete(key)
				}
			}
		}

		// Invalidate L2 (Redis supports pattern deletion)
		if m.l2Redis != nil {
			if err := m.l2Redis.DeletePattern(pattern); err != nil {
				errs = append(errs, fmt.Errorf("L2 invalidate error: %w", err))
			}
		}
	}

	if len(errs) > 0 {
		return fmt.Errorf("invalidate errors: %v", errs)
	}

	return nil
}

// Exists checks if a key exists in any cache layer
func (m *MultiLayerCache) Exists(namespace KeyNamespace, key string, params map[string]string) (bool, error) {
	fullKey := CacheKeyWithParams(namespace, key, params)

	// Check L1
	if m.l1Memory != nil && m.l1Memory.Exists(fullKey) {
		return true, nil
	}

	// Check L2
	if m.l2Redis != nil {
		exists, err := m.l2Redis.Exists(fullKey)
		if err != nil {
			return false, err
		}
		if exists {
			return true, nil
		}
	}

	return false, nil
}

// SearchSimilar performs similarity search (only works with vector cache)
func (m *MultiLayerCache) SearchSimilar(embedding []float32, limit int, threshold float64) ([]SimilarResult, error) {
	if m.l3Vector == nil {
		return nil, errors.New("vector cache not available")
	}

	return m.l3Vector.SearchSimilar(embedding, limit, threshold)
}

// Health checks the health of all cache layers
func (m *MultiLayerCache) Health() map[string]error {
	health := make(map[string]error)

	// Check L1
	if m.l1Memory != nil {
		health["L1_Memory"] = nil // Memory cache is always healthy if not nil
	}

	// Check L2
	if m.l2Redis != nil {
		health["L2_Redis"] = m.l2Redis.Health()
	}

	// Check L3
	if m.l3Vector != nil {
		health["L3_Vector"] = m.l3Vector.Health()
	}

	return health
}

// Stats returns cache statistics
func (m *MultiLayerCache) Stats() map[string]interface{} {
	stats := make(map[string]interface{})

	// L1 Stats
	if m.l1Memory != nil {
		stats["L1_Memory"] = map[string]interface{}{
			"size":  m.l1Memory.Size(),
			"count": m.l1Memory.Count(),
		}
	}

	// L2 Stats
	if m.l2Redis != nil {
		if redisStats, err := m.l2Redis.Stats(); err == nil {
			stats["L2_Redis"] = redisStats
		}
	}

	return stats
}

// Warmup preloads frequently used cache entries
func (m *MultiLayerCache) Warmup() error {
	if !m.strategy.WarmupEnabled {
		return nil
	}

	keys := WarmupKeys()
	log.Printf("Starting cache warmup for %d keys", len(keys))

	// This would typically involve calling the underlying data sources
	// to populate the cache with frequently accessed data
	// Implementation depends on the specific data sources available

	return nil
}

// matchesPattern checks if a key matches a pattern (simplified implementation)
func matchesPattern(key, pattern string) bool {
	// This is a simplified pattern matching
	// In production, you might want to use a more sophisticated pattern matching library
	if pattern == "*" {
		return true
	}
	
	// Handle patterns like "namespace:*"
	if len(pattern) > 1 && pattern[len(pattern)-1] == '*' {
		prefix := pattern[:len(pattern)-1]
		return len(key) >= len(prefix) && key[:len(prefix)] == prefix
	}
	
	return key == pattern
}
