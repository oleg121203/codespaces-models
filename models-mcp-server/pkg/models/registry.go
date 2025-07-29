package models

import (
	"context"
	"fmt"
	"sync"
	"time"

	"github.com/oleg121203/models-mcp-server/pkg/cache"
	"github.com/oleg121203/models-mcp-server/pkg/github"
	"github.com/oleg121203/models-mcp-server/pkg/vectordb"
)

// EnhancedModel extends GitHubModel with comprehensive metadata
type EnhancedModel struct {
	*github.GitHubModel

	// Enhanced metadata
	Tags            []string      `json:"tags"`
	Category        ModelCategory `json:"category"`
	QualityScore    float64       `json:"quality_score"`
	PopularityScore float64       `json:"popularity_score"`
	CostEfficiency  float64       `json:"cost_efficiency"`

	// Performance metrics
	AverageLatency   time.Duration `json:"average_latency"`
	ThroughputScore  float64       `json:"throughput_score"`
	ReliabilityScore float64       `json:"reliability_score"`

	// Usage analytics
	UsageCount  int64     `json:"usage_count"`
	LastUsed    time.Time `json:"last_used"`
	SuccessRate float64   `json:"success_rate"`

	// Semantic search
	CapabilityEmbedding []float32 `json:"capability_embedding,omitempty"`

	// Recommendations
	BestForUseCases []string `json:"best_for_use_cases"`
	Alternatives    []string `json:"alternatives"`

	// Health monitoring
	HealthStatus    ModelHealthStatus `json:"health_status"`
	LastHealthCheck time.Time         `json:"last_health_check"`
	HealthScore     float64           `json:"health_score"`
}

// ModelCategory categorizes models by their primary use case
type ModelCategory string

const (
	CategoryGeneral     ModelCategory = "general"
	CategoryCode        ModelCategory = "code"
	CategoryVision      ModelCategory = "vision"
	CategoryEmbedding   ModelCategory = "embedding"
	CategorySpecialized ModelCategory = "specialized"
	CategoryMultimodal  ModelCategory = "multimodal"
)

// ModelHealthStatus represents model operational health
type ModelHealthStatus string

const (
	HealthHealthy     ModelHealthStatus = "healthy"
	HealthDegraded    ModelHealthStatus = "degraded"
	HealthUnhealthy   ModelHealthStatus = "unhealthy"
	HealthUnknown     ModelHealthStatus = "unknown"
	HealthMaintenance ModelHealthStatus = "maintenance"
)

// ModelPerformanceData tracks comprehensive performance metrics
type ModelPerformanceData struct {
	ModelID                string                   `json:"model_id"`
	Measurements           []PerformanceMeasurement `json:"measurements"`
	AverageLatency         time.Duration            `json:"average_latency"`
	P50Latency             time.Duration            `json:"p50_latency"`
	P95Latency             time.Duration            `json:"p95_latency"`
	P99Latency             time.Duration            `json:"p99_latency"`
	ThroughputTokensPerSec float64                  `json:"throughput_tokens_per_sec"`
	ErrorRate              float64                  `json:"error_rate"`
	QualityScore           float64                  `json:"quality_score"`
	CostPerToken           float64                  `json:"cost_per_token"`
	LastUpdated            time.Time                `json:"last_updated"`
	TrendDirection         string                   `json:"trend_direction"` // "improving", "stable", "degrading"
}

// PerformanceMeasurement represents a single performance measurement
type PerformanceMeasurement struct {
	Timestamp       time.Time     `json:"timestamp"`
	Latency         time.Duration `json:"latency"`
	TokensInput     int           `json:"tokens_input"`
	TokensOutput    int           `json:"tokens_output"`
	Success         bool          `json:"success"`
	ErrorType       string        `json:"error_type,omitempty"`
	ErrorMessage    string        `json:"error_message,omitempty"`
	UseCase         string        `json:"use_case"`
	UserID          string        `json:"user_id,omitempty"`
	RequestSize     int           `json:"request_size"`
	ResponseQuality float64       `json:"response_quality"` // 0-10 score
}

// ModelUsageStats tracks comprehensive usage analytics
type ModelUsageStats struct {
	ModelID            string  `json:"model_id"`
	TotalRequests      int64   `json:"total_requests"`
	SuccessfulRequests int64   `json:"successful_requests"`
	FailedRequests     int64   `json:"failed_requests"`
	TotalTokensInput   int64   `json:"total_tokens_input"`
	TotalTokensOutput  int64   `json:"total_tokens_output"`
	TotalCost          float64 `json:"total_cost"`

	// Time-based analytics
	UsageByHour map[string]int64 `json:"usage_by_hour"`
	UsageByDay  map[string]int64 `json:"usage_by_day"`
	UsageByWeek map[string]int64 `json:"usage_by_week"`

	// Context analytics
	UsageByUseCase map[string]int64 `json:"usage_by_use_case"`
	UsageByUser    map[string]int64 `json:"usage_by_user"`
	UsageByRegion  map[string]int64 `json:"usage_by_region"`

	// Performance correlations
	AverageLatencyByUseCase map[string]time.Duration `json:"average_latency_by_use_case"`
	ErrorsByType            map[string]int64         `json:"errors_by_type"`

	// Temporal data
	FirstUsed      time.Time `json:"first_used"`
	LastUsed       time.Time `json:"last_used"`
	PeakUsageTime  time.Time `json:"peak_usage_time"`
	PeakUsageCount int64     `json:"peak_usage_count"`
}

