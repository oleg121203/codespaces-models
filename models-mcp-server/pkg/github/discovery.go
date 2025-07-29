package github

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"sync"
	"time"
)

// DiscoveryService handles automatic model discovery and updates
type DiscoveryService struct {
	registry       *ModelsRegistry
	client         *Client
	pollInterval   time.Duration
	webhookEnabled bool
	listeners      []ModelUpdateListener
	mu             sync.RWMutex
	running        bool
	stopCh         chan struct{}
}

// ModelUpdateListener is called when models are updated
type ModelUpdateListener func(event ModelUpdateEvent)

// ModelUpdateEvent represents a model update event
type ModelUpdateEvent struct {
	Type      ModelUpdateType `json:"type"`
	Model     *GitHubModel    `json:"model,omitempty"`
	Models    []GitHubModel   `json:"models,omitempty"`
	Timestamp time.Time       `json:"timestamp"`
	Source    string          `json:"source"` // "poll", "webhook", "manual"
}

// ModelUpdateType represents the type of model update
type ModelUpdateType string

const (
	ModelAdded      ModelUpdateType = "added"
	ModelUpdated    ModelUpdateType = "updated"
	ModelRemoved    ModelUpdateType = "removed"
	ModelBatch      ModelUpdateType = "batch_update"
	ModelAvailable  ModelUpdateType = "available"
	ModelDeprecated ModelUpdateType = "deprecated"
)

// DiscoveryConfig configures the discovery service
type DiscoveryConfig struct {
	PollInterval   time.Duration
	WebhookEnabled bool
	AutoStart      bool
}

// NewDiscoveryService creates a new model discovery service
func NewDiscoveryService(client *Client, registry *ModelsRegistry, config DiscoveryConfig) *DiscoveryService {
	if config.PollInterval == 0 {
		config.PollInterval = 1 * time.Hour // Default to hourly polling
	}

	service := &DiscoveryService{
		registry:       registry,
		client:         client,
		pollInterval:   config.PollInterval,
		webhookEnabled: config.WebhookEnabled,
		listeners:      make([]ModelUpdateListener, 0),
		stopCh:         make(chan struct{}),
	}

	if config.AutoStart {
		go service.Start(context.Background())
	}

	return service
}

// AddListener adds a model update listener
func (d *DiscoveryService) AddListener(listener ModelUpdateListener) {
	d.mu.Lock()
	defer d.mu.Unlock()
	d.listeners = append(d.listeners, listener)
}

// RemoveListener removes a model update listener
func (d *DiscoveryService) RemoveListener(targetListener ModelUpdateListener) {
	d.mu.Lock()
	defer d.mu.Unlock()

	// Note: This is a simplified removal - in real implementation,
	// you'd need a more sophisticated way to identify listeners
	filtered := make([]ModelUpdateListener, 0)
	for _, listener := range d.listeners {
		// Skip the target listener (this is simplified)
		if fmt.Sprintf("%p", listener) != fmt.Sprintf("%p", targetListener) {
			filtered = append(filtered, listener)
		}
	}
	d.listeners = filtered
}

// notifyListeners sends update events to all registered listeners
func (d *DiscoveryService) notifyListeners(event ModelUpdateEvent) {
	d.mu.RLock()
	listeners := make([]ModelUpdateListener, len(d.listeners))
	copy(listeners, d.listeners)
	d.mu.RUnlock()

	for _, listener := range listeners {
		go func(l ModelUpdateListener) {
			defer func() {
				if r := recover(); r != nil {
					log.Printf("Model update listener panic: %v", r)
				}
			}()
			l(event)
		}(listener)
	}
}

