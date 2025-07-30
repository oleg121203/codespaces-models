// Package observability provides OpenTelemetry tracing capabilities
// for the Models MCP Server with comprehensive distributed tracing
package observability

import (
	"context"
	"fmt"
	"log"
	"time"

	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/codes"
	"go.opentelemetry.io/otel/exporters/stdout/stdouttrace"
	"go.opentelemetry.io/otel/propagation"
	"go.opentelemetry.io/otel/sdk/resource"
	"go.opentelemetry.io/otel/sdk/trace"
	semconv "go.opentelemetry.io/otel/semconv/v1.26.0"
	oteltrace "go.opentelemetry.io/otel/trace"
)

// TracingConfig holds configuration for OpenTelemetry tracing
type TracingConfig struct {
	ServiceName    string        `yaml:"service_name"`
	ServiceVersion string        `yaml:"service_version"`
	Environment    string        `yaml:"environment"`
	JaegerEndpoint string        `yaml:"jaeger_endpoint"`
	SamplingRatio  float64       `yaml:"sampling_ratio"`
	ExportToStdout bool          `yaml:"export_to_stdout"`
	ExportToJaeger bool          `yaml:"export_to_jaeger"`
	BatchTimeout   time.Duration `yaml:"batch_timeout"`
	MaxQueueSize   int           `yaml:"max_queue_size"`
	MaxExportBatch int           `yaml:"max_export_batch"`
}

// TracingManager manages OpenTelemetry tracing setup and configuration
type TracingManager struct {
	config     TracingConfig
	provider   *trace.TracerProvider
	tracer     oteltrace.Tracer
	propagator propagation.TextMapPropagator
}

// NewTracingManager creates a new tracing manager
func NewTracingManager(config TracingConfig) (*TracingManager, error) {
	manager := &TracingManager{
		config: config,
	}

	if err := manager.initTracing(); err != nil {
		return nil, fmt.Errorf("failed to initialize tracing: %w", err)
	}

	return manager, nil
}

// initTracing initializes OpenTelemetry tracing
func (tm *TracingManager) initTracing() error {
	// Create resource with service information
	res := resource.NewWithAttributes(
		"https://opentelemetry.io/schemas/1.26.0",
		semconv.ServiceName(tm.config.ServiceName),
		semconv.ServiceVersion(tm.config.ServiceVersion),
		semconv.DeploymentEnvironment(tm.config.Environment),
	)

	// Create exporters
	var exporters []trace.SpanExporter

	if tm.config.ExportToStdout {
		stdoutExporter, err := stdouttrace.New(
			stdouttrace.WithPrettyPrint(),
		)
		if err != nil {
			return fmt.Errorf("failed to create stdout exporter: %w", err)
		}
		exporters = append(exporters, stdoutExporter)
	}

	if tm.config.ExportToJaeger && tm.config.JaegerEndpoint != "" {
		// Jaeger exporter is deprecated, using stdout for now
		// Consider using OTLP exporter for production deployments
		log.Println("⚠️ Jaeger exporter is deprecated, consider using OTLP exporter")
	}

	if len(exporters) == 0 {
		log.Println("⚠️ No trace exporters configured, tracing will be disabled")
		return nil
	}

	// Create span processor with batch configuration
	var processors []trace.SpanProcessor
	for _, exporter := range exporters {
		processor := trace.NewBatchSpanProcessor(
			exporter,
			trace.WithBatchTimeout(tm.config.BatchTimeout),
			trace.WithMaxQueueSize(tm.config.MaxQueueSize),
			trace.WithMaxExportBatchSize(tm.config.MaxExportBatch),
		)
		processors = append(processors, processor)
	}

	// Create tracer provider
	tracerProviderOptions := []trace.TracerProviderOption{
		trace.WithResource(res),
		trace.WithSampler(trace.TraceIDRatioBased(tm.config.SamplingRatio)),
	}

	for _, processor := range processors {
		tracerProviderOptions = append(tracerProviderOptions, trace.WithSpanProcessor(processor))
	}

	tm.provider = trace.NewTracerProvider(tracerProviderOptions...)

	// Set global tracer provider
	otel.SetTracerProvider(tm.provider)

	// Create tracer
	tm.tracer = tm.provider.Tracer(
		tm.config.ServiceName,
		oteltrace.WithInstrumentationVersion(tm.config.ServiceVersion),
	)

	// Set global propagator
	tm.propagator = propagation.NewCompositeTextMapPropagator(
		propagation.TraceContext{},
		propagation.Baggage{},
	)
	otel.SetTextMapPropagator(tm.propagator)

	log.Printf("🔍 OpenTelemetry tracing initialized for service: %s", tm.config.ServiceName)
	return nil
}

