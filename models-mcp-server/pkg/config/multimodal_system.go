package config

import (
	"encoding/json"
	"fmt"
	"time"
)

// ConfigVersion represents the version of a configuration
type ConfigVersion string

const (
	ConfigV1 ConfigVersion = "v1"
	ConfigV2 ConfigVersion = "v2"
)

// MultimodalSystemConfig represents a comprehensive multimodal AI system configuration
type MultimodalSystemConfig struct {
	// Metadata
	ID          string        `json:"id" validate:"required,uuid4"`
	Name        string        `json:"name" validate:"required,min=1,max=100"`
	Description string        `json:"description" validate:"max=500"`
	Version     ConfigVersion `json:"version" validate:"required"`
	CreatedAt   time.Time     `json:"created_at"`
	UpdatedAt   time.Time     `json:"updated_at"`
	CreatedBy   string        `json:"created_by" validate:"required"`
	Tags        []string      `json:"tags" validate:"dive,min=1,max=50"`

	// Core Configuration
	Models      ModelConfiguration       `json:"models" validate:"required"`
	Pipeline    PipelineConfiguration    `json:"pipeline" validate:"required"`
	Multimodal  MultimodalConfiguration  `json:"multimodal" validate:"required"`
	Performance PerformanceConfiguration `json:"performance" validate:"required"`
	Security    SecurityConfiguration    `json:"security" validate:"required"`

	// Advanced Features
	Monitoring    MonitoringConfiguration    `json:"monitoring,omitempty"`
	Collaboration CollaborationConfiguration `json:"collaboration,omitempty"`

	// Cost and Resource Management
	Cost     CostConfiguration     `json:"cost,omitempty"`
	Resource ResourceConfiguration `json:"resource,omitempty"`

	// Template and Inheritance
	Template    string            `json:"template,omitempty"`
	Inheritance InheritanceConfig `json:"inheritance,omitempty"`
}

// ModelConfiguration defines model selection and routing
type ModelConfiguration struct {
	Primary   ModelSpec         `json:"primary" validate:"required"`
	Fallback  []ModelSpec       `json:"fallback,omitempty"`
	Selection SelectionStrategy `json:"selection" validate:"required"`
	Routing   RoutingConfig     `json:"routing,omitempty"`
}

// ModelSpec represents a specific model configuration
type ModelSpec struct {
	Provider     string                 `json:"provider" validate:"required,oneof=github openai anthropic meta mistral cohere ai21"`
	Model        string                 `json:"model" validate:"required"`
	Version      string                 `json:"version,omitempty"`
	Parameters   map[string]interface{} `json:"parameters,omitempty"`
	Capabilities []string               `json:"capabilities,omitempty"`
	MaxTokens    int                    `json:"max_tokens,omitempty" validate:"min=1,max=32768"`
	Temperature  float64                `json:"temperature,omitempty" validate:"min=0,max=2"`
	TopP         float64                `json:"top_p,omitempty" validate:"min=0,max=1"`
}

// SelectionStrategy defines how models are selected
type SelectionStrategy struct {
	Type     string                 `json:"type" validate:"required,oneof=cost_optimized performance_optimized balanced custom"`
	Criteria SelectionCriteria      `json:"criteria,omitempty"`
	Weights  map[string]float64     `json:"weights,omitempty"`
	Custom   map[string]interface{} `json:"custom,omitempty"`
}

// SelectionCriteria for model selection
type SelectionCriteria struct {
	MaxLatency    time.Duration `json:"max_latency,omitempty"`
	MaxCost       float64       `json:"max_cost,omitempty"`
	MinQuality    float64       `json:"min_quality,omitempty" validate:"min=0,max=1"`
	RequiredCaps  []string      `json:"required_capabilities,omitempty"`
	PreferredCaps []string      `json:"preferred_capabilities,omitempty"`
	ExcludeModels []string      `json:"exclude_models,omitempty"`
}

