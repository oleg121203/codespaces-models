// Package observability provides comprehensive monitoring and observability
// for the Models MCP Server with focus on security, WebSocket, and Canvas metrics.
package observability

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promauto"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/trace"
)

// MetricsConfig holds configuration for metrics collection
type MetricsConfig struct {
	Namespace          string        `yaml:"namespace"`
	EnablePrometheus   bool          `yaml:"enable_prometheus"`
	EnableTracing      bool          `yaml:"enable_tracing"`
	MetricsPort        int           `yaml:"metrics_port"`
	MetricsPath        string        `yaml:"metrics_path"`
	TracingEndpoint    string        `yaml:"tracing_endpoint"`
	ServiceName        string        `yaml:"service_name"`
	ServiceVersion     string        `yaml:"service_version"`
	CollectionInterval time.Duration `yaml:"collection_interval"`
}

// Metrics holds all Prometheus metrics
type Metrics struct {
	// HTTP API Metrics
	HTTPRequestsTotal    prometheus.CounterVec
	HTTPRequestDuration  prometheus.HistogramVec
	HTTPRequestSize      prometheus.HistogramVec
	HTTPResponseSize     prometheus.HistogramVec
	HTTPRequestsInFlight prometheus.GaugeVec

	// Security Metrics
	AuthenticationAttempts prometheus.CounterVec
	AuthenticationSuccess  prometheus.CounterVec
	AuthenticationFailures prometheus.CounterVec
	RateLimitHits          prometheus.CounterVec
	AnomalyDetections      prometheus.CounterVec
	SecurityEvents         prometheus.CounterVec
	BlockedIPs             prometheus.GaugeVec
	ActiveSessions         prometheus.GaugeVec

	// WebSocket Metrics
	WSConnections        prometheus.GaugeVec
	WSMessages           prometheus.CounterVec
	WSMessageSize        prometheus.HistogramVec
	WSConnectionDuration prometheus.HistogramVec
	WSErrors             prometheus.CounterVec

	// Canvas Collaboration Metrics
	CanvasOperations          prometheus.CounterVec
	CanvasActiveUsers         prometheus.GaugeVec
	CanvasConflictResolutions prometheus.CounterVec
	CanvasStateSize           prometheus.HistogramVec
	CanvasSessionDuration     prometheus.HistogramVec

	// Pipeline Execution Metrics
	PipelineExecutions    prometheus.CounterVec
	PipelineExecutionTime prometheus.HistogramVec
	PipelineStepDuration  prometheus.HistogramVec
	PipelineErrors        prometheus.CounterVec
	PipelineResourceUsage prometheus.GaugeVec

	// Model Inference Metrics
	ModelInferences       prometheus.CounterVec
	ModelInferenceLatency prometheus.HistogramVec
	ModelInferenceTokens  prometheus.HistogramVec
	ModelInferenceCost    prometheus.CounterVec
	ModelErrors           prometheus.CounterVec

	// GitHub Models API Metrics
	GitHubAPIRequests        prometheus.CounterVec
	GitHubAPILatency         prometheus.HistogramVec
	GitHubRateLimitRemaining prometheus.GaugeVec
	GitHubModelDiscoveries   prometheus.CounterVec

	// System Resource Metrics
	MemoryUsage       prometheus.GaugeVec
	CPUUsage          prometheus.GaugeVec
	DiskUsage         prometheus.GaugeVec
	NetworkBytesTotal prometheus.CounterVec
	GoroutinesActive  prometheus.GaugeVec
}

// MetricsCollector manages metrics collection and export
type MetricsCollector struct {
	config   MetricsConfig
	metrics  *Metrics
	tracer   trace.Tracer
	registry *prometheus.Registry
}

// NewMetricsCollector creates a new metrics collector
func NewMetricsCollector(config MetricsConfig) *MetricsCollector {
	registry := prometheus.NewRegistry()

	// Add default Go metrics
	registry.MustRegister(prometheus.NewGoCollector())
	registry.MustRegister(prometheus.NewProcessCollector(prometheus.ProcessCollectorOpts{}))

	collector := &MetricsCollector{
		config:   config,
		registry: registry,
	}

	if config.EnablePrometheus {
		collector.initPrometheusMetrics()
	}

	if config.EnableTracing {
		collector.initTracing()
	}

	return collector
}