// GetTracer returns the tracer instance
func (tm *TracingManager) GetTracer() oteltrace.Tracer {
	return tm.tracer
}

// GetProvider returns the tracer provider
func (tm *TracingManager) GetProvider() *trace.TracerProvider {
	return tm.provider
}

// GetPropagator returns the text map propagator
func (tm *TracingManager) GetPropagator() propagation.TextMapPropagator {
	return tm.propagator
}

// StartSpan starts a new trace span
func (tm *TracingManager) StartSpan(ctx context.Context, operationName string, opts ...oteltrace.SpanStartOption) (context.Context, oteltrace.Span) {
	if tm.tracer == nil {
		return ctx, oteltrace.SpanFromContext(ctx)
	}
	return tm.tracer.Start(ctx, operationName, opts...)
}

// StartHTTPSpan starts a span for HTTP requests
func (tm *TracingManager) StartHTTPSpan(ctx context.Context, method, path, userAgent string) (context.Context, oteltrace.Span) {
	spanName := fmt.Sprintf("%s %s", method, path)
	ctx, span := tm.StartSpan(ctx, spanName,
		oteltrace.WithSpanKind(oteltrace.SpanKindServer),
		oteltrace.WithAttributes(
			attribute.String("http.method", method),
			attribute.String("http.route", path),
			attribute.String("http.user_agent", userAgent),
		),
	)
	return ctx, span
}

// StartWebSocketSpan starts a span for WebSocket operations
func (tm *TracingManager) StartWebSocketSpan(ctx context.Context, operation, endpoint string) (context.Context, oteltrace.Span) {
	spanName := fmt.Sprintf("websocket:%s", operation)
	ctx, span := tm.StartSpan(ctx, spanName,
		oteltrace.WithSpanKind(oteltrace.SpanKindServer),
		oteltrace.WithAttributes(
			attribute.String("websocket.operation", operation),
			attribute.String("websocket.endpoint", endpoint),
		),
	)
	return ctx, span
}

// StartCanvasSpan starts a span for Canvas operations
func (tm *TracingManager) StartCanvasSpan(ctx context.Context, operation, projectID string) (context.Context, oteltrace.Span) {
	spanName := fmt.Sprintf("canvas:%s", operation)
	ctx, span := tm.StartSpan(ctx, spanName,
		oteltrace.WithAttributes(
			attribute.String("canvas.operation", operation),
			attribute.String("canvas.project_id", projectID),
		),
	)
	return ctx, span
}

// StartModelInferenceSpan starts a span for model inference
func (tm *TracingManager) StartModelInferenceSpan(ctx context.Context, modelName, provider string) (context.Context, oteltrace.Span) {
	spanName := fmt.Sprintf("model_inference:%s", modelName)
	ctx, span := tm.StartSpan(ctx, spanName,
		oteltrace.WithSpanKind(oteltrace.SpanKindClient),
		oteltrace.WithAttributes(
			attribute.String("model.name", modelName),
			attribute.String("model.provider", provider),
		),
	)
	return ctx, span
}

// StartPipelineSpan starts a span for pipeline execution
func (tm *TracingManager) StartPipelineSpan(ctx context.Context, pipelineType, stepName string) (context.Context, oteltrace.Span) {
	spanName := fmt.Sprintf("pipeline:%s:%s", pipelineType, stepName)
	ctx, span := tm.StartSpan(ctx, spanName,
		oteltrace.WithAttributes(
			attribute.String("pipeline.type", pipelineType),
			attribute.String("pipeline.step", stepName),
		),
	)
	return ctx, span
}