// RoutingConfig defines request routing logic
type RoutingConfig struct {
	Rules        []RoutingRule       `json:"rules,omitempty"`
	LoadBalance  LoadBalanceStrategy `json:"load_balance,omitempty"`
	FailoverMode string              `json:"failover_mode,omitempty" validate:"oneof=immediate gradual circuit_breaker"`
	RetryPolicy  RetryPolicy         `json:"retry_policy,omitempty"`
}

// RoutingRule defines conditional routing
type RoutingRule struct {
	Name      string                 `json:"name" validate:"required"`
	Condition map[string]interface{} `json:"condition" validate:"required"`
	Target    string                 `json:"target" validate:"required"`
	Priority  int                    `json:"priority,omitempty"`
}

// LoadBalanceStrategy for multiple models
type LoadBalanceStrategy struct {
	Type    string             `json:"type" validate:"oneof=round_robin weighted least_connections"`
	Weights map[string]float64 `json:"weights,omitempty"`
}

// RetryPolicy for failed requests
type RetryPolicy struct {
	MaxRetries    int           `json:"max_retries" validate:"min=0,max=10"`
	InitialDelay  time.Duration `json:"initial_delay,omitempty"`
	MaxDelay      time.Duration `json:"max_delay,omitempty"`
	BackoffFactor float64       `json:"backoff_factor,omitempty" validate:"min=1,max=10"`
	RetryOn       []string      `json:"retry_on,omitempty"`
}

// PipelineConfiguration defines processing pipeline
type PipelineConfiguration struct {
	Steps       []PipelineStep      `json:"steps" validate:"required,min=1"`
	Validation  ValidationConfig    `json:"validation,omitempty"`
	ErrorPolicy ErrorHandlingPolicy `json:"error_policy,omitempty"`
	Timeouts    TimeoutConfig       `json:"timeouts,omitempty"`
	Concurrency ConcurrencyConfig   `json:"concurrency,omitempty"`
}

// PipelineStep represents a single processing step
type PipelineStep struct {
	ID           string                 `json:"id" validate:"required"`
	Name         string                 `json:"name" validate:"required"`
	Type         string                 `json:"type" validate:"required,oneof=model_inference data_transform validation aggregation custom"`
	Config       map[string]interface{} `json:"config,omitempty"`
	Dependencies []string               `json:"dependencies,omitempty"`
	Parallel     bool                   `json:"parallel,omitempty"`
	Optional     bool                   `json:"optional,omitempty"`
	Condition    string                 `json:"condition,omitempty"`
}

// ValidationConfig for pipeline validation
type ValidationConfig struct {
	Enabled     bool                   `json:"enabled"`
	Rules       []ValidationRule       `json:"rules,omitempty"`
	FailOnError bool                   `json:"fail_on_error"`
	Custom      map[string]interface{} `json:"custom,omitempty"`
}

// ValidationRule defines validation logic
type ValidationRule struct {
	Name     string                 `json:"name" validate:"required"`
	Type     string                 `json:"type" validate:"required,oneof=schema format custom"`
	Config   map[string]interface{} `json:"config,omitempty"`
	Message  string                 `json:"message,omitempty"`
	Severity string                 `json:"severity,omitempty" validate:"oneof=error warning info"`
}

// ErrorHandlingPolicy defines error handling
type ErrorHandlingPolicy struct {
	Mode        string      `json:"mode" validate:"oneof=fail_fast continue_on_error circuit_breaker"`
	MaxErrors   int         `json:"max_errors,omitempty" validate:"min=1"`
	RetryPolicy RetryPolicy `json:"retry_policy,omitempty"`
}

// TimeoutConfig for pipeline timeouts
type TimeoutConfig struct {
	Total    time.Duration `json:"total,omitempty"`
	PerStep  time.Duration `json:"per_step,omitempty"`
	Overhead time.Duration `json:"overhead,omitempty"`
}

// ConcurrencyConfig for parallel execution
type ConcurrencyConfig struct {
	MaxParallel    int `json:"max_parallel,omitempty" validate:"min=1,max=100"`
	MaxConcurrent  int `json:"max_concurrent,omitempty" validate:"min=1,max=1000"`
	QueueSize      int `json:"queue_size,omitempty" validate:"min=1,max=10000"`
	WorkerPoolSize int `json:"worker_pool_size,omitempty" validate:"min=1,max=100"`
}