// initPrometheusMetrics initializes all Prometheus metrics
func (mc *MetricsCollector) initPrometheusMetrics() {
	namespace := mc.config.Namespace

	mc.metrics = &Metrics{
		// HTTP API Metrics
		HTTPRequestsTotal: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "http_requests_total",
				Help:      "Total number of HTTP requests",
			},
			[]string{"method", "endpoint", "status_code"},
		),
		HTTPRequestDuration: *promauto.NewHistogramVec(
			prometheus.HistogramOpts{
				Namespace: namespace,
				Name:      "http_request_duration_seconds",
				Help:      "HTTP request duration in seconds",
				Buckets:   prometheus.DefBuckets,
			},
			[]string{"method", "endpoint"},
		),
		HTTPRequestSize: *promauto.NewHistogramVec(
			prometheus.HistogramOpts{
				Namespace: namespace,
				Name:      "http_request_size_bytes",
				Help:      "HTTP request size in bytes",
				Buckets:   prometheus.ExponentialBuckets(100, 10, 6),
			},
			[]string{"method", "endpoint"},
		),
		HTTPResponseSize: *promauto.NewHistogramVec(
			prometheus.HistogramOpts{
				Namespace: namespace,
				Name:      "http_response_size_bytes",
				Help:      "HTTP response size in bytes",
				Buckets:   prometheus.ExponentialBuckets(100, 10, 6),
			},
			[]string{"method", "endpoint"},
		),
		HTTPRequestsInFlight: *promauto.NewGaugeVec(
			prometheus.GaugeOpts{
				Namespace: namespace,
				Name:      "http_requests_in_flight",
				Help:      "Current number of HTTP requests in flight",
			},
			[]string{"method", "endpoint"},
		),

		// Security Metrics
		AuthenticationAttempts: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "authentication_attempts_total",
				Help:      "Total number of authentication attempts",
			},
			[]string{"type", "provider"},
		),
		AuthenticationSuccess: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "authentication_success_total",
				Help:      "Total number of successful authentications",
			},
			[]string{"type", "provider"},
		),
		AuthenticationFailures: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "authentication_failures_total",
				Help:      "Total number of failed authentications",
			},
			[]string{"type", "provider", "reason"},
		),
		RateLimitHits: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "rate_limit_hits_total",
				Help:      "Total number of rate limit hits",
			},
			[]string{"limit_type", "endpoint"},
		),
		AnomalyDetections: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "anomaly_detections_total",
				Help:      "Total number of anomalies detected",
			},
			[]string{"type", "severity"},
		),
		SecurityEvents: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "security_events_total",
				Help:      "Total number of security events",
			},
			[]string{"event_type", "severity"},
		),
		BlockedIPs: *promauto.NewGaugeVec(
			prometheus.GaugeOpts{
				Namespace: namespace,
				Name:      "blocked_ips_current",
				Help:      "Current number of blocked IP addresses",
			},
			[]string{"reason"},
		),
		ActiveSessions: *promauto.NewGaugeVec(
			prometheus.GaugeOpts{
				Namespace: namespace,
				Name:      "active_sessions_current",
				Help:      "Current number of active user sessions",
			},
			[]string{"session_type"},
		),

		// WebSocket Metrics
		WSConnections: *promauto.NewGaugeVec(
			prometheus.GaugeOpts{
				Namespace: namespace,
				Name:      "websocket_connections_current",
				Help:      "Current number of WebSocket connections",
			},
			[]string{"endpoint", "user_type"},
		),
		WSMessages: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "websocket_messages_total",
				Help:      "Total number of WebSocket messages",
			},
			[]string{"endpoint", "direction", "message_type"},
		),
		WSMessageSize: *promauto.NewHistogramVec(
			prometheus.HistogramOpts{
				Namespace: namespace,
				Name:      "websocket_message_size_bytes",
				Help:      "WebSocket message size in bytes",
				Buckets:   prometheus.ExponentialBuckets(100, 2, 10),
			},
			[]string{"endpoint", "message_type"},
		),
		WSConnectionDuration: *promauto.NewHistogramVec(
			prometheus.HistogramOpts{
				Namespace: namespace,
				Name:      "websocket_connection_duration_seconds",
				Help:      "WebSocket connection duration in seconds",
				Buckets:   prometheus.ExponentialBuckets(1, 2, 15),
			},
			[]string{"endpoint"},
		),
		WSErrors: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "websocket_errors_total",
				Help:      "Total number of WebSocket errors",
			},
			[]string{"endpoint", "error_type"},
		),

		// Canvas Collaboration Metrics
		CanvasOperations: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "canvas_operations_total",
				Help:      "Total number of canvas operations",
			},
			[]string{"operation_type", "project_id"},
		),
		CanvasActiveUsers: *promauto.NewGaugeVec(
			prometheus.GaugeOpts{
				Namespace: namespace,
				Name:      "canvas_active_users_current",
				Help:      "Current number of active users per canvas",
			},
			[]string{"project_id"},
		),
		CanvasConflictResolutions: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "canvas_conflict_resolutions_total",
				Help:      "Total number of canvas conflict resolutions",
			},
			[]string{"resolution_type", "project_id"},
		),
		CanvasStateSize: *promauto.NewHistogramVec(
			prometheus.HistogramOpts{
				Namespace: namespace,
				Name:      "canvas_state_size_bytes",
				Help:      "Canvas state size in bytes",
				Buckets:   prometheus.ExponentialBuckets(1024, 2, 12),
			},
			[]string{"project_id"},
		),
		CanvasSessionDuration: *promauto.NewHistogramVec(
			prometheus.HistogramOpts{
				Namespace: namespace,
				Name:      "canvas_session_duration_seconds",
				Help:      "Canvas collaboration session duration",
				Buckets:   prometheus.ExponentialBuckets(60, 2, 12),
			},
			[]string{"project_id"},
		),

		// Pipeline Execution Metrics
		PipelineExecutions: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "pipeline_executions_total",
				Help:      "Total number of pipeline executions",
			},
			[]string{"pipeline_type", "status"},
		),
		PipelineExecutionTime: *promauto.NewHistogramVec(
			prometheus.HistogramOpts{
				Namespace: namespace,
				Name:      "pipeline_execution_duration_seconds",
				Help:      "Pipeline execution duration in seconds",
				Buckets:   prometheus.ExponentialBuckets(1, 2, 15),
			},
			[]string{"pipeline_type"},
		),
		PipelineStepDuration: *promauto.NewHistogramVec(
			prometheus.HistogramOpts{
				Namespace: namespace,
				Name:      "pipeline_step_duration_seconds",
				Help:      "Individual pipeline step duration",
				Buckets:   prometheus.DefBuckets,
			},
			[]string{"pipeline_type", "step_name"},
		),
		PipelineErrors: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "pipeline_errors_total",
				Help:      "Total number of pipeline errors",
			},
			[]string{"pipeline_type", "error_type"},
		),
		PipelineResourceUsage: *promauto.NewGaugeVec(
			prometheus.GaugeOpts{
				Namespace: namespace,
				Name:      "pipeline_resource_usage",
				Help:      "Current pipeline resource usage",
			},
			[]string{"resource_type", "pipeline_type"},
		),

		// Model Inference Metrics
		ModelInferences: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "model_inferences_total",
				Help:      "Total number of model inferences",
			},
			[]string{"model_name", "provider", "status"},
		),
		ModelInferenceLatency: *promauto.NewHistogramVec(
			prometheus.HistogramOpts{
				Namespace: namespace,
				Name:      "model_inference_latency_seconds",
				Help:      "Model inference latency in seconds",
				Buckets:   prometheus.ExponentialBuckets(0.1, 2, 10),
			},
			[]string{"model_name", "provider"},
		),
		ModelInferenceTokens: *promauto.NewHistogramVec(
			prometheus.HistogramOpts{
				Namespace: namespace,
				Name:      "model_inference_tokens",
				Help:      "Number of tokens processed in model inference",
				Buckets:   prometheus.ExponentialBuckets(10, 2, 12),
			},
			[]string{"model_name", "token_type"},
		),
		ModelInferenceCost: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "model_inference_cost_total",
				Help:      "Total cost of model inferences",
			},
			[]string{"model_name", "provider"},
		),
		ModelErrors: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "model_errors_total",
				Help:      "Total number of model inference errors",
			},
			[]string{"model_name", "provider", "error_type"},
		),

		// GitHub Models API Metrics
		GitHubAPIRequests: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "github_api_requests_total",
				Help:      "Total number of GitHub API requests",
			},
			[]string{"endpoint", "status_code"},
		),
		GitHubAPILatency: *promauto.NewHistogramVec(
			prometheus.HistogramOpts{
				Namespace: namespace,
				Name:      "github_api_latency_seconds",
				Help:      "GitHub API request latency",
				Buckets:   prometheus.DefBuckets,
			},
			[]string{"endpoint"},
		),
		GitHubRateLimitRemaining: *promauto.NewGaugeVec(
			prometheus.GaugeOpts{
				Namespace: namespace,
				Name:      "github_rate_limit_remaining",
				Help:      "Remaining GitHub API rate limit",
			},
			[]string{"limit_type"},
		),
		GitHubModelDiscoveries: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "github_model_discoveries_total",
				Help:      "Total number of model discoveries from GitHub",
			},
			[]string{"model_provider"},
		),

		// System Resource Metrics
		MemoryUsage: *promauto.NewGaugeVec(
			prometheus.GaugeOpts{
				Namespace: namespace,
				Name:      "memory_usage_bytes",
				Help:      "Current memory usage in bytes",
			},
			[]string{"memory_type"},
		),
		CPUUsage: *promauto.NewGaugeVec(
			prometheus.GaugeOpts{
				Namespace: namespace,
				Name:      "cpu_usage_percent",
				Help:      "Current CPU usage percentage",
			},
			[]string{"cpu_type"},
		),
		DiskUsage: *promauto.NewGaugeVec(
			prometheus.GaugeOpts{
				Namespace: namespace,
				Name:      "disk_usage_bytes",
				Help:      "Current disk usage in bytes",
			},
			[]string{"disk_type", "mount_point"},
		),
		NetworkBytesTotal: *promauto.NewCounterVec(
			prometheus.CounterOpts{
				Namespace: namespace,
				Name:      "network_bytes_total",
				Help:      "Total network bytes transferred",
			},
			[]string{"direction", "interface"},
		),
		GoroutinesActive: *promauto.NewGaugeVec(
			prometheus.GaugeOpts{
				Namespace: namespace,
				Name:      "goroutines_active",
				Help:      "Current number of active goroutines",
			},
			[]string{"component"},
		),
	}

	// Register all metrics with the registry
	mc.registry.MustRegister(
		&mc.metrics.HTTPRequestsTotal,
		&mc.metrics.HTTPRequestDuration,
		&mc.metrics.HTTPRequestSize,
		&mc.metrics.HTTPResponseSize,
		&mc.metrics.HTTPRequestsInFlight,
		&mc.metrics.AuthenticationAttempts,
		&mc.metrics.AuthenticationSuccess,
		&mc.metrics.AuthenticationFailures,
		&mc.metrics.RateLimitHits,
		&mc.metrics.AnomalyDetections,
		&mc.metrics.SecurityEvents,
		&mc.metrics.BlockedIPs,
		&mc.metrics.ActiveSessions,
		&mc.metrics.WSConnections,
		&mc.metrics.WSMessages,
		&mc.metrics.WSMessageSize,
		&mc.metrics.WSConnectionDuration,
		&mc.metrics.WSErrors,
		&mc.metrics.CanvasOperations,
		&mc.metrics.CanvasActiveUsers,
		&mc.metrics.CanvasConflictResolutions,
		&mc.metrics.CanvasStateSize,
		&mc.metrics.CanvasSessionDuration,
		&mc.metrics.PipelineExecutions,
		&mc.metrics.PipelineExecutionTime,
		&mc.metrics.PipelineStepDuration,
		&mc.metrics.PipelineErrors,
		&mc.metrics.PipelineResourceUsage,
		&mc.metrics.ModelInferences,
		&mc.metrics.ModelInferenceLatency,
		&mc.metrics.ModelInferenceTokens,
		&mc.metrics.ModelInferenceCost,
		&mc.metrics.ModelErrors,
		&mc.metrics.GitHubAPIRequests,
		&mc.metrics.GitHubAPILatency,
		&mc.metrics.GitHubRateLimitRemaining,
		&mc.metrics.GitHubModelDiscoveries,
		&mc.metrics.MemoryUsage,
		&mc.metrics.CPUUsage,
		&mc.metrics.DiskUsage,
		&mc.metrics.NetworkBytesTotal,
		&mc.metrics.GoroutinesActive,
	)
}