// AvailabilityEvent tracks model availability changes
type AvailabilityEvent struct {
	Timestamp   time.Time     `json:"timestamp"`
	Available   bool          `json:"available"`
	Reason      string        `json:"reason"`
	Duration    time.Duration `json:"duration,omitempty"`
	ImpactLevel string        `json:"impact_level"` // "low", "medium", "high", "critical"
}

// ModelSelectionEvent tracks intelligent model selection decisions
type ModelSelectionEvent struct {
	Timestamp         time.Time               `json:"timestamp"`
	UserID            string                  `json:"user_id"`
	UseCase           string                  `json:"use_case"`
	Requirements      SelectionCriteria       `json:"requirements"`
	SelectedModel     string                  `json:"selected_model"`
	Alternatives      []string                `json:"alternatives"`
	SelectionReason   string                  `json:"selection_reason"`
	Confidence        float64                 `json:"confidence"`
	ActualPerformance *PerformanceMeasurement `json:"actual_performance,omitempty"`
	UserSatisfaction  float64                 `json:"user_satisfaction,omitempty"`
}

// UserPreferences stores user-specific model preferences
type UserPreferences struct {
	UserID             string                 `json:"user_id"`
	PreferredProviders []github.ModelProvider `json:"preferred_providers"`
	PreferredModels    []string               `json:"preferred_models"`
	UseCasePreferences map[string]string      `json:"use_case_preferences"` // useCase -> modelID
	CostSensitivity    float64                `json:"cost_sensitivity"`     // 0-1 scale
	QualityThreshold   float64                `json:"quality_threshold"`    // minimum acceptable quality
	LatencyTolerance   time.Duration          `json:"latency_tolerance"`
	AvoidedModels      []string               `json:"avoided_models"`
	CustomWeights      map[string]float64     `json:"custom_weights"` // criteria -> weight
	LastUpdated        time.Time              `json:"last_updated"`
}

// SelectionCriteria defines requirements for model selection
type SelectionCriteria struct {
	UseCase              string                   `json:"use_case"`
	RequiredCapabilities []github.ModelCapability `json:"required_capabilities"`
	MaxCostPer1MTokens   float64                  `json:"max_cost_per_1m_tokens"`
	MaxLatency           time.Duration            `json:"max_latency"`
	MinQualityScore      float64                  `json:"min_quality_score"`
	MinReliability       float64                  `json:"min_reliability"`
	PreferredProviders   []github.ModelProvider   `json:"preferred_providers"`
	ExcludedModels       []string                 `json:"excluded_models"`
	PriorityWeights      map[string]float64       `json:"priority_weights"` // cost, quality, speed, etc.
	ContextLength        int                      `json:"context_length"`
	BatchSize            int                      `json:"batch_size"`
	UserID               string                   `json:"user_id"`
}

// ModelUpdateListener handles registry update events
type ModelUpdateListener func(event RegistryEvent)

// RegistryEvent represents various registry events
type RegistryEvent struct {
	Type      RegistryEventType      `json:"type"`
	ModelID   string                 `json:"model_id"`
	Model     *EnhancedModel         `json:"model,omitempty"`
	OldModel  *EnhancedModel         `json:"old_model,omitempty"`
	Timestamp time.Time              `json:"timestamp"`
	Source    string                 `json:"source"`
	Details   map[string]interface{} `json:"details,omitempty"`
	Severity  string                 `json:"severity"` // "info", "warning", "error", "critical"
}

// RegistryEventType defines types of registry events
type RegistryEventType string

const (
	EventModelAdded          RegistryEventType = "model_added"
	EventModelUpdated        RegistryEventType = "model_updated"
	EventModelRemoved        RegistryEventType = "model_removed"
	EventModelHealthChanged  RegistryEventType = "model_health_changed"
	EventPerformanceUpdated  RegistryEventType = "performance_updated"
	EventUsageUpdated        RegistryEventType = "usage_updated"
	EventCapabilitiesChanged RegistryEventType = "capabilities_changed"
	EventPricingChanged      RegistryEventType = "pricing_changed"
	EventAvailabilityChanged RegistryEventType = "availability_changed"
)

// RegistryConfig configures the extended model registry
type RegistryConfig struct {
	Cache                      cache.Cache
	VectorDB                   vectordb.VectorDB
	GitHubClient               *github.Client
	EnableDiscovery            bool
	EnablePerformanceTracking  bool
	EnableUsageTracking        bool
	EnableHealthMonitoring     bool
	EnableIntelligentSelection bool
	DiscoveryInterval          time.Duration
	PerformanceRetentionDays   int
	UsageRetentionDays         int
	EventQueueSize             int
	MaxConcurrentOperations    int
}

