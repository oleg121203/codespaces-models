package pipeline

import (
	"context"
	"fmt"
	"sync"
	"time"

	"github.com/google/uuid"
)

// Orchestrator manages pipeline execution and coordination
type Orchestrator struct {
	executor  *Executor
	scheduler *Scheduler
	validator *Validator
	registry  *PipelineRegistry
	eventBus  *EventBus
	metrics   *MetricsCollector

	// Runtime state
	activePipelines map[string]*PipelineExecution
	mutex           sync.RWMutex

	// Configuration
	config *OrchestratorConfig
}

// OrchestratorConfig contains orchestrator configuration
type OrchestratorConfig struct {
	MaxConcurrentPipelines int            `json:"max_concurrent_pipelines"`
	DefaultTimeout         time.Duration  `json:"default_timeout"`
	RetryPolicy            RetryPolicy    `json:"retry_policy"`
	MetricsEnabled         bool           `json:"metrics_enabled"`
	EventsEnabled          bool           `json:"events_enabled"`
	ResourceLimits         ResourceLimits `json:"resource_limits"`
}

// ResourceLimits defines resource constraints for pipeline execution
type ResourceLimits struct {
	MaxMemoryPerPipeline string        `json:"max_memory_per_pipeline"`
	MaxCPUPerPipeline    string        `json:"max_cpu_per_pipeline"`
	MaxDurationPerStep   time.Duration `json:"max_duration_per_step"`
	MaxStepsPerPipeline  int           `json:"max_steps_per_pipeline"`
}