// StartGitHubAPISpan starts a span for GitHub API calls
func (tm *TracingManager) StartGitHubAPISpan(ctx context.Context, endpoint, method string) (context.Context, oteltrace.Span) {
	spanName := fmt.Sprintf("github_api:%s %s", method, endpoint)
	ctx, span := tm.StartSpan(ctx, spanName,
		oteltrace.WithSpanKind(oteltrace.SpanKindClient),
		oteltrace.WithAttributes(
			attribute.String("github.api.endpoint", endpoint),
			attribute.String("github.api.method", method),
		),
	)
	return ctx, span
}

// StartAuthenticationSpan starts a span for authentication operations
func (tm *TracingManager) StartAuthenticationSpan(ctx context.Context, authType, provider string) (context.Context, oteltrace.Span) {
	spanName := fmt.Sprintf("auth:%s:%s", authType, provider)
	ctx, span := tm.StartSpan(ctx, spanName,
		oteltrace.WithAttributes(
			attribute.String("auth.type", authType),
			attribute.String("auth.provider", provider),
		),
	)
	return ctx, span
}

// StartRateLimitSpan starts a span for rate limiting operations
func (tm *TracingManager) StartRateLimitSpan(ctx context.Context, limitType, endpoint string) (context.Context, oteltrace.Span) {
	spanName := fmt.Sprintf("rate_limit:%s", limitType)
	ctx, span := tm.StartSpan(ctx, spanName,
		oteltrace.WithAttributes(
			attribute.String("rate_limit.type", limitType),
			attribute.String("rate_limit.endpoint", endpoint),
		),
	)
	return ctx, span
}

// StartAnomalyDetectionSpan starts a span for anomaly detection
func (tm *TracingManager) StartAnomalyDetectionSpan(ctx context.Context, detectionType string) (context.Context, oteltrace.Span) {
	spanName := fmt.Sprintf("anomaly_detection:%s", detectionType)
	ctx, span := tm.StartSpan(ctx, spanName,
		oteltrace.WithAttributes(
			attribute.String("anomaly.type", detectionType),
		),
	)
	return ctx, span
}

// AddSpanAttributes adds attributes to the current span
func (tm *TracingManager) AddSpanAttributes(span oteltrace.Span, attrs ...attribute.KeyValue) {
	if span != nil {
		span.SetAttributes(attrs...)
	}
}

// AddSpanEvent adds an event to the current span
func (tm *TracingManager) AddSpanEvent(span oteltrace.Span, name string, attrs ...attribute.KeyValue) {
	if span != nil {
		span.AddEvent(name, oteltrace.WithAttributes(attrs...))
	}
}

// RecordSpanError records an error in the span
func (tm *TracingManager) RecordSpanError(span oteltrace.Span, err error) {
	if span != nil && err != nil {
		span.RecordError(err)
		span.SetStatus(codes.Error, err.Error())
	}
}

// SetSpanStatus sets the status of a span
func (tm *TracingManager) SetSpanStatus(span oteltrace.Span, code codes.Code, description string) {
	if span != nil {
		span.SetStatus(code, description)
	}
}

// FinishSpan finishes a span with optional attributes
func (tm *TracingManager) FinishSpan(span oteltrace.Span, attrs ...attribute.KeyValue) {
	if span != nil {
		if len(attrs) > 0 {
			span.SetAttributes(attrs...)
		}
		span.End()
	}
}

// Shutdown gracefully shuts down the tracing manager
func (tm *TracingManager) Shutdown(ctx context.Context) error {
	if tm.provider != nil {
		log.Println("🔍 Shutting down OpenTelemetry tracing...")
		return tm.provider.Shutdown(ctx)
	}
	return nil
}

// DefaultTracingConfig returns a default tracing configuration
func DefaultTracingConfig() TracingConfig {
	return TracingConfig{
		ServiceName:    "models-mcp-server",
		ServiceVersion: "1.0.0",
		Environment:    "development",
		JaegerEndpoint: "http://localhost:14268/api/traces",
		SamplingRatio:  0.1, // 10% sampling
		ExportToStdout: true,
		ExportToJaeger: false,
		BatchTimeout:   5 * time.Second,
		MaxQueueSize:   2048,
		MaxExportBatch: 512,
	}
}