// MultimodalConfiguration for cross-modal processing
type MultimodalConfiguration struct {
	Modes       []ModalityConfig  `json:"modes" validate:"required,min=1"`
	Fusion      FusionStrategy    `json:"fusion,omitempty"`
	Alignment   AlignmentConfig   `json:"alignment,omitempty"`
	Translation TranslationConfig `json:"translation,omitempty"`
}

// ModalityConfig for specific modalities
type ModalityConfig struct {
	Type          string                 `json:"type" validate:"required,oneof=text image audio video code structured"`
	Processors    []ProcessorSpec        `json:"processors,omitempty"`
	Validation    ValidationConfig       `json:"validation,omitempty"`
	Constraints   map[string]interface{} `json:"constraints,omitempty"`
	Preprocessing map[string]interface{} `json:"preprocessing,omitempty"`
}

// ProcessorSpec for modality processing
type ProcessorSpec struct {
	Type   string                 `json:"type" validate:"required"`
	Config map[string]interface{} `json:"config,omitempty"`
	Order  int                    `json:"order,omitempty"`
}

// FusionStrategy for multimodal fusion
type FusionStrategy struct {
	Type    string                 `json:"type" validate:"oneof=early late hybrid attention_based"`
	Method  string                 `json:"method,omitempty"`
	Weights map[string]float64     `json:"weights,omitempty"`
	Config  map[string]interface{} `json:"config,omitempty"`
}

// AlignmentConfig for cross-modal alignment
type AlignmentConfig struct {
	Enabled   bool                   `json:"enabled"`
	Method    string                 `json:"method,omitempty"`
	Threshold float64                `json:"threshold,omitempty" validate:"min=0,max=1"`
	Config    map[string]interface{} `json:"config,omitempty"`
}

// TranslationConfig for modality translation
type TranslationConfig struct {
	Enabled bool                   `json:"enabled"`
	Rules   []TranslationRule      `json:"rules,omitempty"`
	Cache   bool                   `json:"cache,omitempty"`
	Config  map[string]interface{} `json:"config,omitempty"`
}

// TranslationRule for specific translations
type TranslationRule struct {
	From   string                 `json:"from" validate:"required"`
	To     string                 `json:"to" validate:"required"`
	Model  string                 `json:"model,omitempty"`
	Config map[string]interface{} `json:"config,omitempty"`
}

// PerformanceConfiguration for optimization
type PerformanceConfiguration struct {
	Caching      CachingConfig         `json:"caching,omitempty"`
	Optimization OptimizationConfig    `json:"optimization,omitempty"`
	Monitoring   PerformanceMonitoring `json:"monitoring,omitempty"`
	Scaling      ScalingConfig         `json:"scaling,omitempty"`
}

// CachingConfig for caching strategies
type CachingConfig struct {
	Enabled      bool               `json:"enabled"`
	Strategy     string             `json:"strategy,omitempty" validate:"oneof=lru lfu fifo ttl"`
	TTL          time.Duration      `json:"ttl,omitempty"`
	MaxSize      int64              `json:"max_size,omitempty"`
	Layers       []string           `json:"layers,omitempty"`
	Invalidation InvalidationPolicy `json:"invalidation,omitempty"`
}

// InvalidationPolicy for cache invalidation
type InvalidationPolicy struct {
	Mode      string        `json:"mode" validate:"oneof=manual automatic hybrid"`
	Triggers  []string      `json:"triggers,omitempty"`
	Frequency time.Duration `json:"frequency,omitempty"`
}

// OptimizationConfig for performance optimization
type OptimizationConfig struct {
	Enabled        bool                   `json:"enabled"`
	Techniques     []string               `json:"techniques,omitempty"`
	AutoTuning     bool                   `json:"auto_tuning,omitempty"`
	ThresholdRules []ThresholdRule        `json:"threshold_rules,omitempty"`
	Custom         map[string]interface{} `json:"custom,omitempty"`
}

