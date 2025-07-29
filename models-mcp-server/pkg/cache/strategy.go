package cache

import (
	"fmt"
	"strings"
	"time"
)

// CacheLayer represents different cache layers
type CacheLayer int

const (
	L1Memory CacheLayer = iota // L1: In-memory cache
	L2Redis                    // L2: Redis cache
	L3Vector                   // L3: Vector database cache
)

// Strategy defines caching strategy configuration
type Strategy struct {
	// TTL settings for different layers
	L1TTL time.Duration `json:"l1_ttl" yaml:"l1_ttl"`
	L2TTL time.Duration `json:"l2_ttl" yaml:"l2_ttl"`
	L3TTL time.Duration `json:"l3_ttl" yaml:"l3_ttl"`

	// Size limits
	L1MaxSize int64 `json:"l1_max_size" yaml:"l1_max_size"`
	L2MaxSize int64 `json:"l2_max_size" yaml:"l2_max_size"`

	// Write-through vs write-back strategy
	WriteThrough bool `json:"write_through" yaml:"write_through"`
	
	// Cache warming strategy
	WarmupEnabled   bool          `json:"warmup_enabled" yaml:"warmup_enabled"`
	WarmupInterval  time.Duration `json:"warmup_interval" yaml:"warmup_interval"`
	WarmupBatchSize int           `json:"warmup_batch_size" yaml:"warmup_batch_size"`

	// Eviction policy
	EvictionPolicy string `json:"eviction_policy" yaml:"eviction_policy"` // "lru", "lfu", "ttl"
}

// DefaultStrategy returns a default caching strategy
func DefaultStrategy() *Strategy {
	return &Strategy{
		L1TTL:           5 * time.Minute,
		L2TTL:           30 * time.Minute,
		L3TTL:           24 * time.Hour,
		L1MaxSize:       100 * 1024 * 1024, // 100MB
		L2MaxSize:       1024 * 1024 * 1024, // 1GB
		WriteThrough:    true,
		WarmupEnabled:   false,
		WarmupInterval:  1 * time.Hour,
		WarmupBatchSize: 100,
		EvictionPolicy:  "lru",
	}
}

// KeyNamespace represents different types of cached data
type KeyNamespace string

const (
	// Model-related caches
	ModelListNamespace        KeyNamespace = "models:list"
	ModelCapabilitiesNamespace KeyNamespace = "models:capabilities"
	ModelMetadataNamespace    KeyNamespace = "models:metadata"
	ModelResponseNamespace    KeyNamespace = "models:response"
	
	// Rating system caches
	RatingNamespace      KeyNamespace = "ratings"
	RatingStatsNamespace KeyNamespace = "ratings:stats"
	
	// Configuration caches
	ConfigNamespace         KeyNamespace = "config"
	PipelineConfigNamespace KeyNamespace = "config:pipeline"
	
	// Vector embeddings
	EmbeddingNamespace KeyNamespace = "embeddings"
	
	// User sessions
	SessionNamespace KeyNamespace = "sessions"
	
	// API rate limiting
	RateLimitNamespace KeyNamespace = "ratelimit"
	
	// Canvas state
	CanvasStateNamespace      KeyNamespace = "canvas:state"
	CanvasOperationsNamespace KeyNamespace = "canvas:operations"
	CanvasTemplatesNamespace  KeyNamespace = "canvas:templates"
)

// CacheKey generates a cache key with namespace and identifier
func CacheKey(namespace KeyNamespace, identifier string) string {
	return fmt.Sprintf("%s:%s", namespace, identifier)
}

// CacheKeyWithParams generates a cache key with additional parameters
func CacheKeyWithParams(namespace KeyNamespace, identifier string, params map[string]string) string {
	key := CacheKey(namespace, identifier)
	
	if len(params) == 0 {
		return key
	}
	
	var parts []string
	for k, v := range params {
		parts = append(parts, fmt.Sprintf("%s=%s", k, v))
	}
	
	return fmt.Sprintf("%s:%s", key, strings.Join(parts, "&"))
}

