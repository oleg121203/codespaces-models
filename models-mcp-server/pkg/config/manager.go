package config

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
)

// ConfigManager handles CRUD operations for multimodal system configurations
type ConfigManager struct {
	storage     ConfigStorage
	validator   *ConfigValidator
	templateMgr *TemplateManager
	cache       map[string]*MultimodalSystemConfig
	mutex       sync.RWMutex
	observers   []ConfigObserver
}

// ConfigStorage interface for configuration persistence
type ConfigStorage interface {
	Save(ctx context.Context, config *MultimodalSystemConfig) error
	Load(ctx context.Context, id string) (*MultimodalSystemConfig, error)
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, filter *ConfigFilter) ([]*ConfigInfo, error)
	Exists(ctx context.Context, id string) (bool, error)
}

// ConfigFilter for filtering configurations
type ConfigFilter struct {
	CreatedBy   string    `json:"created_by,omitempty"`
	Tags        []string  `json:"tags,omitempty"`
	Template    string    `json:"template,omitempty"`
	CreatedFrom time.Time `json:"created_from,omitempty"`
	CreatedTo   time.Time `json:"created_to,omitempty"`
	NamePattern string    `json:"name_pattern,omitempty"`
	Limit       int       `json:"limit,omitempty"`
	Offset      int       `json:"offset,omitempty"`
	SortBy      string    `json:"sort_by,omitempty"`
	SortOrder   string    `json:"sort_order,omitempty"`
}

// ConfigInfo represents configuration metadata
type ConfigInfo struct {
	ID          string                 `json:"id"`
	Name        string                 `json:"name"`
	Description string                 `json:"description"`
	Version     ConfigVersion          `json:"version"`
	CreatedAt   time.Time              `json:"created_at"`
	UpdatedAt   time.Time              `json:"updated_at"`
	CreatedBy   string                 `json:"created_by"`
	Tags        []string               `json:"tags"`
	Template    string                 `json:"template,omitempty"`
	Size        int64                  `json:"size"`
	Checksum    string                 `json:"checksum"`
	Metadata    map[string]interface{} `json:"metadata,omitempty"`
}

// ConfigObserver for configuration changes
type ConfigObserver interface {
	OnConfigCreated(config *MultimodalSystemConfig)
	OnConfigUpdated(oldConfig, newConfig *MultimodalSystemConfig)
	OnConfigDeleted(configID string)
}

// ConfigOperation represents a configuration operation
type ConfigOperation struct {
	Type      string                 `json:"type"`
	ConfigID  string                 `json:"config_id"`
	UserID    string                 `json:"user_id"`
	Timestamp time.Time              `json:"timestamp"`
	Details   map[string]interface{} `json:"details,omitempty"`
}

// NewConfigManager creates a new configuration manager
func NewConfigManager(storage ConfigStorage, validator *ConfigValidator, templateMgr *TemplateManager) *ConfigManager {
	return &ConfigManager{
		storage:     storage,
		validator:   validator,
		templateMgr: templateMgr,
		cache:       make(map[string]*MultimodalSystemConfig),
		observers:   make([]ConfigObserver, 0),
	}
}

// Create creates a new configuration
func (cm *ConfigManager) Create(ctx context.Context, config *MultimodalSystemConfig) (*MultimodalSystemConfig, error) {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	// Generate ID if not provided
	if config.ID == "" {
		config.ID = uuid.New().String()
	}

	// Set timestamps
	now := time.Now()
	config.CreatedAt = now
	config.UpdatedAt = now

	// Validate configuration
	if err := cm.validator.Validate(config); err != nil {
		return nil, fmt.Errorf("configuration validation failed: %w", err)
	}

	// Apply template if specified
	if config.Template != "" {
		if err := cm.applyTemplate(config, config.Template); err != nil {
			return nil, fmt.Errorf("failed to apply template: %w", err)
		}
	}

	// Save to storage
	if err := cm.storage.Save(ctx, config); err != nil {
		return nil, fmt.Errorf("failed to save configuration: %w", err)
	}

	// Update cache
	cm.cache[config.ID] = config

	// Notify observers
	for _, observer := range cm.observers {
		observer.OnConfigCreated(config)
	}

	return config, nil
}

// Get retrieves a configuration by ID
func (cm *ConfigManager) Get(ctx context.Context, id string) (*MultimodalSystemConfig, error) {
	cm.mutex.RLock()

	// Check cache first
	if config, exists := cm.cache[id]; exists {
		cm.mutex.RUnlock()
		return config, nil
	}
	cm.mutex.RUnlock()

	// Load from storage
	config, err := cm.storage.Load(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("failed to load configuration: %w", err)
	}

	// Update cache
	cm.mutex.Lock()
	cm.cache[id] = config
	cm.mutex.Unlock()

	return config, nil
}