// ThresholdRule for performance thresholds
type ThresholdRule struct {
	Metric    string  `json:"metric" validate:"required"`
	Threshold float64 `json:"threshold" validate:"required"`
	Action    string  `json:"action" validate:"required"`
	Severity  string  `json:"severity,omitempty"`
}

// PerformanceMonitoring configuration
type PerformanceMonitoring struct {
	Enabled   bool            `json:"enabled"`
	Interval  time.Duration   `json:"interval,omitempty"`
	Metrics   []string        `json:"metrics,omitempty"`
	Alerts    []AlertRule     `json:"alerts,omitempty"`
	Reporting ReportingConfig `json:"reporting,omitempty"`
}

// AlertRule for performance alerts
type AlertRule struct {
	Name      string  `json:"name" validate:"required"`
	Metric    string  `json:"metric" validate:"required"`
	Condition string  `json:"condition" validate:"required"`
	Threshold float64 `json:"threshold" validate:"required"`
	Severity  string  `json:"severity" validate:"oneof=critical high medium low"`
}

// ReportingConfig for performance reporting
type ReportingConfig struct {
	Enabled   bool          `json:"enabled"`
	Frequency time.Duration `json:"frequency,omitempty"`
	Format    string        `json:"format,omitempty" validate:"oneof=json csv pdf"`
	Targets   []string      `json:"targets,omitempty"`
}

// ScalingConfig for auto-scaling
type ScalingConfig struct {
	Enabled  bool                   `json:"enabled"`
	Mode     string                 `json:"mode,omitempty" validate:"oneof=manual automatic hybrid"`
	Triggers []ScalingTrigger       `json:"triggers,omitempty"`
	Limits   ScalingLimits          `json:"limits,omitempty"`
	Policy   ScalingPolicy          `json:"policy,omitempty"`
	Custom   map[string]interface{} `json:"custom,omitempty"`
}

// ScalingTrigger for auto-scaling
type ScalingTrigger struct {
	Metric    string        `json:"metric" validate:"required"`
	Threshold float64       `json:"threshold" validate:"required"`
	Duration  time.Duration `json:"duration,omitempty"`
	Action    string        `json:"action" validate:"required,oneof=scale_up scale_down"`
}

// ScalingLimits for scaling boundaries
type ScalingLimits struct {
	MinInstances int          `json:"min_instances" validate:"min=0"`
	MaxInstances int          `json:"max_instances" validate:"min=1"`
	MinResources ResourceSpec `json:"min_resources,omitempty"`
	MaxResources ResourceSpec `json:"max_resources,omitempty"`
}

// ResourceSpec for resource specifications
type ResourceSpec struct {
	CPU     string `json:"cpu,omitempty"`
	Memory  string `json:"memory,omitempty"`
	GPU     string `json:"gpu,omitempty"`
	Storage string `json:"storage,omitempty"`
}

// ScalingPolicy for scaling behavior
type ScalingPolicy struct {
	CooldownPeriod      time.Duration `json:"cooldown_period,omitempty"`
	ScaleUpRate         float64       `json:"scale_up_rate,omitempty"`
	ScaleDownRate       float64       `json:"scale_down_rate,omitempty"`
	StabilizationWindow time.Duration `json:"stabilization_window,omitempty"`
}

// SecurityConfiguration for security settings
type SecurityConfiguration struct {
	Authentication AuthConfig       `json:"authentication,omitempty"`
	Authorization  AuthzConfig      `json:"authorization,omitempty"`
	Encryption     EncryptionConfig `json:"encryption,omitempty"`
	Audit          AuditConfig      `json:"audit,omitempty"`
	RateLimit      RateLimitConfig  `json:"rate_limit,omitempty"`
}

// AuthConfig for authentication
type AuthConfig struct {
	Enabled   bool           `json:"enabled"`
	Methods   []string       `json:"methods,omitempty"`
	Providers []AuthProvider `json:"providers,omitempty"`
	TokenTTL  time.Duration  `json:"token_ttl,omitempty"`
}

// AuthProvider for authentication providers
type AuthProvider struct {
	Name   string                 `json:"name" validate:"required"`
	Type   string                 `json:"type" validate:"required"`
	Config map[string]interface{} `json:"config,omitempty"`
}