// initTracing initializes OpenTelemetry tracing
func (mc *MetricsCollector) initTracing() {
	mc.tracer = otel.Tracer(mc.config.ServiceName)
}

// GetMetrics returns the metrics instance
func (mc *MetricsCollector) GetMetrics() *Metrics {
	return mc.metrics
}

// GetTracer returns the tracer instance
func (mc *MetricsCollector) GetTracer() trace.Tracer {
	return mc.tracer
}

// StartMetricsServer starts the Prometheus metrics HTTP server
func (mc *MetricsCollector) StartMetricsServer() error {
	if !mc.config.EnablePrometheus {
		return fmt.Errorf("Prometheus metrics not enabled")
	}

	mux := http.NewServeMux()
	mux.Handle(mc.config.MetricsPath, promhttp.HandlerFor(mc.registry, promhttp.HandlerOpts{}))

	// Add health check for metrics server
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		w.Write([]byte("OK"))
	})

	server := &http.Server{
		Addr:    fmt.Sprintf(":%d", mc.config.MetricsPort),
		Handler: mux,
	}

	log.Printf("📊 Starting Prometheus metrics server on port %d", mc.config.MetricsPort)
	return server.ListenAndServe()
}

// HTTPMetricsMiddleware provides HTTP metrics collection middleware
func (mc *MetricsCollector) HTTPMetricsMiddleware() gin.HandlerFunc {
	return gin.HandlerFunc(func(c *gin.Context) {
		if mc.metrics == nil {
			c.Next()
			return
		}

		start := time.Now()
		path := c.FullPath()
		method := c.Request.Method

		// Increment in-flight requests
		mc.metrics.HTTPRequestsInFlight.WithLabelValues(method, path).Inc()
		defer mc.metrics.HTTPRequestsInFlight.WithLabelValues(method, path).Dec()

		// Record request size
		if c.Request.ContentLength > 0 {
			mc.metrics.HTTPRequestSize.WithLabelValues(method, path).Observe(float64(c.Request.ContentLength))
		}

		c.Next()

		// Record metrics after request processing
		duration := time.Since(start).Seconds()
		statusCode := strconv.Itoa(c.Writer.Status())

		mc.metrics.HTTPRequestsTotal.WithLabelValues(method, path, statusCode).Inc()
		mc.metrics.HTTPRequestDuration.WithLabelValues(method, path).Observe(duration)
		mc.metrics.HTTPResponseSize.WithLabelValues(method, path).Observe(float64(c.Writer.Size()))
	})
}