// Update updates an existing configuration
func (cm *ConfigManager) Update(ctx context.Context, id string, updates *MultimodalSystemConfig) (*MultimodalSystemConfig, error) {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	// Load existing configuration
	oldConfig, err := cm.storage.Load(ctx, id)
	if err != nil {
		return nil, fmt.Errorf("failed to load existing configuration: %w", err)
	}

	// Merge updates
	newConfig := cm.mergeConfigurations(oldConfig, updates)
	newConfig.ID = id
	newConfig.UpdatedAt = time.Now()

	// Validate updated configuration
	if err := cm.validator.Validate(newConfig); err != nil {
		return nil, fmt.Errorf("updated configuration validation failed: %w", err)
	}

	// Save to storage
	if err := cm.storage.Save(ctx, newConfig); err != nil {
		return nil, fmt.Errorf("failed to save updated configuration: %w", err)
	}

	// Update cache
	cm.cache[id] = newConfig

	// Notify observers
	for _, observer := range cm.observers {
		observer.OnConfigUpdated(oldConfig, newConfig)
	}

	return newConfig, nil
}

// Delete deletes a configuration
func (cm *ConfigManager) Delete(ctx context.Context, id string) error {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	// Check if configuration exists
	exists, err := cm.storage.Exists(ctx, id)
	if err != nil {
		return fmt.Errorf("failed to check configuration existence: %w", err)
	}
	if !exists {
		return fmt.Errorf("configuration not found: %s", id)
	}

	// Delete from storage
	if err := cm.storage.Delete(ctx, id); err != nil {
		return fmt.Errorf("failed to delete configuration: %w", err)
	}

	// Remove from cache
	delete(cm.cache, id)

	// Notify observers
	for _, observer := range cm.observers {
		observer.OnConfigDeleted(id)
	}

	return nil
}

// List lists configurations with optional filtering
func (cm *ConfigManager) List(ctx context.Context, filter *ConfigFilter) ([]*ConfigInfo, error) {
	if filter == nil {
		filter = &ConfigFilter{}
	}

	// Apply default values
	if filter.Limit <= 0 {
		filter.Limit = 100
	}
	if filter.SortBy == "" {
		filter.SortBy = "created_at"
	}
	if filter.SortOrder == "" {
		filter.SortOrder = "desc"
	}

	configs, err := cm.storage.List(ctx, filter)
	if err != nil {
		return nil, fmt.Errorf("failed to list configurations: %w", err)
	}

	// Apply additional filtering and sorting
	return cm.applyClientSideFiltering(configs, filter), nil
}

// Import imports configuration from JSON
func (cm *ConfigManager) Import(ctx context.Context, data []byte, overwrite bool) (*MultimodalSystemConfig, error) {
	var config MultimodalSystemConfig
	if err := json.Unmarshal(data, &config); err != nil {
		return nil, fmt.Errorf("failed to parse configuration JSON: %w", err)
	}

	// Check if configuration already exists
	if config.ID != "" {
		exists, err := cm.storage.Exists(ctx, config.ID)
		if err != nil {
			return nil, fmt.Errorf("failed to check configuration existence: %w", err)
		}
		if exists && !overwrite {
			return nil, fmt.Errorf("configuration already exists and overwrite is disabled: %s", config.ID)
		}
	}

	// Create or update configuration
	if config.ID == "" || !overwrite {
		return cm.Create(ctx, &config)
	} else {
		return cm.Update(ctx, config.ID, &config)
	}
}

// Export exports configuration to JSON
func (cm *ConfigManager) Export(ctx context.Context, id string) ([]byte, error) {
	config, err := cm.Get(ctx, id)
	if err != nil {
		return nil, err
	}

	return config.ToJSON()
}

// Clone creates a copy of an existing configuration
func (cm *ConfigManager) Clone(ctx context.Context, id, newName, createdBy string) (*MultimodalSystemConfig, error) {
	// Get original configuration
	original, err := cm.Get(ctx, id)
	if err != nil {
		return nil, err
	}

	// Create copy
	clone := *original
	clone.ID = ""
	clone.Name = newName
	clone.CreatedBy = createdBy
	clone.CreatedAt = time.Time{}
	clone.UpdatedAt = time.Time{}

	return cm.Create(ctx, &clone)
}