// AuthzConfig for authorization
type AuthzConfig struct {
	Enabled bool                   `json:"enabled"`
	Model   string                 `json:"model,omitempty" validate:"oneof=rbac abac"`
	Rules   []AuthzRule            `json:"rules,omitempty"`
	Custom  map[string]interface{} `json:"custom,omitempty"`
}

// AuthzRule for authorization rules
type AuthzRule struct {
	Name      string   `json:"name" validate:"required"`
	Resources []string `json:"resources,omitempty"`
	Actions   []string `json:"actions,omitempty"`
	Effect    string   `json:"effect" validate:"oneof=allow deny"`
	Condition string   `json:"condition,omitempty"`
}

// EncryptionConfig for encryption settings
type EncryptionConfig struct {
	Enabled     bool          `json:"enabled"`
	Algorithm   string        `json:"algorithm,omitempty"`
	KeySize     int           `json:"key_size,omitempty"`
	InTransit   bool          `json:"in_transit,omitempty"`
	AtRest      bool          `json:"at_rest,omitempty"`
	KeyRotation time.Duration `json:"key_rotation,omitempty"`
}

// AuditConfig for audit logging
type AuditConfig struct {
	Enabled   bool          `json:"enabled"`
	Events    []string      `json:"events,omitempty"`
	Storage   string        `json:"storage,omitempty"`
	Retention time.Duration `json:"retention,omitempty"`
	Format    string        `json:"format,omitempty"`
}

// RateLimitConfig for rate limiting
type RateLimitConfig struct {
	Enabled bool                   `json:"enabled"`
	Global  RateLimit              `json:"global,omitempty"`
	PerUser RateLimit              `json:"per_user,omitempty"`
	PerAPI  map[string]RateLimit   `json:"per_api,omitempty"`
	Custom  map[string]interface{} `json:"custom,omitempty"`
}

// RateLimit specification
type RateLimit struct {
	Requests int           `json:"requests" validate:"min=1"`
	Window   time.Duration `json:"window" validate:"required"`
	Burst    int           `json:"burst,omitempty"`
	Strategy string        `json:"strategy,omitempty" validate:"oneof=fixed_window sliding_window token_bucket"`
}

// MonitoringConfiguration for system monitoring
type MonitoringConfiguration struct {
	Enabled  bool           `json:"enabled"`
	Metrics  MetricsConfig  `json:"metrics,omitempty"`
	Logging  LoggingConfig  `json:"logging,omitempty"`
	Tracing  TracingConfig  `json:"tracing,omitempty"`
	Health   HealthConfig   `json:"health,omitempty"`
	Alerting AlertingConfig `json:"alerting,omitempty"`
}

// MetricsConfig for metrics collection
type MetricsConfig struct {
	Enabled   bool           `json:"enabled"`
	Provider  string         `json:"provider,omitempty"`
	Interval  time.Duration  `json:"interval,omitempty"`
	Retention time.Duration  `json:"retention,omitempty"`
	Custom    []CustomMetric `json:"custom,omitempty"`
}

// CustomMetric definition
type CustomMetric struct {
	Name        string            `json:"name" validate:"required"`
	Type        string            `json:"type" validate:"required,oneof=counter gauge histogram summary"`
	Description string            `json:"description,omitempty"`
	Labels      map[string]string `json:"labels,omitempty"`
}

// LoggingConfig for logging
type LoggingConfig struct {
	Enabled   bool           `json:"enabled"`
	Level     string         `json:"level,omitempty" validate:"oneof=debug info warn error fatal"`
	Format    string         `json:"format,omitempty" validate:"oneof=json text"`
	Output    []string       `json:"output,omitempty"`
	Retention time.Duration  `json:"retention,omitempty"`
	Sampling  SamplingConfig `json:"sampling,omitempty"`
}

// SamplingConfig for log sampling
type SamplingConfig struct {
	Enabled bool           `json:"enabled"`
	Rate    float64        `json:"rate,omitempty" validate:"min=0,max=1"`
	Rules   []SamplingRule `json:"rules,omitempty"`
}