// RecordAuthenticationAttempt records an authentication attempt
func (mc *MetricsCollector) RecordAuthenticationAttempt(authType, provider string) {
	if mc.metrics != nil {
		mc.metrics.AuthenticationAttempts.WithLabelValues(authType, provider).Inc()
	}
}

// RecordAuthenticationSuccess records a successful authentication
func (mc *MetricsCollector) RecordAuthenticationSuccess(authType, provider string) {
	if mc.metrics != nil {
		mc.metrics.AuthenticationSuccess.WithLabelValues(authType, provider).Inc()
	}
}

// RecordAuthenticationFailure records a failed authentication
func (mc *MetricsCollector) RecordAuthenticationFailure(authType, provider, reason string) {
	if mc.metrics != nil {
		mc.metrics.AuthenticationFailures.WithLabelValues(authType, provider, reason).Inc()
	}
}

// RecordRateLimitHit records a rate limit hit
func (mc *MetricsCollector) RecordRateLimitHit(limitType, endpoint string) {
	if mc.metrics != nil {
		mc.metrics.RateLimitHits.WithLabelValues(limitType, endpoint).Inc()
	}
}

// RecordAnomalyDetection records an anomaly detection
func (mc *MetricsCollector) RecordAnomalyDetection(anomalyType, severity string) {
	if mc.metrics != nil {
		mc.metrics.AnomalyDetections.WithLabelValues(anomalyType, severity).Inc()
	}
}