// GetTemplate converts configuration to template
func (cm *ConfigManager) GetTemplate(ctx context.Context, id string) (*ConfigTemplate, error) {
	config, err := cm.Get(ctx, id)
	if err != nil {
		return nil, err
	}

	return cm.templateMgr.CreateFromConfig(config)
}

// SaveAsTemplate saves configuration as a template
func (cm *ConfigManager) SaveAsTemplate(ctx context.Context, id, templateName, templateDescription string) (*ConfigTemplate, error) {
	config, err := cm.Get(ctx, id)
	if err != nil {
		return nil, err
	}

	template, err := cm.templateMgr.CreateFromConfig(config)
	if err != nil {
		return nil, err
	}

	template.Name = templateName
	template.Description = templateDescription

	return cm.templateMgr.Save(template)
}

// Validate validates a configuration without saving
func (cm *ConfigManager) Validate(ctx context.Context, config *MultimodalSystemConfig) error {
	return cm.validator.Validate(config)
}

// EstimateCost estimates the cost of running a configuration
func (cm *ConfigManager) EstimateCost(ctx context.Context, id string, usage map[string]interface{}) (*CostEstimate, error) {
	config, err := cm.Get(ctx, id)
	if err != nil {
		return nil, err
	}

	// Implementation will use cost calculation service
	estimate := &CostEstimate{
		ConfigID:    id,
		EstimatedAt: time.Now(),
		TotalCost:   0.0,
		Currency:    "USD",
		Breakdown:   make(map[string]float64),
		Usage:       usage,
	}

	// Calculate cost based on configuration
	if err := cm.calculateCost(config, usage, estimate); err != nil {
		return nil, fmt.Errorf("failed to calculate cost: %w", err)
	}

	return estimate, nil
}

// PredictPerformance predicts performance metrics for a configuration
func (cm *ConfigManager) PredictPerformance(ctx context.Context, id string) (*PerformancePrediction, error) {
	config, err := cm.Get(ctx, id)
	if err != nil {
		return nil, err
	}

	// Implementation will use performance prediction service
	prediction := &PerformancePrediction{
		ConfigID:    id,
		PredictedAt: time.Now(),
		Metrics: map[string]float64{
			"latency_p50":      50.0,   // ms
			"latency_p95":      200.0,  // ms
			"latency_p99":      500.0,  // ms
			"throughput":       1000.0, // requests/minute
			"accuracy":         0.95,   // quality score
			"cost_per_request": 0.001,  // USD
		},
		Confidence: 0.85,
	}

	return prediction, nil
}

// GetHistory returns configuration operation history
func (cm *ConfigManager) GetHistory(ctx context.Context, id string) ([]*ConfigOperation, error) {
	// Implementation will use audit storage
	return []*ConfigOperation{}, nil
}

// AddObserver adds a configuration observer
func (cm *ConfigManager) AddObserver(observer ConfigObserver) {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()
	cm.observers = append(cm.observers, observer)
}

// RemoveObserver removes a configuration observer
func (cm *ConfigManager) RemoveObserver(observer ConfigObserver) {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()
	for i, obs := range cm.observers {
		if obs == observer {
			cm.observers = append(cm.observers[:i], cm.observers[i+1:]...)
			break
		}
	}
}

// Helper methods

func (cm *ConfigManager) applyTemplate(config *MultimodalSystemConfig, templateID string) error {
	template, err := cm.templateMgr.Get(templateID)
	if err != nil {
		return err
	}

	return cm.templateMgr.ApplyToConfig(template, config)
}

func (cm *ConfigManager) mergeConfigurations(base, updates *MultimodalSystemConfig) *MultimodalSystemConfig {
	// Create a deep copy of base configuration
	merged := *base

	// Merge basic fields
	if updates.Name != "" {
		merged.Name = updates.Name
	}
	if updates.Description != "" {
		merged.Description = updates.Description
	}
	if len(updates.Tags) > 0 {
		merged.Tags = updates.Tags
	}

	// Merge complex fields (simplified - real implementation would be more sophisticated)
	if updates.Models.Primary.Provider != "" {
		merged.Models = updates.Models
	}
	if len(updates.Pipeline.Steps) > 0 {
		merged.Pipeline = updates.Pipeline
	}
	if len(updates.Multimodal.Modes) > 0 {
		merged.Multimodal = updates.Multimodal
	}

	return &merged
}