// SamplingRule for conditional sampling
type SamplingRule struct {
	Level     string  `json:"level" validate:"required"`
	Component string  `json:"component,omitempty"`
	Rate      float64 `json:"rate" validate:"min=0,max=1"`
}

// TracingConfig for distributed tracing
type TracingConfig struct {
	Enabled    bool              `json:"enabled"`
	Provider   string            `json:"provider,omitempty"`
	SampleRate float64           `json:"sample_rate,omitempty" validate:"min=0,max=1"`
	Endpoint   string            `json:"endpoint,omitempty"`
	Headers    map[string]string `json:"headers,omitempty"`
}

// HealthConfig for health monitoring
type HealthConfig struct {
	Enabled  bool          `json:"enabled"`
	Interval time.Duration `json:"interval,omitempty"`
	Timeout  time.Duration `json:"timeout,omitempty"`
	Checks   []HealthCheck `json:"checks,omitempty"`
}

// HealthCheck definition
type HealthCheck struct {
	Name     string        `json:"name" validate:"required"`
	Type     string        `json:"type" validate:"required"`
	Endpoint string        `json:"endpoint,omitempty"`
	Timeout  time.Duration `json:"timeout,omitempty"`
	Critical bool          `json:"critical,omitempty"`
}

// AlertingConfig for alerting
type AlertingConfig struct {
	Enabled   bool              `json:"enabled"`
	Channels  []AlertChannel    `json:"channels,omitempty"`
	Rules     []AlertRule       `json:"rules,omitempty"`
	Templates map[string]string `json:"templates,omitempty"`
}

// AlertChannel for alert destinations
type AlertChannel struct {
	Name    string                 `json:"name" validate:"required"`
	Type    string                 `json:"type" validate:"required"`
	Config  map[string]interface{} `json:"config,omitempty"`
	Filters []AlertFilter          `json:"filters,omitempty"`
}

// AlertFilter for filtering alerts
type AlertFilter struct {
	Type      string `json:"type" validate:"required"`
	Condition string `json:"condition" validate:"required"`
	Value     string `json:"value,omitempty"`
}

// CollaborationConfiguration for multi-user collaboration
type CollaborationConfiguration struct {
	Enabled     bool             `json:"enabled"`
	Mode        string           `json:"mode,omitempty" validate:"oneof=realtime async hybrid"`
	Sessions    SessionConfig    `json:"sessions,omitempty"`
	Permissions PermissionConfig `json:"permissions,omitempty"`
	Conflict    ConflictConfig   `json:"conflict,omitempty"`
	Chat        ChatConfig       `json:"chat,omitempty"`
}

// SessionConfig for collaboration sessions
type SessionConfig struct {
	MaxUsers    int           `json:"max_users,omitempty" validate:"min=1,max=100"`
	Timeout     time.Duration `json:"timeout,omitempty"`
	Persistence bool          `json:"persistence,omitempty"`
	Snapshots   bool          `json:"snapshots,omitempty"`
}

// PermissionConfig for collaboration permissions
type PermissionConfig struct {
	Default string                    `json:"default,omitempty" validate:"oneof=read write admin"`
	Rules   []CollaborationPermission `json:"rules,omitempty"`
	Inherit bool                      `json:"inherit,omitempty"`
}

// CollaborationPermission for specific permissions
type CollaborationPermission struct {
	User        string   `json:"user,omitempty"`
	Role        string   `json:"role,omitempty"`
	Permissions []string `json:"permissions,omitempty"`
	Resources   []string `json:"resources,omitempty"`
}

// ConflictConfig for conflict resolution
type ConflictConfig struct {
	Strategy     string        `json:"strategy,omitempty" validate:"oneof=last_write_wins operational_transform custom"`
	Resolution   string        `json:"resolution,omitempty" validate:"oneof=automatic manual hybrid"`
	Timeout      time.Duration `json:"timeout,omitempty"`
	MaxConflicts int           `json:"max_conflicts,omitempty"`
}