// Pipeline represents a complete pipeline definition
type Pipeline struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	Version     string    `json:"version"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
	CreatedBy   string    `json:"created_by"`
	Tags        []string  `json:"tags"`

	// Pipeline definition
	Steps         []PipelineStep        `json:"steps"`
	Dependencies  []StepDependency      `json:"dependencies"`
	Variables     []PipelineVariable    `json:"variables"`
	Configuration PipelineConfiguration `json:"configuration"`

	// Execution settings
	Triggers []PipelineTrigger `json:"triggers"`
	Schedule *PipelineSchedule `json:"schedule,omitempty"`
	Retry    RetryPolicy       `json:"retry"`
	Timeout  time.Duration     `json:"timeout"`

	// Metadata
	Status   PipelineStatus         `json:"status"`
	Metadata map[string]interface{} `json:"metadata,omitempty"`
}

// PipelineStep represents a single step in the pipeline
type PipelineStep struct {
	ID          string   `json:"id"`
	Name        string   `json:"name"`
	Type        StepType `json:"type"`
	Description string   `json:"description,omitempty"`

	// Step configuration
	Config  map[string]interface{} `json:"config"`
	Inputs  []StepInput            `json:"inputs"`
	Outputs []StepOutput           `json:"outputs"`

	// Execution settings
	Dependencies []string       `json:"dependencies"`
	Condition    *StepCondition `json:"condition,omitempty"`
	Retry        *RetryPolicy   `json:"retry,omitempty"`
	Timeout      time.Duration  `json:"timeout,omitempty"`

	// Runtime settings
	Parallel     bool `json:"parallel"`
	Optional     bool `json:"optional"`
	CacheEnabled bool `json:"cache_enabled"`

	// Resource requirements
	Resources *StepResources `json:"resources,omitempty"`
}

// StepType defines the type of pipeline step
type StepType string

const (
	StepTypeModelInference StepType = "model_inference"
	StepTypeDataTransform  StepType = "data_transform"
	StepTypeValidation     StepType = "validation"
	StepTypeAggregation    StepType = "aggregation"
	StepTypeCustom         StepType = "custom"
	StepTypeConditional    StepType = "conditional"
	StepTypeLoop           StepType = "loop"
	StepTypeParallel       StepType = "parallel"
	StepTypeWebhook        StepType = "webhook"
	StepTypeDelay          StepType = "delay"
)

// StepDependency defines dependencies between steps
type StepDependency struct {
	StepID       string         `json:"step_id"`
	DependsOn    []string       `json:"depends_on"`
	Type         DependencyType `json:"type"`
	Condition    string         `json:"condition,omitempty"`
	WaitStrategy WaitStrategy   `json:"wait_strategy"`
}

// DependencyType defines the type of dependency
type DependencyType string

const (
	DependencyTypeSuccess     DependencyType = "success"
	DependencyTypeCompletion  DependencyType = "completion"
	DependencyTypeFailure     DependencyType = "failure"
	DependencyTypeConditional DependencyType = "conditional"
)

// WaitStrategy defines how to wait for dependencies
type WaitStrategy struct {
	Type    string        `json:"type"` // all, any, majority
	Timeout time.Duration `json:"timeout"`
}

// StepInput defines input for a pipeline step
type StepInput struct {
	Name       string           `json:"name"`
	Type       string           `json:"type"`
	Source     string           `json:"source"` // step_id.output_name or variable_name
	Required   bool             `json:"required"`
	Default    interface{}      `json:"default,omitempty"`
	Validation *InputValidation `json:"validation,omitempty"`
}

// StepOutput defines output from a pipeline step
type StepOutput struct {
	Name        string                 `json:"name"`
	Type        string                 `json:"type"`
	Description string                 `json:"description,omitempty"`
	Schema      map[string]interface{} `json:"schema,omitempty"`
}

// StepCondition defines when a step should execute
type StepCondition struct {
	Expression string                 `json:"expression"`
	Variables  map[string]interface{} `json:"variables,omitempty"`
}

// StepResources defines resource requirements for a step
type StepResources struct {
	CPU    string `json:"cpu,omitempty"`
	Memory string `json:"memory,omitempty"`
	GPU    string `json:"gpu,omitempty"`
	Disk   string `json:"disk,omitempty"`
}

// InputValidation defines validation rules for step inputs
type InputValidation struct {
	Schema      map[string]interface{} `json:"schema,omitempty"`
	Rules       []ValidationRule       `json:"rules,omitempty"`
	CustomRules []string               `json:"custom_rules,omitempty"`
}

// ValidationRule defines a validation rule
type ValidationRule struct {
	Type      string      `json:"type"`
	Parameter interface{} `json:"parameter,omitempty"`
	Message   string      `json:"message,omitempty"`
}

// PipelineVariable defines a pipeline variable
type PipelineVariable struct {
	Name        string      `json:"name"`
	Type        string      `json:"type"`
	Description string      `json:"description,omitempty"`
	Default     interface{} `json:"default,omitempty"`
	Required    bool        `json:"required"`
	Scope       string      `json:"scope"` // pipeline, step, global
}

// PipelineConfiguration contains pipeline-level configuration
type PipelineConfiguration struct {
	ConcurrencyLimit int                    `json:"concurrency_limit"`
	ErrorPolicy      ErrorPolicy            `json:"error_policy"`
	Monitoring       MonitoringConfig       `json:"monitoring"`
	Security         SecurityConfig         `json:"security"`
	Optimization     OptimizationConfig     `json:"optimization"`
	Custom           map[string]interface{} `json:"custom,omitempty"`
}

// ErrorPolicy defines how to handle errors
type ErrorPolicy struct {
	Mode        string          `json:"mode"` // fail_fast, continue, circuit_breaker
	MaxErrors   int             `json:"max_errors"`
	RetryPolicy RetryPolicy     `json:"retry_policy"`
	Fallback    *FallbackConfig `json:"fallback,omitempty"`
}

// FallbackConfig defines fallback behavior
type FallbackConfig struct {
	Enabled  bool                   `json:"enabled"`
	Strategy string                 `json:"strategy"` // default_values, alternative_pipeline, skip
	Config   map[string]interface{} `json:"config,omitempty"`
}

// MonitoringConfig defines monitoring settings
type MonitoringConfig struct {
	Enabled         bool          `json:"enabled"`
	MetricsInterval time.Duration `json:"metrics_interval"`
	LogLevel        string        `json:"log_level"`
	TraceEnabled    bool          `json:"trace_enabled"`
	AlertsEnabled   bool          `json:"alerts_enabled"`
}

// SecurityConfig defines security settings
type SecurityConfig struct {
	RequireAuth    bool     `json:"require_auth"`
	AllowedUsers   []string `json:"allowed_users,omitempty"`
	DataEncryption bool     `json:"data_encryption"`
	AuditEnabled   bool     `json:"audit_enabled"`
}

// OptimizationConfig defines optimization settings
type OptimizationConfig struct {
	CacheEnabled      bool `json:"cache_enabled"`
	ParallelExecution bool `json:"parallel_execution"`
	ResourcePooling   bool `json:"resource_pooling"`
	BatchProcessing   bool `json:"batch_processing"`
	PreloadData       bool `json:"preload_data"`
}

// PipelineTrigger defines when a pipeline should be triggered
type PipelineTrigger struct {
	ID        string                 `json:"id"`
	Type      TriggerType            `json:"type"`
	Config    map[string]interface{} `json:"config"`
	Enabled   bool                   `json:"enabled"`
	Condition string                 `json:"condition,omitempty"`
}

// TriggerType defines the type of trigger
type TriggerType string

const (
	TriggerTypeManual    TriggerType = "manual"
	TriggerTypeSchedule  TriggerType = "schedule"
	TriggerTypeWebhook   TriggerType = "webhook"
	TriggerTypeEvent     TriggerType = "event"
	TriggerTypeFileWatch TriggerType = "file_watch"
	TriggerTypeAPI       TriggerType = "api"
)

// PipelineSchedule defines schedule-based execution
type PipelineSchedule struct {
	Enabled   bool      `json:"enabled"`
	CronExpr  string    `json:"cron_expression"`
	Timezone  string    `json:"timezone"`
	StartDate time.Time `json:"start_date,omitempty"`
	EndDate   time.Time `json:"end_date,omitempty"`
	MaxRuns   int       `json:"max_runs,omitempty"`
}

// RetryPolicy defines retry behavior
type RetryPolicy struct {
	MaxRetries    int           `json:"max_retries"`
	InitialDelay  time.Duration `json:"initial_delay"`
	MaxDelay      time.Duration `json:"max_delay"`
	BackoffFactor float64       `json:"backoff_factor"`
	RetryOn       []string      `json:"retry_on"` // error types to retry on
}

// PipelineStatus represents the status of a pipeline
type PipelineStatus string

const (
	PipelineStatusDraft      PipelineStatus = "draft"
	PipelineStatusActive     PipelineStatus = "active"
	PipelineStatusInactive   PipelineStatus = "inactive"
	PipelineStatusDeprecated PipelineStatus = "deprecated"
)

// PipelineExecution represents a running pipeline instance
type PipelineExecution struct {
	ID         string          `json:"id"`
	PipelineID string          `json:"pipeline_id"`
	Status     ExecutionStatus `json:"status"`
	StartTime  time.Time       `json:"start_time"`
	EndTime    *time.Time      `json:"end_time,omitempty"`
	Duration   time.Duration   `json:"duration"`

	// Execution context
	Context   ExecutionContext       `json:"context"`
	Variables map[string]interface{} `json:"variables"`

	// Step executions
	Steps map[string]*StepExecution `json:"steps"`

	// Results and metrics
	Results ExecutionResults `json:"results"`
	Metrics ExecutionMetrics `json:"metrics"`
	Logs    []ExecutionLog   `json:"logs,omitempty"`

	// Error handling
	Error   *ExecutionError `json:"error,omitempty"`
	Retries int             `json:"retries"`
}

// ExecutionStatus represents the status of an execution
type ExecutionStatus string

const (
	ExecutionStatusPending   ExecutionStatus = "pending"
	ExecutionStatusRunning   ExecutionStatus = "running"
	ExecutionStatusCompleted ExecutionStatus = "completed"
	ExecutionStatusFailed    ExecutionStatus = "failed"
	ExecutionStatusCancelled ExecutionStatus = "cancelled"
	ExecutionStatusTimeout   ExecutionStatus = "timeout"
)

// ExecutionContext contains execution context information
type ExecutionContext struct {
	UserID      string                 `json:"user_id"`
	SessionID   string                 `json:"session_id"`
	RequestID   string                 `json:"request_id"`
	Trigger     string                 `json:"trigger"`
	Environment string                 `json:"environment"`
	Metadata    map[string]interface{} `json:"metadata,omitempty"`
}

// StepExecution represents a running step instance
type StepExecution struct {
	ID        string          `json:"id"`
	StepID    string          `json:"step_id"`
	Status    ExecutionStatus `json:"status"`
	StartTime time.Time       `json:"start_time"`
	EndTime   *time.Time      `json:"end_time,omitempty"`
	Duration  time.Duration   `json:"duration"`

	// Step data
	Inputs  map[string]interface{} `json:"inputs"`
	Outputs map[string]interface{} `json:"outputs"`

	// Execution details
	Retries int             `json:"retries"`
	Error   *ExecutionError `json:"error,omitempty"`
	Metrics StepMetrics     `json:"metrics"`
	Logs    []ExecutionLog  `json:"logs,omitempty"`
}

// ExecutionResults contains the results of pipeline execution
type ExecutionResults struct {
	Success   bool                   `json:"success"`
	Outputs   map[string]interface{} `json:"outputs"`
	Summary   ExecutionSummary       `json:"summary"`
	Artifacts []ExecutionArtifact    `json:"artifacts,omitempty"`
}

// ExecutionSummary provides a summary of execution
type ExecutionSummary struct {
	TotalSteps     int     `json:"total_steps"`
	CompletedSteps int     `json:"completed_steps"`
	FailedSteps    int     `json:"failed_steps"`
	SkippedSteps   int     `json:"skipped_steps"`
	SuccessRate    float64 `json:"success_rate"`
}

// ExecutionArtifact represents an artifact produced during execution
type ExecutionArtifact struct {
	ID        string                 `json:"id"`
	Name      string                 `json:"name"`
	Type      string                 `json:"type"`
	Path      string                 `json:"path"`
	Size      int64                  `json:"size"`
	CreatedAt time.Time              `json:"created_at"`
	Metadata  map[string]interface{} `json:"metadata,omitempty"`
}

// ExecutionMetrics contains execution metrics
type ExecutionMetrics struct {
	Duration      time.Duration          `json:"duration"`
	CPUUsage      float64                `json:"cpu_usage"`
	MemoryUsage   int64                  `json:"memory_usage"`
	NetworkIO     int64                  `json:"network_io"`
	DiskIO        int64                  `json:"disk_io"`
	Cost          float64                `json:"cost"`
	CustomMetrics map[string]interface{} `json:"custom_metrics,omitempty"`
}

// StepMetrics contains step-level metrics
type StepMetrics struct {
	Duration       time.Duration          `json:"duration"`
	InputSize      int64                  `json:"input_size"`
	OutputSize     int64                  `json:"output_size"`
	ProcessingTime time.Duration          `json:"processing_time"`
	QueueTime      time.Duration          `json:"queue_time"`
	CustomMetrics  map[string]interface{} `json:"custom_metrics,omitempty"`
}

// ExecutionLog represents a log entry during execution
type ExecutionLog struct {
	Timestamp time.Time              `json:"timestamp"`
	Level     string                 `json:"level"`
	StepID    string                 `json:"step_id,omitempty"`
	Message   string                 `json:"message"`
	Data      map[string]interface{} `json:"data,omitempty"`
}

// ExecutionError represents an error during execution
type ExecutionError struct {
	Code      string                 `json:"code"`
	Message   string                 `json:"message"`
	StepID    string                 `json:"step_id,omitempty"`
	Type      string                 `json:"type"`
	Details   map[string]interface{} `json:"details,omitempty"`
	Timestamp time.Time              `json:"timestamp"`
	Retryable bool                   `json:"retryable"`
}

// NewOrchestrator creates a new pipeline orchestrator
func NewOrchestrator(config *OrchestratorConfig) *Orchestrator {
	if config == nil {
		config = &OrchestratorConfig{
			MaxConcurrentPipelines: 10,
			DefaultTimeout:         30 * time.Minute,
			MetricsEnabled:         true,
			EventsEnabled:          true,
			RetryPolicy: RetryPolicy{
				MaxRetries:    3,
				InitialDelay:  time.Second,
				MaxDelay:      time.Minute,
				BackoffFactor: 2.0,
			},
		}
	}

	orchestrator := &Orchestrator{
		config:          config,
		activePipelines: make(map[string]*PipelineExecution),
		eventBus:        NewEventBus(),
		metrics:         NewMetricsCollector(),
	}

	// Initialize components
	orchestrator.executor = NewExecutor(orchestrator)

	// Initialize scheduler with default policy
	defaultPolicy := SchedulingPolicy{
		MaxConcurrent:   10,
		DefaultPriority: 5,
		TimeoutDuration: time.Hour,
		WorkerConfig: WorkerConfig{
			MinWorkers:  2,
			MaxWorkers:  10,
			IdleTimeout: time.Minute * 5,
		},
	}
	orchestrator.scheduler = NewScheduler(orchestrator, defaultPolicy)
	orchestrator.validator = NewValidator()

	// Initialize registry with file storage
	storage := &FileRegistryStorage{basePath: "./registry"}
	orchestrator.registry = NewPipelineRegistry(storage, orchestrator.eventBus)

	return orchestrator
}

// ExecutePipeline executes a pipeline
func (o *Orchestrator) ExecutePipeline(ctx context.Context, pipelineID string, variables map[string]interface{}) (*PipelineExecution, error) {
	// Check concurrency limit
	o.mutex.RLock()
	if len(o.activePipelines) >= o.config.MaxConcurrentPipelines {
		o.mutex.RUnlock()
		return nil, fmt.Errorf("maximum concurrent pipelines reached: %d", o.config.MaxConcurrentPipelines)
	}
	o.mutex.RUnlock()

	// Get pipeline definition (placeholder - real implementation would load from registry)
	var pipeline *Pipeline
	if pipelineID == "" {
		return nil, fmt.Errorf("pipeline ID is required")
	}

	// For now, create a dummy pipeline
	pipeline = &Pipeline{
		ID:    pipelineID,
		Name:  "Sample Pipeline",
		Steps: []PipelineStep{},
		Configuration: PipelineConfiguration{
			ErrorPolicy: ErrorPolicy{Mode: "fail_fast"},
		},
	}

	// Validate pipeline
	validationResult := o.validator.ValidatePipeline(pipeline)
	if !validationResult.Valid {
		return nil, fmt.Errorf("pipeline validation failed: %v", validationResult.Errors)
	}

	// Create execution
	execution := &PipelineExecution{
		ID:         uuid.New().String(),
		PipelineID: pipelineID,
		Status:     ExecutionStatusPending,
		StartTime:  time.Now(),
		Context: ExecutionContext{
			RequestID:   uuid.New().String(),
			Trigger:     "manual",
			Environment: "default",
		},
		Variables: variables,
		Steps:     make(map[string]*StepExecution),
		Logs:      make([]ExecutionLog, 0),
	}

	// Register execution
	o.mutex.Lock()
	o.activePipelines[execution.ID] = execution
	o.mutex.Unlock()

	// Emit start event
	if o.config.EventsEnabled {
		o.eventBus.Publish(PipelineEvent{
			Type:        "pipeline.execution.started",
			ExecutionID: execution.ID,
			PipelineID:  pipelineID,
			Timestamp:   time.Now(),
		})
	}

	// Execute pipeline asynchronously
	go func() {
		defer func() {
			// Cleanup
			o.mutex.Lock()
			delete(o.activePipelines, execution.ID)
			o.mutex.Unlock()
		}()

		err := o.executor.Execute(ctx, pipeline, execution)
		if err != nil {
			execution.Status = ExecutionStatusFailed
			execution.Error = &ExecutionError{
				Code:      "EXECUTION_FAILED",
				Message:   err.Error(),
				Type:      "execution_error",
				Timestamp: time.Now(),
				Retryable: true,
			}
		} else {
			execution.Status = ExecutionStatusCompleted
		}

		// Set end time and duration
		now := time.Now()
		execution.EndTime = &now
		execution.Duration = now.Sub(execution.StartTime)

		// Emit completion event
		if o.config.EventsEnabled {
			o.eventBus.Publish(PipelineEvent{
				Type:        "pipeline.execution.completed",
				ExecutionID: execution.ID,
				PipelineID:  pipelineID,
				Status:      string(execution.Status),
				Timestamp:   now,
			})
		}
	}()

	return execution, nil
}

// GetExecution retrieves a pipeline execution
func (o *Orchestrator) GetExecution(executionID string) (*PipelineExecution, error) {
	o.mutex.RLock()
	defer o.mutex.RUnlock()

	execution, exists := o.activePipelines[executionID]
	if !exists {
		return nil, fmt.Errorf("execution not found: %s", executionID)
	}

	return execution, nil
}

// CancelExecution cancels a running pipeline execution
func (o *Orchestrator) CancelExecution(executionID string) error {
	o.mutex.RLock()
	execution, exists := o.activePipelines[executionID]
	o.mutex.RUnlock()

	if !exists {
		return fmt.Errorf("execution not found: %s", executionID)
	}

	if execution.Status != ExecutionStatusRunning && execution.Status != ExecutionStatusPending {
		return fmt.Errorf("execution cannot be cancelled: status is %s", execution.Status)
	}

	// Cancel execution
	execution.Status = ExecutionStatusCancelled

	// Emit cancellation event
	if o.config.EventsEnabled {
		o.eventBus.Publish(PipelineEvent{
			Type:        "pipeline.execution.cancelled",
			ExecutionID: executionID,
			PipelineID:  execution.PipelineID,
			Timestamp:   time.Now(),
		})
	}

	return nil
}

// ListActiveExecutions returns all active executions
func (o *Orchestrator) ListActiveExecutions() []*PipelineExecution {
	o.mutex.RLock()
	defer o.mutex.RUnlock()

	executions := make([]*PipelineExecution, 0, len(o.activePipelines))
	for _, execution := range o.activePipelines {
		executions = append(executions, execution)
	}

	return executions
}

// GetMetrics returns orchestrator metrics
func (o *Orchestrator) GetMetrics() *OrchestratorMetrics {
	o.mutex.RLock()
	defer o.mutex.RUnlock()

	return &OrchestratorMetrics{
		ActivePipelines:      len(o.activePipelines),
		TotalExecutions:      o.metrics.TotalExecutions,
		SuccessfulExecutions: o.metrics.SuccessfulExecutions,
		FailedExecutions:     o.metrics.FailedExecutions,
		AverageExecutionTime: o.metrics.AverageExecutionTime,
	}
}

// OrchestratorMetrics contains orchestrator metrics
type OrchestratorMetrics struct {
	ActivePipelines      int           `json:"active_pipelines"`
	TotalExecutions      int64         `json:"total_executions"`
	SuccessfulExecutions int64         `json:"successful_executions"`
	FailedExecutions     int64         `json:"failed_executions"`
	AverageExecutionTime time.Duration `json:"average_execution_time"`
}

// PipelineEvent represents a pipeline event
type PipelineEvent struct {
	Type        string                 `json:"type"`
	ExecutionID string                 `json:"execution_id"`
	PipelineID  string                 `json:"pipeline_id"`
	StepID      string                 `json:"step_id,omitempty"`
	Status      string                 `json:"status,omitempty"`
	Timestamp   time.Time              `json:"timestamp"`
	Data        map[string]interface{} `json:"data,omitempty"`
}

// EventBus handles event publishing and subscription
type EventBus struct {
	subscribers map[string][]chan PipelineEvent
	mutex       sync.RWMutex
}

// NewEventBus creates a new event bus
func NewEventBus() *EventBus {
	return &EventBus{
		subscribers: make(map[string][]chan PipelineEvent),
	}
}

// Publish publishes an event
func (eb *EventBus) Publish(event PipelineEvent) {
	eb.mutex.RLock()
	defer eb.mutex.RUnlock()

	subscribers, exists := eb.subscribers[event.Type]
	if !exists {
		return
	}

	// Send to all subscribers (non-blocking)
	for _, ch := range subscribers {
		select {
		case ch <- event:
		default:
			// Skip if channel is full
		}
	}
}

// Subscribe subscribes to events of a specific type
func (eb *EventBus) Subscribe(eventType string) <-chan PipelineEvent {
	eb.mutex.Lock()
	defer eb.mutex.Unlock()

	ch := make(chan PipelineEvent, 100) // Buffered channel
	eb.subscribers[eventType] = append(eb.subscribers[eventType], ch)

	return ch
}

// MetricsCollector collects and manages metrics
type MetricsCollector struct {
	TotalExecutions      int64
	SuccessfulExecutions int64
	FailedExecutions     int64
	AverageExecutionTime time.Duration
	mutex                sync.RWMutex
}

// NewMetricsCollector creates a new metrics collector
func NewMetricsCollector() *MetricsCollector {
	return &MetricsCollector{}
}

// RecordExecution records an execution completion
func (mc *MetricsCollector) RecordExecution(execution *PipelineExecution) {
	mc.mutex.Lock()
	defer mc.mutex.Unlock()

	mc.TotalExecutions++

	if execution.Status == ExecutionStatusCompleted {
		mc.SuccessfulExecutions++
	} else if execution.Status == ExecutionStatusFailed {
		mc.FailedExecutions++
	}

	// Update average execution time
	if mc.TotalExecutions > 1 {
		mc.AverageExecutionTime = time.Duration(
			(int64(mc.AverageExecutionTime)*(mc.TotalExecutions-1) + int64(execution.Duration)) / mc.TotalExecutions,
		)
	} else {
		mc.AverageExecutionTime = execution.Duration
	}
}

// Shutdown gracefully shuts down the orchestrator
func (o *Orchestrator) Shutdown(ctx context.Context) error {
	// Wait for active pipelines to complete or timeout
	ticker := time.NewTicker(time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			// Force cancel all active executions
			o.mutex.RLock()
			for executionID := range o.activePipelines {
				o.CancelExecution(executionID)
			}
			o.mutex.RUnlock()
			return ctx.Err()
		case <-ticker.C:
			o.mutex.RLock()
			activeCount := len(o.activePipelines)
			o.mutex.RUnlock()

			if activeCount == 0 {
				return nil
			}
		}
	}
}