func (cm *ConfigManager) applyClientSideFiltering(configs []*ConfigInfo, filter *ConfigFilter) []*ConfigInfo {
	var filtered []*ConfigInfo

	for _, config := range configs {
		// Apply name pattern filter
		if filter.NamePattern != "" {
			if !strings.Contains(strings.ToLower(config.Name), strings.ToLower(filter.NamePattern)) {
				continue
			}
		}

		// Apply tag filter
		if len(filter.Tags) > 0 {
			hasTag := false
			for _, filterTag := range filter.Tags {
				for _, configTag := range config.Tags {
					if configTag == filterTag {
						hasTag = true
						break
					}
				}
				if hasTag {
					break
				}
			}
			if !hasTag {
				continue
			}
		}

		filtered = append(filtered, config)
	}

	// Apply sorting
	sort.Slice(filtered, func(i, j int) bool {
		switch filter.SortBy {
		case "name":
			if filter.SortOrder == "asc" {
				return filtered[i].Name < filtered[j].Name
			}
			return filtered[i].Name > filtered[j].Name
		case "created_at":
			if filter.SortOrder == "asc" {
				return filtered[i].CreatedAt.Before(filtered[j].CreatedAt)
			}
			return filtered[i].CreatedAt.After(filtered[j].CreatedAt)
		case "updated_at":
			if filter.SortOrder == "asc" {
				return filtered[i].UpdatedAt.Before(filtered[j].UpdatedAt)
			}
			return filtered[i].UpdatedAt.After(filtered[j].UpdatedAt)
		default:
			return false
		}
	})

	// Apply pagination
	start := filter.Offset
	if start > len(filtered) {
		return []*ConfigInfo{}
	}

	end := start + filter.Limit
	if end > len(filtered) {
		end = len(filtered)
	}

	return filtered[start:end]
}

func (cm *ConfigManager) calculateCost(config *MultimodalSystemConfig, usage map[string]interface{}, estimate *CostEstimate) error {
	// Simplified cost calculation - real implementation would be more sophisticated

	// Model costs
	modelCost := 0.0
	if config.Models.Primary.Provider == "github" {
		// GitHub Models pricing
		if requests, ok := usage["requests"].(float64); ok {
			modelCost = requests * 0.001 // $0.001 per request
		}
	}

	// Pipeline costs
	pipelineCost := 0.0
	if len(config.Pipeline.Steps) > 0 {
		if requests, ok := usage["requests"].(float64); ok {
			pipelineCost = requests * float64(len(config.Pipeline.Steps)) * 0.0001 // $0.0001 per step per request
		}
	}

	// Storage costs
	storageCost := 0.0
	if config.Performance.Caching.Enabled {
		storageCost = 10.0 // $10/month for caching
	}

	estimate.TotalCost = modelCost + pipelineCost + storageCost
	estimate.Breakdown = map[string]float64{
		"models":   modelCost,
		"pipeline": pipelineCost,
		"storage":  storageCost,
	}

	return nil
}

// CostEstimate represents cost estimation results
type CostEstimate struct {
	ConfigID    string                 `json:"config_id"`
	EstimatedAt time.Time              `json:"estimated_at"`
	TotalCost   float64                `json:"total_cost"`
	Currency    string                 `json:"currency"`
	Period      string                 `json:"period,omitempty"`
	Breakdown   map[string]float64     `json:"breakdown"`
	Usage       map[string]interface{} `json:"usage"`
	Assumptions []string               `json:"assumptions,omitempty"`
}

// PerformancePrediction represents performance prediction results
type PerformancePrediction struct {
	ConfigID    string             `json:"config_id"`
	PredictedAt time.Time          `json:"predicted_at"`
	Metrics     map[string]float64 `json:"metrics"`
	Confidence  float64            `json:"confidence"`
	Factors     []string           `json:"factors,omitempty"`
}

// FileConfigStorage implements ConfigStorage using file system
type FileConfigStorage struct {
	basePath string
	mutex    sync.RWMutex
}

// NewFileConfigStorage creates a new file-based configuration storage
func NewFileConfigStorage(basePath string) (*FileConfigStorage, error) {
	if err := os.MkdirAll(basePath, 0755); err != nil {
		return nil, fmt.Errorf("failed to create storage directory: %w", err)
	}

	return &FileConfigStorage{
		basePath: basePath,
	}, nil
}

func (fs *FileConfigStorage) Save(ctx context.Context, config *MultimodalSystemConfig) error {
	fs.mutex.Lock()
	defer fs.mutex.Unlock()

	filePath := filepath.Join(fs.basePath, config.ID+".json")

	data, err := config.ToJSON()
	if err != nil {
		return fmt.Errorf("failed to marshal configuration: %w", err)
	}

	if err := os.WriteFile(filePath, data, 0644); err != nil {
		return fmt.Errorf("failed to write configuration file: %w", err)
	}

	return nil
}