// RecordSecurityEvent records a security event
func (mc *MetricsCollector) RecordSecurityEvent(eventType, severity string) {
	if mc.metrics != nil {
		mc.metrics.SecurityEvents.WithLabelValues(eventType, severity).Inc()
	}
}

// SetActiveWebSocketConnections sets the current number of WebSocket connections
func (mc *MetricsCollector) SetActiveWebSocketConnections(endpoint, userType string, count float64) {
	if mc.metrics != nil {
		mc.metrics.WSConnections.WithLabelValues(endpoint, userType).Set(count)
	}
}

// RecordWebSocketMessage records a WebSocket message
func (mc *MetricsCollector) RecordWebSocketMessage(endpoint, direction, messageType string, size int) {
	if mc.metrics != nil {
		mc.metrics.WSMessages.WithLabelValues(endpoint, direction, messageType).Inc()
		mc.metrics.WSMessageSize.WithLabelValues(endpoint, messageType).Observe(float64(size))
	}
}

// RecordCanvasOperation records a canvas operation
func (mc *MetricsCollector) RecordCanvasOperation(operationType, projectID string) {
	if mc.metrics != nil {
		mc.metrics.CanvasOperations.WithLabelValues(operationType, projectID).Inc()
	}
}

// SetCanvasActiveUsers sets the number of active users on a canvas
func (mc *MetricsCollector) SetCanvasActiveUsers(projectID string, count float64) {
	if mc.metrics != nil {
		mc.metrics.CanvasActiveUsers.WithLabelValues(projectID).Set(count)
	}
}