// ExtendedModelRegistry provides comprehensive model management
type ExtendedModelRegistry struct {
	githubRegistry     *github.ModelsRegistry
	discoveryService   *github.DiscoveryService
	capabilityAnalyzer *github.CapabilityAnalyzer
	cache              cache.Cache
	vectorDB           vectordb.VectorDB

	// Enhanced model storage
	models             map[string]*EnhancedModel
	modelsByProvider   map[github.ModelProvider][]string
	modelsByCapability map[github.ModelCapability][]string
	modelEmbeddings    map[string][]float32

	// Performance and analytics
	performanceData map[string]*ModelPerformanceData
	usageStatistics map[string]*ModelUsageStats

	// Monitoring and health
	healthStatus        map[string]ModelHealthStatus
	availabilityHistory map[string][]AvailabilityEvent

	// Intelligence and personalization
	selectionHistory []ModelSelectionEvent
	userPreferences  map[string]*UserPreferences

	// Event system
	updateListeners []ModelUpdateListener
	eventQueue      chan RegistryEvent

	// Synchronization and lifecycle
	mu           sync.RWMutex
	lastFullSync time.Time
	syncInterval time.Duration
	stopChan     chan struct{}

	// Configuration
	config RegistryConfig
}

// NewExtendedModelRegistry creates a comprehensive model registry
func NewExtendedModelRegistry(config RegistryConfig) *ExtendedModelRegistry {
	if config.DiscoveryInterval == 0 {
		config.DiscoveryInterval = 1 * time.Hour
	}
	if config.EventQueueSize == 0 {
		config.EventQueueSize = 1000
	}
	if config.MaxConcurrentOperations == 0 {
		config.MaxConcurrentOperations = 10
	}

	githubRegistry := github.NewModelsRegistry(config.GitHubClient)

	var discoveryService *github.DiscoveryService
	if config.EnableDiscovery {
		discoveryConfig := github.DiscoveryConfig{
			PollInterval:   config.DiscoveryInterval,
			WebhookEnabled: true,
			AutoStart:      true,
		}
		discoveryService = github.NewDiscoveryService(config.GitHubClient, githubRegistry, discoveryConfig)
	}

	capabilityAnalyzer := github.NewCapabilityAnalyzer(config.GitHubClient, githubRegistry)

	registry := &ExtendedModelRegistry{
		githubRegistry:      githubRegistry,
		discoveryService:    discoveryService,
		capabilityAnalyzer:  capabilityAnalyzer,
		cache:               config.Cache,
		vectorDB:            config.VectorDB,
		models:              make(map[string]*EnhancedModel),
		modelsByProvider:    make(map[github.ModelProvider][]string),
		modelsByCapability:  make(map[github.ModelCapability][]string),
		modelEmbeddings:     make(map[string][]float32),
		performanceData:     make(map[string]*ModelPerformanceData),
		usageStatistics:     make(map[string]*ModelUsageStats),
		healthStatus:        make(map[string]ModelHealthStatus),
		availabilityHistory: make(map[string][]AvailabilityEvent),
		selectionHistory:    make([]ModelSelectionEvent, 0),
		userPreferences:     make(map[string]*UserPreferences),
		updateListeners:     make([]ModelUpdateListener, 0),
		eventQueue:          make(chan RegistryEvent, config.EventQueueSize),
		syncInterval:        config.DiscoveryInterval,
		stopChan:            make(chan struct{}),
		config:              config,
	}

	// Setup discovery event handling
	if discoveryService != nil {
		discoveryService.AddListener(registry.handleDiscoveryEvent)
	}

	// Start background processes
	go registry.processEvents()
	if config.EnablePerformanceTracking {
		go registry.trackPerformanceMetrics()
	}
	if config.EnableHealthMonitoring {
		go registry.monitorModelHealth()
	}

	return registry
}

// ModelFilters provides comprehensive filtering options
type ModelFilters struct {
	Provider        github.ModelProvider     `json:"provider,omitempty"`
	Capabilities    []github.ModelCapability `json:"capabilities,omitempty"`
	Category        ModelCategory            `json:"category,omitempty"`
	MinQualityScore float64                  `json:"min_quality_score,omitempty"`
	MaxCostPer1M    float64                  `json:"max_cost_per_1m,omitempty"`
	MaxLatency      time.Duration            `json:"max_latency,omitempty"`
	MinReliability  float64                  `json:"min_reliability,omitempty"`
	Available       *bool                    `json:"available,omitempty"`
	HealthStatus    []ModelHealthStatus      `json:"health_status,omitempty"`
	Tags            []string                 `json:"tags,omitempty"`
	SortBy          string                   `json:"sort_by,omitempty"`
	SortOrder       string                   `json:"sort_order,omitempty"` // "asc", "desc"
	Limit           int                      `json:"limit,omitempty"`
	Offset          int                      `json:"offset,omitempty"`
}