// Start begins the discovery service
func (d *DiscoveryService) Start(ctx context.Context) error {
	d.mu.Lock()
	if d.running {
		d.mu.Unlock()
		return fmt.Errorf("discovery service is already running")
	}
	d.running = true
	d.mu.Unlock()

	log.Printf("Starting GitHub Models discovery service (poll interval: %v)", d.pollInterval)

	// Initial discovery
	if err := d.DiscoverModels(ctx, "startup"); err != nil {
		log.Printf("Initial model discovery failed: %v", err)
	}

	// Start periodic discovery
	ticker := time.NewTicker(d.pollInterval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			log.Println("Discovery service stopped due to context cancellation")
			d.mu.Lock()
			d.running = false
			d.mu.Unlock()
			return ctx.Err()
		case <-d.stopCh:
			log.Println("Discovery service stopped")
			d.mu.Lock()
			d.running = false
			d.mu.Unlock()
			return nil
		case <-ticker.C:
			if err := d.DiscoverModels(ctx, "poll"); err != nil {
				log.Printf("Periodic model discovery failed: %v", err)
			}
		}
	}
}

// Stop stops the discovery service
func (d *DiscoveryService) Stop() {
	d.mu.Lock()
	defer d.mu.Unlock()

	if d.running {
		close(d.stopCh)
		d.running = false
	}
}

// IsRunning returns whether the service is currently running
func (d *DiscoveryService) IsRunning() bool {
	d.mu.RLock()
	defer d.mu.RUnlock()
	return d.running
}

// DiscoverModels performs model discovery and comparison
func (d *DiscoveryService) DiscoverModels(ctx context.Context, source string) error {
	// Get current models from cache/registry
	currentModels, err := d.registry.GetAvailableModels(ctx)
	if err != nil {
		return fmt.Errorf("failed to get current models: %w", err)
	}

	// Force refresh from API
	if err := d.registry.InvalidateCache(ctx); err != nil {
		log.Printf("Failed to invalidate cache: %v", err)
	}

	// Get fresh models from API
	freshModels, err := d.registry.GetAvailableModels(ctx)
	if err != nil {
		return fmt.Errorf("failed to get fresh models: %w", err)
	}

	// Compare and detect changes
	changes := d.compareModels(currentModels, freshModels)

	// Notify listeners of changes
	for _, change := range changes {
		change.Source = source
		change.Timestamp = time.Now()
		d.notifyListeners(change)
	}

	if len(changes) > 0 {
		log.Printf("Model discovery found %d changes from source '%s'", len(changes), source)
	}

	return nil
}

// compareModels compares two sets of models and returns update events
func (d *DiscoveryService) compareModels(current, fresh []GitHubModel) []ModelUpdateEvent {
	var events []ModelUpdateEvent

	// Create maps for easier comparison
	currentMap := make(map[string]GitHubModel)
	freshMap := make(map[string]GitHubModel)

	for _, model := range current {
		currentMap[model.ID] = model
	}

	for _, model := range fresh {
		freshMap[model.ID] = model
	}

	// Check for new and updated models
	for id, freshModel := range freshMap {
		if currentModel, exists := currentMap[id]; exists {
			// Model exists, check if updated
			if d.isModelUpdated(currentModel, freshModel) {
				events = append(events, ModelUpdateEvent{
					Type:  ModelUpdated,
					Model: &freshModel,
				})
			}

			// Check for availability changes
			if currentModel.Available != freshModel.Available {
				eventType := ModelAvailable
				if !freshModel.Available {
					eventType = ModelDeprecated
				}
				events = append(events, ModelUpdateEvent{
					Type:  eventType,
					Model: &freshModel,
				})
			}
		} else {
			// New model
			events = append(events, ModelUpdateEvent{
				Type:  ModelAdded,
				Model: &freshModel,
			})
		}
	}

	// Check for removed models
	for id, currentModel := range currentMap {
		if _, exists := freshMap[id]; !exists {
			events = append(events, ModelUpdateEvent{
				Type:  ModelRemoved,
				Model: &currentModel,
			})
		}
	}

	return events
}