func (fs *FileConfigStorage) Load(ctx context.Context, id string) (*MultimodalSystemConfig, error) {
	fs.mutex.RLock()
	defer fs.mutex.RUnlock()

	filePath := filepath.Join(fs.basePath, id+".json")

	data, err := os.ReadFile(filePath)
	if err != nil {
		if os.IsNotExist(err) {
			return nil, fmt.Errorf("configuration not found: %s", id)
		}
		return nil, fmt.Errorf("failed to read configuration file: %w", err)
	}

	var config MultimodalSystemConfig
	if err := config.FromJSON(data); err != nil {
		return nil, fmt.Errorf("failed to unmarshal configuration: %w", err)
	}

	return &config, nil
}

func (fs *FileConfigStorage) Delete(ctx context.Context, id string) error {
	fs.mutex.Lock()
	defer fs.mutex.Unlock()

	filePath := filepath.Join(fs.basePath, id+".json")

	if err := os.Remove(filePath); err != nil {
		if os.IsNotExist(err) {
			return fmt.Errorf("configuration not found: %s", id)
		}
		return fmt.Errorf("failed to delete configuration file: %w", err)
	}

	return nil
}

func (fs *FileConfigStorage) List(ctx context.Context, filter *ConfigFilter) ([]*ConfigInfo, error) {
	fs.mutex.RLock()
	defer fs.mutex.RUnlock()

	files, err := os.ReadDir(fs.basePath)
	if err != nil {
		return nil, fmt.Errorf("failed to read storage directory: %w", err)
	}

	var configs []*ConfigInfo

	for _, file := range files {
		if !strings.HasSuffix(file.Name(), ".json") {
			continue
		}

		id := strings.TrimSuffix(file.Name(), ".json")

		// Load configuration for metadata
		config, err := fs.Load(ctx, id)
		if err != nil {
			continue // Skip invalid configurations
		}

		info := &ConfigInfo{
			ID:          config.ID,
			Name:        config.Name,
			Description: config.Description,
			Version:     config.Version,
			CreatedAt:   config.CreatedAt,
			UpdatedAt:   config.UpdatedAt,
			CreatedBy:   config.CreatedBy,
			Tags:        config.Tags,
			Template:    config.Template,
		}

		// Get file info
		if fileInfo, err := file.Info(); err == nil {
			info.Size = fileInfo.Size()
		}

		configs = append(configs, info)
	}

	return configs, nil
}

func (fs *FileConfigStorage) Exists(ctx context.Context, id string) (bool, error) {
	fs.mutex.RLock()
	defer fs.mutex.RUnlock()

	filePath := filepath.Join(fs.basePath, id+".json")

	_, err := os.Stat(filePath)
	if err != nil {
		if os.IsNotExist(err) {
			return false, nil
		}
		return false, err
	}

	return true, nil
}

// ImportFromFile imports configuration from a file
func (cm *ConfigManager) ImportFromFile(ctx context.Context, filePath string, overwrite bool) (*MultimodalSystemConfig, error) {
	data, err := os.ReadFile(filePath)
	if err != nil {
		return nil, fmt.Errorf("failed to read file: %w", err)
	}

	return cm.Import(ctx, data, overwrite)
}

// ExportToFile exports configuration to a file
func (cm *ConfigManager) ExportToFile(ctx context.Context, id, filePath string) error {
	data, err := cm.Export(ctx, id)
	if err != nil {
		return err
	}

	// Create directory if it doesn't exist
	dir := filepath.Dir(filePath)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return fmt.Errorf("failed to create directory: %w", err)
	}

	if err := os.WriteFile(filePath, data, 0644); err != nil {
		return fmt.Errorf("failed to write file: %w", err)
	}

	return nil
}

// ImportFromReader imports configuration from an io.Reader
func (cm *ConfigManager) ImportFromReader(ctx context.Context, reader io.Reader, overwrite bool) (*MultimodalSystemConfig, error) {
	data, err := io.ReadAll(reader)
	if err != nil {
		return nil, fmt.Errorf("failed to read data: %w", err)
	}

	return cm.Import(ctx, data, overwrite)
}

// ExportToWriter exports configuration to an io.Writer
func (cm *ConfigManager) ExportToWriter(ctx context.Context, id string, writer io.Writer) error {
	data, err := cm.Export(ctx, id)
	if err != nil {
		return err
	}

	_, err = writer.Write(data)
	return err
}