// Matches checks if an enhanced model matches the filters
func (f ModelFilters) Matches(model *EnhancedModel) bool {
	if f.Provider != "" && model.Provider != f.Provider {
		return false
	}

	if f.Category != "" && model.Category != f.Category {
		return false
	}

	if f.MinQualityScore > 0 && model.QualityScore < f.MinQualityScore {
		return false
	}

	if f.MaxCostPer1M > 0 && model.InputPricing != nil && model.InputPricing.Per1MTokens > f.MaxCostPer1M {
		return false
	}

	if f.MaxLatency > 0 && model.AverageLatency > f.MaxLatency {
		return false
	}

	if f.MinReliability > 0 && model.ReliabilityScore < f.MinReliability {
		return false
	}

	if f.Available != nil && model.Available != *f.Available {
		return false
	}

	if len(f.HealthStatus) > 0 {
		found := false
		for _, status := range f.HealthStatus {
			if model.HealthStatus == status {
				found = true
				break
			}
		}
		if !found {
			return false
		}
	}

	// Check required capabilities
	if len(f.Capabilities) > 0 {
		for _, requiredCap := range f.Capabilities {
			found := false
			for _, modelCap := range model.Capabilities {
				if modelCap == requiredCap {
					found = true
					break
				}
			}
			if !found {
				return false
			}
		}
	}

	// Check tags
	if len(f.Tags) > 0 {
		for _, requiredTag := range f.Tags {
			found := false
			for _, modelTag := range model.Tags {
				if modelTag == requiredTag {
					found = true
					break
				}
			}
			if !found {
				return false
			}
		}
	}

	return true
}

// GetAllModels returns all models with advanced filtering and sorting
func (r *ExtendedModelRegistry) GetAllModels(ctx context.Context, filters ModelFilters) ([]*EnhancedModel, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	var models []*EnhancedModel
	for _, model := range r.models {
		if filters.Matches(model) {
			models = append(models, model)
		}
	}

	// Apply sorting and limiting
	r.sortModels(models, filters.SortBy)
	if filters.Limit > 0 && len(models) > filters.Limit {
		models = models[:filters.Limit]
	}

	return models, nil
}

// GetModel retrieves a specific enhanced model by ID
func (r *ExtendedModelRegistry) GetModel(ctx context.Context, modelID string) (*EnhancedModel, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	if model, exists := r.models[modelID]; exists {
		return model, nil
	}

	return nil, fmt.Errorf("model %s not found", modelID)
}

// SelectOptimalModel intelligently selects the best model based on criteria
func (r *ExtendedModelRegistry) SelectOptimalModel(ctx context.Context, criteria SelectionCriteria) (*EnhancedModel, float64, error) {
	models, err := r.GetAllModels(ctx, ModelFilters{
		Provider:        criteria.PreferredProviders[0], // Use first preferred provider if any
		Capabilities:    criteria.RequiredCapabilities,
		MaxCostPer1M:    criteria.MaxCostPer1MTokens,
		MaxLatency:      criteria.MaxLatency,
		MinQualityScore: criteria.MinQualityScore,
		MinReliability:  criteria.MinReliability,
	})
	if err != nil {
		return nil, 0, fmt.Errorf("failed to get filtered models: %w", err)
	}

	if len(models) == 0 {
		return nil, 0, fmt.Errorf("no models match the selection criteria")
	}

	var bestModel *EnhancedModel
	var bestScore float64

	for _, model := range models {
		score := r.calculateSelectionScore(model, criteria)
		if score > bestScore {
			bestScore = score
			bestModel = model
		}
	}

	if bestModel == nil {
		return nil, 0, fmt.Errorf("no suitable model found")
	}

	// Record selection event
	event := ModelSelectionEvent{
		Timestamp:       time.Now(),
		UserID:          criteria.UserID,
		UseCase:         criteria.UseCase,
		Requirements:    criteria,
		SelectedModel:   bestModel.ID,
		SelectionReason: r.generateSelectionReason(bestModel, criteria),
		Confidence:      bestScore / 10.0, // Normalize to 0-1
	}

	r.mu.Lock()
	r.selectionHistory = append(r.selectionHistory, event)
	r.mu.Unlock()

	return bestModel, bestScore, nil
}

// UpdateModelPerformance updates performance metrics for a model
func (r *ExtendedModelRegistry) UpdateModelPerformance(ctx context.Context, modelID string, measurement PerformanceMeasurement) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	// Get or create performance data
	perfData, exists := r.performanceData[modelID]
	if !exists {
		perfData = &ModelPerformanceData{
			ModelID:      modelID,
			Measurements: make([]PerformanceMeasurement, 0),
			LastUpdated:  time.Now(),
		}
		r.performanceData[modelID] = perfData
	}

	// Add measurement
	perfData.Measurements = append(perfData.Measurements, measurement)

	// Keep only recent measurements (last 1000)
	if len(perfData.Measurements) > 1000 {
		perfData.Measurements = perfData.Measurements[len(perfData.Measurements)-1000:]
	}

	// Recalculate metrics
	r.recalculatePerformanceMetrics(perfData)

	// Update enhanced model if it exists
	if model, exists := r.models[modelID]; exists {
		model.AverageLatency = perfData.AverageLatency
		model.ReliabilityScore = 1.0 - perfData.ErrorRate
		model.LastUsed = measurement.Timestamp
		model.UsageCount++
		if measurement.Success {
			model.SuccessRate = float64(len(r.getSuccessfulMeasurements(perfData))) / float64(len(perfData.Measurements))
		}
	}

	// Emit performance update event
	r.emitEvent(RegistryEvent{
		Type:      EventPerformanceUpdated,
		ModelID:   modelID,
		Timestamp: time.Now(),
		Source:    "performance_tracker",
		Severity:  "info",
	})

	return nil
}