// TTLByNamespace returns appropriate TTL for a namespace
func (s *Strategy) TTLByNamespace(namespace KeyNamespace) (time.Duration, time.Duration, time.Duration) {
	switch namespace {
	case ModelListNamespace, ModelCapabilitiesNamespace:
		// Model data changes less frequently
		return s.L1TTL * 2, s.L2TTL * 2, s.L3TTL
		
	case ModelResponseNamespace:
		// Model responses can be cached shorter
		return s.L1TTL / 2, s.L2TTL / 2, s.L3TTL / 2
		
	case RatingNamespace, RatingStatsNamespace:
		// Rating data changes frequently
		return s.L1TTL / 2, s.L2TTL, s.L3TTL
		
	case SessionNamespace:
		// Sessions are short-lived
		return s.L1TTL, s.L2TTL / 2, 0 // No L3 for sessions
		
	case RateLimitNamespace:
		// Rate limit data is very short-lived
		return time.Minute, 5 * time.Minute, 0
		
	case CanvasStateNamespace:
		// Canvas state changes frequently but needs persistence
		return s.L1TTL / 4, s.L2TTL / 2, s.L3TTL
		
	case CanvasOperationsNamespace:
		// Canvas operations are transient
		return s.L1TTL / 2, s.L2TTL / 4, 0
		
	case EmbeddingNamespace:
		// Embeddings are expensive to generate, cache longer
		return s.L1TTL * 4, s.L2TTL * 4, s.L3TTL * 2
		
	default:
		return s.L1TTL, s.L2TTL, s.L3TTL
	}
}

// ShouldUseLayer determines if a specific layer should be used for a namespace
func (s *Strategy) ShouldUseLayer(namespace KeyNamespace, layer CacheLayer) bool {
	switch layer {
	case L1Memory:
		// Always use L1 for active data
		return true
		
	case L2Redis:
		// Skip L2 for very transient data
		return namespace != RateLimitNamespace
		
	case L3Vector:
		// Only use L3 for embeddings and long-term storage
		return namespace == EmbeddingNamespace || 
		       namespace == ModelCapabilitiesNamespace ||
		       namespace == CanvasStateNamespace
	}
	
	return true
}

// InvalidationPattern returns patterns for cache invalidation
func InvalidationPattern(namespace KeyNamespace, identifier string) []string {
	switch namespace {
	case ModelListNamespace:
		// Invalidate all model lists when any model changes
		return []string{
			string(ModelListNamespace) + ":*",
		}
		
	case ModelCapabilitiesNamespace:
		// Invalidate model metadata and responses when capabilities change
		return []string{
			CacheKey(ModelCapabilitiesNamespace, identifier),
			CacheKey(ModelMetadataNamespace, identifier),
			string(ModelResponseNamespace) + ":" + identifier + ":*",
		}
		
	case RatingNamespace:
		// Invalidate rating stats when individual ratings change
		return []string{
			CacheKey(RatingNamespace, identifier),
			string(RatingStatsNamespace) + ":*",
		}
		
	case ConfigNamespace:
		// Invalidate all config-related caches
		return []string{
			string(ConfigNamespace) + ":*",
			string(PipelineConfigNamespace) + ":*",
		}
		
	case CanvasStateNamespace:
		// Invalidate canvas operations when state changes
		return []string{
			CacheKey(CanvasStateNamespace, identifier),
			string(CanvasOperationsNamespace) + ":" + identifier + ":*",
		}
		
	default:
		// Default: just invalidate the specific key
		return []string{CacheKey(namespace, identifier)}
	}
}

// WarmupKeys returns keys that should be warmed up
func WarmupKeys() []string {
	return []string{
		string(ModelListNamespace) + ":github",
		string(ModelListNamespace) + ":openai", 
		string(ModelListNamespace) + ":anthropic",
		string(ModelListNamespace) + ":mistral",
		string(RatingStatsNamespace) + ":global",
		string(ConfigNamespace) + ":default",
	}
}

// Priority returns cache priority for different namespaces
type Priority int

const (
	LowPriority    Priority = 1
	MediumPriority Priority = 2
	HighPriority   Priority = 3
)

// GetPriority returns cache priority for a namespace
func GetPriority(namespace KeyNamespace) Priority {
	switch namespace {
	case SessionNamespace, RateLimitNamespace:
		return HighPriority
	case ModelResponseNamespace, CanvasStateNamespace:
		return MediumPriority
	default:
		return LowPriority
	}
}