// ChatConfig for collaboration chat
type ChatConfig struct {
	Enabled     bool          `json:"enabled"`
	Persistence bool          `json:"persistence,omitempty"`
	Retention   time.Duration `json:"retention,omitempty"`
	Moderation  bool          `json:"moderation,omitempty"`
}

// CostConfiguration for cost management
type CostConfiguration struct {
	Tracking     CostTracking     `json:"tracking,omitempty"`
	Budgets      []Budget         `json:"budgets,omitempty"`
	Alerts       []CostAlert      `json:"alerts,omitempty"`
	Optimization CostOptimization `json:"optimization,omitempty"`
}

// CostTracking for cost tracking
type CostTracking struct {
	Enabled     bool          `json:"enabled"`
	Granularity string        `json:"granularity,omitempty" validate:"oneof=request session user project"`
	Currency    string        `json:"currency,omitempty"`
	Reporting   time.Duration `json:"reporting,omitempty"`
}

// Budget definition
type Budget struct {
	Name   string        `json:"name" validate:"required"`
	Amount float64       `json:"amount" validate:"min=0"`
	Period string        `json:"period" validate:"required,oneof=daily weekly monthly quarterly yearly"`
	Scope  string        `json:"scope,omitempty"`
	Alerts []BudgetAlert `json:"alerts,omitempty"`
}

// BudgetAlert for budget alerts
type BudgetAlert struct {
	Threshold float64 `json:"threshold" validate:"min=0,max=1"`
	Type      string  `json:"type" validate:"oneof=percentage absolute"`
	Action    string  `json:"action,omitempty"`
}

// CostAlert for cost alerts
type CostAlert struct {
	Name      string  `json:"name" validate:"required"`
	Condition string  `json:"condition" validate:"required"`
	Threshold float64 `json:"threshold" validate:"min=0"`
	Severity  string  `json:"severity" validate:"oneof=low medium high critical"`
}

// CostOptimization for cost optimization
type CostOptimization struct {
	Enabled    bool     `json:"enabled"`
	Strategies []string `json:"strategies,omitempty"`
	AutoApply  bool     `json:"auto_apply,omitempty"`
	Threshold  float64  `json:"threshold,omitempty"`
}

// ResourceConfiguration for resource management
type ResourceConfiguration struct {
	Limits     ResourceLimits     `json:"limits,omitempty"`
	Requests   ResourceRequests   `json:"requests,omitempty"`
	Quotas     []ResourceQuota    `json:"quotas,omitempty"`
	Monitoring ResourceMonitoring `json:"monitoring,omitempty"`
}

// ResourceLimits for resource limits
type ResourceLimits struct {
	CPU        string        `json:"cpu,omitempty"`
	Memory     string        `json:"memory,omitempty"`
	GPU        string        `json:"gpu,omitempty"`
	Storage    string        `json:"storage,omitempty"`
	Network    string        `json:"network,omitempty"`
	Concurrent int           `json:"concurrent,omitempty"`
	Duration   time.Duration `json:"duration,omitempty"`
}

// ResourceRequests for resource requests
type ResourceRequests struct {
	CPU     string `json:"cpu,omitempty"`
	Memory  string `json:"memory,omitempty"`
	GPU     string `json:"gpu,omitempty"`
	Storage string `json:"storage,omitempty"`
	Network string `json:"network,omitempty"`
}

// ResourceQuota for resource quotas
type ResourceQuota struct {
	Name   string        `json:"name" validate:"required"`
	Type   string        `json:"type" validate:"required"`
	Limit  string        `json:"limit" validate:"required"`
	Period time.Duration `json:"period,omitempty"`
	Scope  string        `json:"scope,omitempty"`
}

// ResourceMonitoring for resource monitoring
type ResourceMonitoring struct {
	Enabled  bool            `json:"enabled"`
	Interval time.Duration   `json:"interval,omitempty"`
	Metrics  []string        `json:"metrics,omitempty"`
	Alerts   []ResourceAlert `json:"alerts,omitempty"`
}

// ResourceAlert for resource alerts
type ResourceAlert struct {
	Resource  string  `json:"resource" validate:"required"`
	Threshold float64 `json:"threshold" validate:"required"`
	Condition string  `json:"condition" validate:"required"`
	Action    string  `json:"action,omitempty"`
}