// GetUserPreferences retrieves user preferences
func (r *ExtendedModelRegistry) GetUserPreferences(ctx context.Context, userID string) (*UserPreferences, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	if prefs, exists := r.userPreferences[userID]; exists {
		return prefs, nil
	}

	// Return default preferences
	return &UserPreferences{
		UserID:           userID,
		CostSensitivity:  0.5,
		QualityThreshold: 7.0,
		LatencyTolerance: 5 * time.Second,
		CustomWeights: map[string]float64{
			"cost":    0.3,
			"quality": 0.4,
			"speed":   0.3,
		},
		LastUpdated: time.Now(),
	}, nil
}

// UpdateUserPreferences updates user preferences
func (r *ExtendedModelRegistry) UpdateUserPreferences(ctx context.Context, prefs *UserPreferences) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	prefs.LastUpdated = time.Now()
	r.userPreferences[prefs.UserID] = prefs

	return nil
}

// GetModelRecommendations provides intelligent model recommendations
func (r *ExtendedModelRegistry) GetModelRecommendations(ctx context.Context, userID, useCase string, limit int) ([]*EnhancedModel, error) {
	// Get user preferences
	prefs, err := r.GetUserPreferences(ctx, userID)
	if err != nil {
		return nil, fmt.Errorf("failed to get user preferences: %w", err)
	}

	// Create selection criteria based on use case and preferences
	criteria := SelectionCriteria{
		UseCase:            useCase,
		UserID:             userID,
		MaxCostPer1MTokens: r.calculateMaxCostFromPreferences(prefs),
		MaxLatency:         prefs.LatencyTolerance,
		MinQualityScore:    prefs.QualityThreshold,
		PreferredProviders: prefs.PreferredProviders,
		ExcludedModels:     prefs.AvoidedModels,
		PriorityWeights:    prefs.CustomWeights,
	}

	// Get filtered models
	filters := ModelFilters{
		MinQualityScore: criteria.MinQualityScore,
		MaxCostPer1M:    criteria.MaxCostPer1MTokens,
		MaxLatency:      criteria.MaxLatency,
		SortBy:          "quality_score",
		SortOrder:       "desc",
		Limit:           limit * 3, // Get more for better filtering
	}

	models, err := r.GetAllModels(ctx, filters)
	if err != nil {
		return nil, fmt.Errorf("failed to get models: %w", err)
	}

	// Score and rank models
	var scoredModels []struct {
		model *EnhancedModel
		score float64
	}

	for _, model := range models {
		if r.isModelExcluded(model, criteria) {
			continue
		}

		score := r.calculateRecommendationScore(model, criteria)
		scoredModels = append(scoredModels, struct {
			model *EnhancedModel
			score float64
		}{model, score})
	}

	// Sort by score
	for i := 0; i < len(scoredModels)-1; i++ {
		for j := i + 1; j < len(scoredModels); j++ {
			if scoredModels[i].score < scoredModels[j].score {
				scoredModels[i], scoredModels[j] = scoredModels[j], scoredModels[i]
			}
		}
	}

	// Extract top models
	var recommendations []*EnhancedModel
	for i, scored := range scoredModels {
		if i >= limit {
			break
		}
		recommendations = append(recommendations, scored.model)
	}

	return recommendations, nil
}

// AddUpdateListener adds a listener for registry update events
func (r *ExtendedModelRegistry) AddUpdateListener(listener ModelUpdateListener) {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.updateListeners = append(r.updateListeners, listener)
}

// Helper methods
func (r *ExtendedModelRegistry) calculateSelectionScore(model *EnhancedModel, criteria SelectionCriteria) float64 {
	score := model.QualityScore // Base score from quality

	// Apply cost weight
	if criteria.PriorityWeights["cost"] > 0 && model.InputPricing != nil {
		costScore := 10.0 - (model.InputPricing.Per1MTokens / criteria.MaxCostPer1MTokens * 10.0)
		if costScore < 0 {
			costScore = 0
		}
		score += costScore * criteria.PriorityWeights["cost"]
	}

	// Apply speed weight
	if criteria.PriorityWeights["speed"] > 0 {
		latencyScore := 10.0 - (float64(model.AverageLatency/time.Millisecond) / float64(criteria.MaxLatency/time.Millisecond) * 10.0)
		if latencyScore < 0 {
			latencyScore = 0
		}
		score += latencyScore * criteria.PriorityWeights["speed"]
	}

	// Apply reliability bonus
	score += model.ReliabilityScore * 2.0

	// Apply popularity bonus
	score += model.PopularityScore * 0.5

	return score
}

func (r *ExtendedModelRegistry) generateSelectionReason(model *EnhancedModel, criteria SelectionCriteria) string {
	return fmt.Sprintf("Selected %s for %s: Quality=%.1f, Cost=%.2f/1M tokens, Latency=%v",
		model.Name, criteria.UseCase, model.QualityScore,
		model.InputPricing.Per1MTokens, model.AverageLatency)
}

func (r *ExtendedModelRegistry) recalculatePerformanceMetrics(perfData *ModelPerformanceData) {
	if len(perfData.Measurements) == 0 {
		return
	}

	var totalLatency time.Duration
	var successCount int
	var qualitySum float64

	for _, m := range perfData.Measurements {
		totalLatency += m.Latency
		if m.Success {
			successCount++
		}
		qualitySum += m.ResponseQuality
	}

	perfData.AverageLatency = totalLatency / time.Duration(len(perfData.Measurements))
	perfData.ErrorRate = 1.0 - (float64(successCount) / float64(len(perfData.Measurements)))
	perfData.QualityScore = qualitySum / float64(len(perfData.Measurements))
	perfData.LastUpdated = time.Now()
}