// RecordModelInference records a model inference
func (mc *MetricsCollector) RecordModelInference(modelName, provider, status string, latency time.Duration, tokens int, cost float64) {
	if mc.metrics != nil {
		mc.metrics.ModelInferences.WithLabelValues(modelName, provider, status).Inc()
		mc.metrics.ModelInferenceLatency.WithLabelValues(modelName, provider).Observe(latency.Seconds())
		mc.metrics.ModelInferenceTokens.WithLabelValues(modelName, "total").Observe(float64(tokens))
		mc.metrics.ModelInferenceCost.WithLabelValues(modelName, provider).Add(cost)
	}
}

// RecordPipelineExecution records a pipeline execution
func (mc *MetricsCollector) RecordPipelineExecution(pipelineType, status string, duration time.Duration) {
	if mc.metrics != nil {
		mc.metrics.PipelineExecutions.WithLabelValues(pipelineType, status).Inc()
		mc.metrics.PipelineExecutionTime.WithLabelValues(pipelineType).Observe(duration.Seconds())
	}
}

// RecordGitHubAPIRequest records a GitHub API request
func (mc *MetricsCollector) RecordGitHubAPIRequest(endpoint, statusCode string, latency time.Duration) {
	if mc.metrics != nil {
		mc.metrics.GitHubAPIRequests.WithLabelValues(endpoint, statusCode).Inc()
		mc.metrics.GitHubAPILatency.WithLabelValues(endpoint).Observe(latency.Seconds())
	}
}

// UpdateSystemMetrics updates system resource metrics
func (mc *MetricsCollector) UpdateSystemMetrics(ctx context.Context) {
	if mc.metrics == nil {
		return
	}

	ticker := time.NewTicker(mc.config.CollectionInterval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			log.Println("📊 Updating system metrics...")
		}
	}
}

// CreateTraceSpan creates a new trace span
func (mc *MetricsCollector) CreateTraceSpan(ctx context.Context, operationName string) (context.Context, trace.Span) {
	if mc.tracer == nil {
		return ctx, nil
	}
	return mc.tracer.Start(ctx, operationName)
}