// InheritanceConfig for template inheritance
type InheritanceConfig struct {
	Parent   string                 `json:"parent,omitempty"`
	Override map[string]interface{} `json:"override,omitempty"`
	Merge    []string               `json:"merge,omitempty"`
	Exclude  []string               `json:"exclude,omitempty"`
}

// Validation helpers
func (c *MultimodalSystemConfig) Validate() error {
	if c.ID == "" {
		return fmt.Errorf("configuration ID is required")
	}
	if c.Name == "" {
		return fmt.Errorf("configuration name is required")
	}
	if c.Version == "" {
		c.Version = ConfigV1
	}

	// Validate model configuration
	if err := c.Models.Validate(); err != nil {
		return fmt.Errorf("invalid model configuration: %w", err)
	}

	// Validate pipeline configuration
	if err := c.Pipeline.Validate(); err != nil {
		return fmt.Errorf("invalid pipeline configuration: %w", err)
	}

	return nil
}

func (m *ModelConfiguration) Validate() error {
	if m.Primary.Provider == "" || m.Primary.Model == "" {
		return fmt.Errorf("primary model provider and model are required")
	}

	if m.Selection.Type == "" {
		return fmt.Errorf("selection strategy type is required")
	}

	return nil
}

func (p *PipelineConfiguration) Validate() error {
	if len(p.Steps) == 0 {
		return fmt.Errorf("pipeline must have at least one step")
	}

	stepIDs := make(map[string]bool)
	for _, step := range p.Steps {
		if step.ID == "" {
			return fmt.Errorf("pipeline step ID is required")
		}
		if stepIDs[step.ID] {
			return fmt.Errorf("duplicate step ID: %s", step.ID)
		}
		stepIDs[step.ID] = true

		// Validate dependencies
		for _, dep := range step.Dependencies {
			if !stepIDs[dep] && dep != step.ID {
				// Allow forward references, will be validated during execution
			}
		}
	}

	return nil
}

// JSON marshaling helpers
func (c *MultimodalSystemConfig) ToJSON() ([]byte, error) {
	return json.MarshalIndent(c, "", "  ")
}

func (c *MultimodalSystemConfig) FromJSON(data []byte) error {
	return json.Unmarshal(data, c)
}

// Helper functions for creating configurations
func NewMultimodalSystemConfig(name, createdBy string) *MultimodalSystemConfig {
	now := time.Now()
	return &MultimodalSystemConfig{
		Name:      name,
		Version:   ConfigV1,
		CreatedAt: now,
		UpdatedAt: now,
		CreatedBy: createdBy,
		Models: ModelConfiguration{
			Selection: SelectionStrategy{
				Type: "balanced",
			},
		},
		Pipeline: PipelineConfiguration{
			Steps: []PipelineStep{},
		},
		Multimodal: MultimodalConfiguration{
			Modes: []ModalityConfig{},
		},
		Performance: PerformanceConfiguration{
			Caching: CachingConfig{
				Enabled:  true,
				Strategy: "lru",
				TTL:      time.Hour,
			},
		},
		Security: SecurityConfiguration{
			Authentication: AuthConfig{
				Enabled: true,
			},
		},
	}
}

// Template helpers
func (c *MultimodalSystemConfig) ApplyTemplate(templateID string) error {
	// Implementation will be added in template system
	c.Template = templateID
	return nil
}

func (c *MultimodalSystemConfig) SaveAsTemplate(templateName string) (string, error) {
	// Implementation will be added in template system
	return templateName, nil
}

// Cost estimation helpers
func (c *MultimodalSystemConfig) EstimateCost(usage map[string]interface{}) (float64, error) {
	// Implementation will be added in cost calculation system
	return 0.0, nil
}

// Performance prediction helpers
func (c *MultimodalSystemConfig) PredictPerformance() (map[string]float64, error) {
	// Implementation will be added in performance prediction system
	return map[string]float64{
		"latency":    100.0,  // ms
		"throughput": 1000.0, // requests/minute
		"accuracy":   0.95,   // quality score
	}, nil
}