func (r *ExtendedModelRegistry) getSuccessfulMeasurements(perfData *ModelPerformanceData) []PerformanceMeasurement {
	var successful []PerformanceMeasurement
	for _, m := range perfData.Measurements {
		if m.Success {
			successful = append(successful, m)
		}
	}
	return successful
}

func (r *ExtendedModelRegistry) calculateMaxCostFromPreferences(prefs *UserPreferences) float64 {
	// Calculate max cost based on cost sensitivity (0-1 scale)
	// Lower sensitivity = higher max cost tolerance
	baseCost := 10.0                                // Base cost per 1M tokens
	return baseCost * (2.0 - prefs.CostSensitivity) // Range: 10-20 based on sensitivity
}

func (r *ExtendedModelRegistry) isModelExcluded(model *EnhancedModel, criteria SelectionCriteria) bool {
	for _, excluded := range criteria.ExcludedModels {
		if model.ID == excluded {
			return true
		}
	}
	return false
}

func (r *ExtendedModelRegistry) calculateRecommendationScore(model *EnhancedModel, criteria SelectionCriteria) float64 {
	score := model.QualityScore * 0.4 // Quality is 40% of score

	// Cost efficiency (30% of score)
	if model.InputPricing != nil && criteria.MaxCostPer1MTokens > 0 {
		costScore := (criteria.MaxCostPer1MTokens - model.InputPricing.Per1MTokens) / criteria.MaxCostPer1MTokens * 10.0
		if costScore < 0 {
			costScore = 0
		}
		score += costScore * 0.3
	}

	// Performance (30% of score)
	score += model.ReliabilityScore * 3.0

	// Popularity bonus
	score += model.PopularityScore * 0.1

	return score
}

func (r *ExtendedModelRegistry) emitEvent(event RegistryEvent) {
	select {
	case r.eventQueue <- event:
		// Event queued successfully
	default:
		// Queue full, skip event
	}
}

// Placeholder methods for complete implementation
func (r *ExtendedModelRegistry) handleDiscoveryEvent(event github.ModelUpdateEvent) {
	r.mu.Lock()
	defer r.mu.Unlock()

	switch event.Type {
	case github.ModelAdded:
		if event.Model != nil {
			enhanced := r.convertToEnhancedModel(event.Model)
			r.models[event.Model.ID] = enhanced
			r.updateIndices(enhanced)

			r.emitEvent(RegistryEvent{
				Type:      EventModelAdded,
				ModelID:   event.Model.ID,
				Model:     enhanced,
				Timestamp: time.Now(),
				Source:    "discovery",
				Severity:  "info",
			})
		}
	case github.ModelUpdated:
		if event.Model != nil {
			if existingModel, exists := r.models[event.Model.ID]; exists {
				oldModel := *existingModel // Copy for event
				enhanced := r.convertToEnhancedModel(event.Model)
				// Preserve analytics data
				enhanced.UsageCount = existingModel.UsageCount
				enhanced.LastUsed = existingModel.LastUsed
				enhanced.SuccessRate = existingModel.SuccessRate

				r.models[event.Model.ID] = enhanced
				r.updateIndices(enhanced)

				r.emitEvent(RegistryEvent{
					Type:      EventModelUpdated,
					ModelID:   event.Model.ID,
					Model:     enhanced,
					OldModel:  &oldModel,
					Timestamp: time.Now(),
					Source:    "discovery",
					Severity:  "info",
				})
			}
		}
	case github.ModelRemoved:
		if event.Model != nil {
			if existingModel, exists := r.models[event.Model.ID]; exists {
				delete(r.models, event.Model.ID)
				r.removeFromIndices(existingModel)

				r.emitEvent(RegistryEvent{
					Type:      EventModelRemoved,
					ModelID:   event.Model.ID,
					OldModel:  existingModel,
					Timestamp: time.Now(),
					Source:    "discovery",
					Severity:  "warning",
				})
			}
		}
	}
}

func (r *ExtendedModelRegistry) processEvents() {
	for {
		select {
		case event := <-r.eventQueue:
			r.handleRegistryEvent(event)
		case <-r.stopChan:
			return
		}
	}
}

func (r *ExtendedModelRegistry) trackPerformanceMetrics() {
	ticker := time.NewTicker(5 * time.Minute)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			r.aggregatePerformanceMetrics()
		case <-r.stopChan:
			return
		}
	}
}

func (r *ExtendedModelRegistry) monitorModelHealth() {
	ticker := time.NewTicker(10 * time.Minute)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			r.checkModelHealth()
		case <-r.stopChan:
			return
		}
	}
}

