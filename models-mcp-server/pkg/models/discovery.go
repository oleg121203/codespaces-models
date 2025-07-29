package models

import (
	"context"
	"fmt"
	"log"
	"sync"
	"time"

	"github.com/oleg121203/models-mcp-server/pkg/cache"
)

// DiscoveryService handles automatic model discovery from various providers
type DiscoveryService struct {
	providers map[string]Provider
	cache     cache.Cache
	mutex     sync.RWMutex
	logger    *log.Logger
}

// DiscoveryConfig represents configuration for model discovery
type DiscoveryConfig struct {
	Interval         time.Duration `json:"interval"`
	EnabledProviders []string      `json:"enabled_providers"`
	CacheTTL         time.Duration `json:"cache_ttl"`
	MaxRetries       int           `json:"max_retries"`
}

// DiscoveredModel represents a discovered model with metadata
type DiscoveredModel struct {
	Model
	DiscoveredAt time.Time `json:"discovered_at"`
	LastChecked  time.Time `json:"last_checked"`
	Available    bool      `json:"available"`
	Error        string    `json:"error,omitempty"`
}

// NewDiscoveryService creates a new model discovery service
func NewDiscoveryService(providers map[string]Provider, cache cache.Cache, logger *log.Logger) *DiscoveryService {
	return &DiscoveryService{
		providers: providers,
		cache:     cache,
		logger:    logger,
	}
}

// DiscoverModels discovers models from all configured providers
func (ds *DiscoveryService) DiscoverModels(ctx context.Context, config DiscoveryConfig) ([]DiscoveredModel, error) {
	ds.mutex.Lock()
	defer ds.mutex.Unlock()

	var allModels []DiscoveredModel
	now := time.Now()

	for providerName, provider := range ds.providers {
		// Skip if provider not enabled
		if !containsString(config.EnabledProviders, providerName) {
			continue
		}

		ds.logger.Printf("Discovering models from provider: %s", providerName)

		models, err := ds.discoverFromProvider(ctx, providerName, provider, config.MaxRetries)
		if err != nil {
			ds.logger.Printf("Error discovering models from %s: %v", providerName, err)
			continue
		}

		for _, model := range models {
			discoveredModel := DiscoveredModel{
				Model:        model,
				DiscoveredAt: now,
				LastChecked:  now,
				Available:    true,
			}
			allModels = append(allModels, discoveredModel)
		}
	}

	// Cache discovered models
	if ds.cache != nil {
		cacheKey := "discovered_models"
		if err := ds.cache.Set(cacheKey, allModels, config.CacheTTL); err != nil {
			ds.logger.Printf("Failed to cache discovered models: %v", err)
		}
	}

	return allModels, nil
}

// discoverFromProvider discovers models from a specific provider with retries
func (ds *DiscoveryService) discoverFromProvider(ctx context.Context, providerName string, provider Provider, maxRetries int) ([]Model, error) {
	var lastErr error

	for attempt := 0; attempt <= maxRetries; attempt++ {
		if attempt > 0 {
			// Exponential backoff
			backoff := time.Duration(attempt*attempt) * time.Second
			select {
			case <-ctx.Done():
				return nil, ctx.Err()
			case <-time.After(backoff):
			}
		}

		models, err := provider.GetModels(ctx)
		if err == nil {
			return models, nil
		}

		lastErr = err
		ds.logger.Printf("Attempt %d failed for provider %s: %v", attempt+1, providerName, err)
	}

	return nil, fmt.Errorf("failed to discover models from %s after %d attempts: %w", providerName, maxRetries, lastErr)
}

// GetCachedModels retrieves cached discovered models
func (ds *DiscoveryService) GetCachedModels(ctx context.Context) ([]DiscoveredModel, error) {
	if ds.cache == nil {
		return nil, fmt.Errorf("cache not available")
	}

	var models []DiscoveredModel
	cacheKey := "discovered_models"

	err := ds.cache.Get(cacheKey, &models)
	if err != nil {
		return nil, fmt.Errorf("failed to get cached models: %w", err)
	}

	return models, nil
}

// ValidateModel checks if a discovered model is still available
func (ds *DiscoveryService) ValidateModel(ctx context.Context, modelID string) (*DiscoveredModel, error) {
	models, err := ds.GetCachedModels(ctx)
	if err != nil {
		return nil, err
	}

	for i, model := range models {
		if model.ID == modelID {
			// Check if model is still available
			provider, exists := ds.providers[model.Provider]
			if !exists {
				models[i].Available = false
				models[i].Error = "provider not available"
				return &models[i], nil
			}

			// Try to get models from provider to validate
			_, err := provider.GetModels(ctx)
			if err != nil {
				models[i].Available = false
				models[i].Error = err.Error()
			} else {
				models[i].Available = true
				models[i].Error = ""
			}

			models[i].LastChecked = time.Now()

			// Update cache
			if ds.cache != nil {
				cacheKey := "discovered_models"
				_ = ds.cache.Set(cacheKey, models, time.Hour)
			}

			return &models[i], nil
		}
	}

	return nil, fmt.Errorf("model %s not found in discovery cache", modelID)
}

// ScheduleDiscovery starts periodic model discovery
func (ds *DiscoveryService) ScheduleDiscovery(ctx context.Context, config DiscoveryConfig) {
	ticker := time.NewTicker(config.Interval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			_, err := ds.DiscoverModels(ctx, config)
			if err != nil {
				ds.logger.Printf("Scheduled discovery failed: %v", err)
			}
		}
	}
}

// Helper function to check if slice contains item
func containsString(slice []string, item string) bool {
	for _, s := range slice {
		if s == item {
			return true
		}
	}
	return false
}