// isModelUpdated checks if a model has been updated
func (d *DiscoveryService) isModelUpdated(current, fresh GitHubModel) bool {
	// Compare key fields that might change
	if current.Name != fresh.Name ||
		current.Description != fresh.Description ||
		current.ModelVersion != fresh.ModelVersion ||
		current.ContextLength != fresh.ContextLength ||
		current.MaxOutputTokens != fresh.MaxOutputTokens ||
		current.Deprecated != fresh.Deprecated ||
		current.FineTuningSupport != fresh.FineTuningSupport {
		return true
	}

	// Compare capabilities
	if len(current.Capabilities) != len(fresh.Capabilities) {
		return true
	}
	for i, cap := range current.Capabilities {
		if i >= len(fresh.Capabilities) || cap != fresh.Capabilities[i] {
			return true
		}
	}

	// Compare pricing (if exists)
	if current.InputPricing != nil && fresh.InputPricing != nil {
		if current.InputPricing.Per1MTokens != fresh.InputPricing.Per1MTokens {
			return true
		}
	}
	if current.OutputPricing != nil && fresh.OutputPricing != nil {
		if current.OutputPricing.Per1MTokens != fresh.OutputPricing.Per1MTokens {
			return true
		}
	}

	return false
}

// HandleWebhook processes GitHub webhook events for model updates
func (d *DiscoveryService) HandleWebhook(ctx context.Context, payload []byte) error {
	if !d.webhookEnabled {
		return fmt.Errorf("webhook handling is not enabled")
	}

	// Parse webhook payload
	var webhookEvent struct {
		Action     string `json:"action"`
		Repository struct {
			Name string `json:"name"`
		} `json:"repository"`
		Model json.RawMessage `json:"model,omitempty"`
	}

	if err := json.Unmarshal(payload, &webhookEvent); err != nil {
		return fmt.Errorf("failed to parse webhook payload: %w", err)
	}

	// Process different webhook actions
	switch webhookEvent.Action {
	case "model.created", "model.updated", "model.deleted":
		// Trigger model discovery
		return d.DiscoverModels(ctx, "webhook")
	default:
		log.Printf("Unhandled webhook action: %s", webhookEvent.Action)
	}

	return nil
}

// GetDiscoveryStats returns statistics about the discovery service
func (d *DiscoveryService) GetDiscoveryStats(ctx context.Context) (DiscoveryStats, error) {
	models, err := d.registry.GetAvailableModels(ctx)
	if err != nil {
		return DiscoveryStats{}, err
	}

	stats := DiscoveryStats{
		TotalModels:      len(models),
		AvailableModels:  0,
		DeprecatedModels: 0,
		ProviderStats:    make(map[ModelProvider]int),
		CapabilityStats:  make(map[ModelCapability]int),
		LastUpdated:      time.Now(),
		IsRunning:        d.IsRunning(),
		PollInterval:     d.pollInterval,
	}

	for _, model := range models {
		if model.Available {
			stats.AvailableModels++
		}
		if model.Deprecated {
			stats.DeprecatedModels++
		}

		stats.ProviderStats[model.Provider]++

		for _, capability := range model.Capabilities {
			stats.CapabilityStats[capability]++
		}
	}

	return stats, nil
}

// DiscoveryStats provides statistics about the discovery service
type DiscoveryStats struct {
	TotalModels      int                     `json:"total_models"`
	AvailableModels  int                     `json:"available_models"`
	DeprecatedModels int                     `json:"deprecated_models"`
	ProviderStats    map[ModelProvider]int   `json:"provider_stats"`
	CapabilityStats  map[ModelCapability]int `json:"capability_stats"`
	LastUpdated      time.Time               `json:"last_updated"`
	IsRunning        bool                    `json:"is_running"`
	PollInterval     time.Duration           `json:"poll_interval"`
	WebhookEnabled   bool                    `json:"webhook_enabled"`
}

// ForceDiscovery triggers an immediate model discovery
func (d *DiscoveryService) ForceDiscovery(ctx context.Context) error {
	return d.DiscoverModels(ctx, "manual")
}