func (r *ExtendedModelRegistry) sortModels(models []*EnhancedModel, sortBy string) {
	if len(models) <= 1 {
		return
	}

	switch sortBy {
	case "quality_score":
		for i := 0; i < len(models)-1; i++ {
			for j := i + 1; j < len(models); j++ {
				if models[i].QualityScore < models[j].QualityScore {
					models[i], models[j] = models[j], models[i]
				}
			}
		}
	case "cost":
		for i := 0; i < len(models)-1; i++ {
			for j := i + 1; j < len(models); j++ {
				cost1 := float64(0)
				cost2 := float64(0)
				if models[i].InputPricing != nil {
					cost1 = models[i].InputPricing.Per1MTokens
				}
				if models[j].InputPricing != nil {
					cost2 = models[j].InputPricing.Per1MTokens
				}
				if cost1 > cost2 {
					models[i], models[j] = models[j], models[i]
				}
			}
		}
	case "popularity":
		for i := 0; i < len(models)-1; i++ {
			for j := i + 1; j < len(models); j++ {
				if models[i].PopularityScore < models[j].PopularityScore {
					models[i], models[j] = models[j], models[i]
				}
			}
		}
	case "reliability":
		for i := 0; i < len(models)-1; i++ {
			for j := i + 1; j < len(models); j++ {
				if models[i].ReliabilityScore < models[j].ReliabilityScore {
					models[i], models[j] = models[j], models[i]
				}
			}
		}
	}
}

func (r *ExtendedModelRegistry) handleRegistryEvent(event RegistryEvent) {
	// Notify all listeners
	for _, listener := range r.updateListeners {
		go listener(event)
	}

	// Log important events
	if event.Severity == "error" || event.Severity == "critical" {
		fmt.Printf("Registry event: %s - %s: %s\n", event.Type, event.ModelID, event.Severity)
	}
}

// Helper methods for model management
func (r *ExtendedModelRegistry) convertToEnhancedModel(githubModel *github.GitHubModel) *EnhancedModel {
	enhanced := &EnhancedModel{
		GitHubModel:     githubModel,
		Tags:            r.generateTags(githubModel),
		Category:        r.categorizeModel(githubModel),
		QualityScore:    r.calculateQualityScore(githubModel),
		PopularityScore: r.calculatePopularityScore(githubModel),
		CostEfficiency:  r.calculateCostEfficiency(githubModel),
		HealthStatus:    HealthUnknown,
		LastHealthCheck: time.Now(),
		BestForUseCases: r.identifyUseCases(githubModel),
		Alternatives:    r.findAlternatives(githubModel),
	}

	return enhanced
}

func (r *ExtendedModelRegistry) updateIndices(model *EnhancedModel) {
	// Update provider index
	providerModels := r.modelsByProvider[model.Provider]
	found := false
	for _, id := range providerModels {
		if id == model.ID {
			found = true
			break
		}
	}
	if !found {
		r.modelsByProvider[model.Provider] = append(providerModels, model.ID)
	}

	// Update capability indices
	for _, capability := range model.Capabilities {
		capabilityModels := r.modelsByCapability[capability]
		found := false
		for _, id := range capabilityModels {
			if id == model.ID {
				found = true
				break
			}
		}
		if !found {
			r.modelsByCapability[capability] = append(capabilityModels, model.ID)
		}
	}
}

func (r *ExtendedModelRegistry) removeFromIndices(model *EnhancedModel) {
	// Remove from provider index
	providerModels := r.modelsByProvider[model.Provider]
	for i, id := range providerModels {
		if id == model.ID {
			r.modelsByProvider[model.Provider] = append(providerModels[:i], providerModels[i+1:]...)
			break
		}
	}

	// Remove from capability indices
	for _, capability := range model.Capabilities {
		capabilityModels := r.modelsByCapability[capability]
		for i, id := range capabilityModels {
			if id == model.ID {
				r.modelsByCapability[capability] = append(capabilityModels[:i], capabilityModels[i+1:]...)
				break
			}
		}
	}
}

func (r *ExtendedModelRegistry) generateTags(model *github.GitHubModel) []string {
	var tags []string

	// Provider-based tags
	tags = append(tags, string(model.Provider))

	// Capability-based tags
	for _, capability := range model.Capabilities {
		tags = append(tags, string(capability))
	}

	// Cost-based tags
	if model.InputPricing != nil {
		if model.InputPricing.Per1MTokens < 1.0 {
			tags = append(tags, "budget-friendly")
		} else if model.InputPricing.Per1MTokens > 10.0 {
			tags = append(tags, "premium")
		}
	}

	return tags
}

func (r *ExtendedModelRegistry) categorizeModel(model *github.GitHubModel) ModelCategory {
	// Categorize based on capabilities and name patterns
	for _, capability := range model.Capabilities {
		switch capability {
		case github.CapabilityCodeGeneration:
			return CategoryCode
		case github.CapabilityImageGeneration, github.CapabilityVision:
			return CategoryVision
		case github.CapabilityEmbeddings:
			return CategoryEmbedding
		}
	}

	// Check if it's multimodal
	hasText := false
	hasVision := false
	for _, capability := range model.Capabilities {
		if capability == github.CapabilityTextGeneration {
			hasText = true
		}
		if capability == github.CapabilityVision {
			hasVision = true
		}
	}
	if hasText && hasVision {
		return CategoryMultimodal
	}

	return CategoryGeneral
}

func (r *ExtendedModelRegistry) calculateQualityScore(model *github.GitHubModel) float64 {
	score := 7.0 // Base score

	// Adjust based on performance metrics if available
	if model.Performance != nil {
		score = model.Performance.QualityScore
	}

	// Adjust based on provider reputation
	switch model.Provider {
	case github.ProviderOpenAI:
		score += 0.5
	case github.ProviderAnthropic:
		score += 0.4
	case github.ProviderMeta:
		score += 0.3
	}

	// Ensure score is within bounds
	if score > 10.0 {
		score = 10.0
	}
	if score < 0.0 {
		score = 0.0
	}

	return score
}

func (r *ExtendedModelRegistry) calculatePopularityScore(model *github.GitHubModel) float64 {
	// Base popularity score calculation
	// This would typically be based on usage statistics
	score := 5.0

	// Adjust based on model family popularity
	if modelContains(model.Name, "gpt") {
		score += 2.0
	} else if modelContains(model.Name, "claude") {
		score += 1.5
	} else if modelContains(model.Name, "llama") {
		score += 1.0
	}

	return score
}

func (r *ExtendedModelRegistry) calculateCostEfficiency(model *github.GitHubModel) float64 {
	if model.InputPricing == nil {
		return 5.0 // Default neutral score
	}

	// Calculate cost efficiency as inverse of cost
	cost := model.InputPricing.Per1MTokens
	if cost <= 0 {
		return 10.0
	}

	// Efficiency score: higher is better, lower cost = higher efficiency
	efficiency := 10.0 / (1.0 + cost/10.0)
	return efficiency
}

func (r *ExtendedModelRegistry) identifyUseCases(model *github.GitHubModel) []string {
	var useCases []string

	for _, capability := range model.Capabilities {
		switch capability {
		case github.CapabilityCodeGeneration:
			useCases = append(useCases, "code_generation", "programming_assistance")
		case github.CapabilityTextGeneration:
			useCases = append(useCases, "content_creation", "writing_assistance")
		case github.CapabilityVision:
			useCases = append(useCases, "image_analysis", "visual_understanding")
		case github.CapabilityEmbeddings:
			useCases = append(useCases, "semantic_search", "similarity_analysis")
		}
	}

	return useCases
}

func (r *ExtendedModelRegistry) findAlternatives(model *github.GitHubModel) []string {
	var alternatives []string

	// Find models with similar capabilities
	for _, otherModel := range r.models {
		if otherModel.ID == model.ID {
			continue
		}

		similarity := r.calculateModelSimilarity(model, otherModel.GitHubModel)
		if similarity > 0.7 {
			alternatives = append(alternatives, otherModel.ID)
		}
	}

	return alternatives
}

func (r *ExtendedModelRegistry) calculateModelSimilarity(model1, model2 *github.GitHubModel) float64 {
	if model1.Provider == model2.Provider {
		return 0.9 // High similarity within same provider
	}

	// Calculate capability overlap
	common := 0
	total := len(model1.Capabilities) + len(model2.Capabilities)

	for _, cap1 := range model1.Capabilities {
		for _, cap2 := range model2.Capabilities {
			if cap1 == cap2 {
				common++
			}
		}
	}

	if total == 0 {
		return 0
	}

	return float64(common*2) / float64(total)
}

func (r *ExtendedModelRegistry) aggregatePerformanceMetrics() {
	r.mu.Lock()
	defer r.mu.Unlock()

	for modelID, perfData := range r.performanceData {
		if model, exists := r.models[modelID]; exists {
			// Update model with latest performance data
			model.AverageLatency = perfData.AverageLatency
			model.ReliabilityScore = 1.0 - perfData.ErrorRate
			model.QualityScore = perfData.QualityScore
		}
	}
}

func (r *ExtendedModelRegistry) checkModelHealth() {
	r.mu.Lock()
	defer r.mu.Unlock()

	for modelID, model := range r.models {
		oldHealth := model.HealthStatus
		newHealth := r.assessModelHealth(model)

		if oldHealth != newHealth {
			model.HealthStatus = newHealth
			model.LastHealthCheck = time.Now()

			r.emitEvent(RegistryEvent{
				Type:      EventModelHealthChanged,
				ModelID:   modelID,
				Model:     model,
				Timestamp: time.Now(),
				Source:    "health_monitor",
				Severity:  r.getHealthSeverity(newHealth),
				Details: map[string]interface{}{
					"old_health": string(oldHealth),
					"new_health": string(newHealth),
				},
			})
		}
	}
}

func (r *ExtendedModelRegistry) assessModelHealth(model *EnhancedModel) ModelHealthStatus {
	// Check if model is available
	if !model.Available {
		return HealthUnhealthy
	}

	// Check reliability score
	if model.ReliabilityScore < 0.8 {
		return HealthDegraded
	}

	// Check last usage
	if time.Since(model.LastUsed) > 24*time.Hour && model.UsageCount > 0 {
		return HealthDegraded
	}

	return HealthHealthy
}

func (r *ExtendedModelRegistry) getHealthSeverity(health ModelHealthStatus) string {
	switch health {
	case HealthUnhealthy:
		return "error"
	case HealthDegraded:
		return "warning"
	case HealthMaintenance:
		return "info"
	default:
		return "info"
	}
}

// Utility functions
func modelContains(s, substr string) bool {
	return len(s) >= len(substr) && s[:len(substr)] == substr
}

// Close stops all background processes
func (r *ExtendedModelRegistry) Close() {
	close(r.stopChan)
	if r.discoveryService != nil {
		r.discoveryService.Stop()
	}
}
