// Observability Test Server demonstrates comprehensive monitoring and tracing
// capabilities for the Models MCP Server with real-time metrics collection
package main

import (
	"context"
	"fmt"
	"log"
	"math/rand"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/codes"

	"github.com/oleg121203/models-mcp-server/pkg/observability"
)

func main() {
	log.Println("🚀 Starting Observability Test Server...")

	// Configure observability
	metricsConfig := observability.MetricsConfig{
		Namespace:          "models_mcp_test",
		EnablePrometheus:   true,
		EnableTracing:      true,
		MetricsPort:        9090,
		MetricsPath:        "/metrics",
		ServiceName:        "models-mcp-observability-test",
		ServiceVersion:     "1.0.0",
		CollectionInterval: 10 * time.Second,
	}

	tracingConfig := observability.DefaultTracingConfig()
	tracingConfig.ServiceName = "models-mcp-observability-test"
	tracingConfig.SamplingRatio = 1.0 // 100% sampling for testing

	// Initialize metrics collector
	metricsCollector := observability.NewMetricsCollector(metricsConfig)

	// Initialize tracing manager
	tracingManager, err := observability.NewTracingManager(tracingConfig)
	if err != nil {
		log.Fatalf("❌ Failed to initialize tracing: %v", err)
	}

	// Start metrics server in background
	go func() {
		if err := metricsCollector.StartMetricsServer(); err != nil {
			log.Printf("❌ Failed to start metrics server: %v", err)
		}
	}()

	// Start system metrics collection
	go func() {
		ctx := context.Background()
		metricsCollector.UpdateSystemMetrics(ctx)
	}()

	// Setup Gin router with observability middleware
	gin.SetMode(gin.ReleaseMode)
	router := gin.New()
	router.Use(gin.Recovery())
	router.Use(metricsCollector.HTTPMetricsMiddleware())

	// Add tracing middleware
	router.Use(func(c *gin.Context) {
		ctx, span := tracingManager.StartHTTPSpan(
			c.Request.Context(),
			c.Request.Method,
			c.FullPath(),
			c.Request.UserAgent(),
		)
		c.Request = c.Request.WithContext(ctx)
		defer span.End()
		c.Next()
	})

	// Test endpoints for different scenarios
	setupTestEndpoints(router, metricsCollector, tracingManager)

	// Start background workload simulation
	go simulateWorkloads(metricsCollector, tracingManager)

	// Start web server
	log.Println("🌐 Test server starting on :8080")
	log.Println("📊 Metrics available at http://localhost:9090/metrics")
	log.Println("🔍 Traces exported to stdout")

	server := &http.Server{
		Addr:    ":8080",
		Handler: router,
	}

	if err := server.ListenAndServe(); err != nil {
		log.Fatalf("❌ Server failed: %v", err)
	}
}

// setupTestEndpoints configures test endpoints for different scenarios
func setupTestEndpoints(router *gin.Engine, metrics *observability.MetricsCollector, tracing *observability.TracingManager) {
	// Health check endpoint
	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "healthy", "timestamp": time.Now().Unix()})
	})

	// Authentication simulation endpoints
	auth := router.Group("/auth")
	{
		auth.POST("/login", func(c *gin.Context) {
			_, span := tracing.StartAuthenticationSpan(c.Request.Context(), "login", "local")
			defer span.End()

			// Simulate random authentication outcome
			success := rand.Float64() > 0.3 // 70% success rate

			metrics.RecordAuthenticationAttempt("login", "local")

			if success {
				metrics.RecordAuthenticationSuccess("login", "local")
				tracing.SetSpanStatus(span, codes.Ok, "Authentication successful")
				c.JSON(http.StatusOK, gin.H{"status": "success", "token": "fake-jwt-token"})
			} else {
				reason := "invalid_credentials"
				metrics.RecordAuthenticationFailure("login", "local", reason)
				tracing.SetSpanStatus(span, codes.Error, "Authentication failed")
				tracing.AddSpanAttributes(span, attribute.String("auth.failure_reason", reason))
				c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
			}
		})

		auth.POST("/oauth", func(c *gin.Context) {
			_, span := tracing.StartAuthenticationSpan(c.Request.Context(), "oauth", "github")
			defer span.End()

			// Simulate OAuth flow
			time.Sleep(time.Duration(rand.Intn(100)) * time.Millisecond)

			metrics.RecordAuthenticationAttempt("oauth", "github")
			metrics.RecordAuthenticationSuccess("oauth", "github")

			tracing.SetSpanStatus(span, codes.Ok, "OAuth authentication successful")
			c.JSON(http.StatusOK, gin.H{"status": "success", "provider": "github"})
		})
	}

	// Rate limiting test endpoints
	rateLimit := router.Group("/api")
	{
		rateLimit.GET("/test", func(c *gin.Context) {
			_, span := tracing.StartRateLimitSpan(c.Request.Context(), "api_limit", "/api/test")
			defer span.End()

			// Simulate rate limiting
			if rand.Float64() < 0.1 { // 10% rate limit hit
				metrics.RecordRateLimitHit("api_limit", "/api/test")
				tracing.SetSpanStatus(span, codes.Error, "Rate limit exceeded")
				c.JSON(http.StatusTooManyRequests, gin.H{"error": "Rate limit exceeded"})
				return
			}

			tracing.SetSpanStatus(span, codes.Ok, "Request allowed")
			c.JSON(http.StatusOK, gin.H{"message": "API call successful"})
		})
	}

	// Model inference simulation
	models := router.Group("/models")
	{
		models.POST("/inference", func(c *gin.Context) {
			modelName := "gpt-4"
			provider := "openai"

			_, span := tracing.StartModelInferenceSpan(c.Request.Context(), modelName, provider)
			defer span.End()

			// Simulate inference latency
			latency := time.Duration(rand.Intn(1000)+100) * time.Millisecond
			time.Sleep(latency)

			// Simulate random outcomes
			success := rand.Float64() > 0.05 // 95% success rate
			tokens := rand.Intn(1000) + 100
			cost := float64(tokens) * 0.00001 // $0.00001 per token

			if success {
				metrics.RecordModelInference(modelName, provider, "success", latency, tokens, cost)
				tracing.AddSpanAttributes(span,
					attribute.Int("model.tokens", tokens),
					attribute.Float64("model.cost", cost),
				)
				tracing.SetSpanStatus(span, codes.Ok, "Inference successful")

				c.JSON(http.StatusOK, gin.H{
					"result":  "Generated response text...",
					"tokens":  tokens,
					"latency": latency.Milliseconds(),
					"cost":    cost,
				})
			} else {
				metrics.RecordModelInference(modelName, provider, "error", latency, 0, 0)
				errorType := "api_error"
				tracing.RecordSpanError(span, fmt.Errorf("model inference failed: %s", errorType))

				c.JSON(http.StatusInternalServerError, gin.H{"error": "Model inference failed"})
			}
		})
	}

	// Canvas collaboration simulation
	canvas := router.Group("/canvas")
	{
		canvas.POST("/operations", func(c *gin.Context) {
			projectID := "project-123"
			operation := "edit"

			_, span := tracing.StartCanvasSpan(c.Request.Context(), operation, projectID)
			defer span.End()

			// Simulate canvas operation
			time.Sleep(time.Duration(rand.Intn(50)) * time.Millisecond)

			metrics.RecordCanvasOperation(operation, projectID)
			metrics.SetCanvasActiveUsers(projectID, float64(rand.Intn(10)+1))

			// Simulate conflict resolution
			if rand.Float64() < 0.2 { // 20% chance of conflict
				tracing.AddSpanEvent(span, "conflict_detected")
				tracing.AddSpanAttributes(span, attribute.String("conflict.type", "edit_conflict"))
				// Simulate conflict resolution time
				time.Sleep(time.Duration(rand.Intn(100)) * time.Millisecond)
				tracing.AddSpanEvent(span, "conflict_resolved")
			}

			tracing.SetSpanStatus(span, codes.Ok, "Canvas operation completed")
			c.JSON(http.StatusOK, gin.H{"operation": operation, "project_id": projectID})
		})
	}

	// WebSocket simulation endpoint
	websocket := router.Group("/ws")
	{
		websocket.GET("/test", func(c *gin.Context) {
			_, span := tracing.StartWebSocketSpan(c.Request.Context(), "connect", "/ws/test")
			defer span.End()

			// Simulate WebSocket connection and messages
			endpoint := "/ws/test"
			userType := "authenticated"

			metrics.SetActiveWebSocketConnections(endpoint, userType, float64(rand.Intn(50)+10))

			// Simulate some messages
			for i := 0; i < rand.Intn(5)+1; i++ {
				messageSize := rand.Intn(1000) + 100
				metrics.RecordWebSocketMessage(endpoint, "incoming", "text", messageSize)

				// Simulate outgoing response
				responseSize := rand.Intn(500) + 50
				metrics.RecordWebSocketMessage(endpoint, "outgoing", "text", responseSize)
			}

			tracing.SetSpanStatus(span, codes.Ok, "WebSocket simulation completed")
			c.JSON(http.StatusOK, gin.H{"message": "WebSocket simulation completed"})
		})
	}

	// Pipeline execution simulation
	pipeline := router.Group("/pipeline")
	{
		pipeline.POST("/execute", func(c *gin.Context) {
			pipelineType := "data_processing"

			ctx, span := tracing.StartPipelineSpan(c.Request.Context(), pipelineType, "execute")
			defer span.End()

			// Simulate pipeline execution with multiple steps
			steps := []string{"validation", "processing", "output"}
			var totalDuration time.Duration

			for i, step := range steps {
				_, stepSpan := tracing.StartPipelineSpan(ctx, pipelineType, step)
				stepDuration := time.Duration(rand.Intn(200)+50) * time.Millisecond
				time.Sleep(stepDuration)
				totalDuration += stepDuration

				tracing.AddSpanAttributes(stepSpan,
					attribute.Int("pipeline.step_index", i),
					attribute.String("pipeline.step_duration", stepDuration.String()),
				)
				stepSpan.End()
			}

			success := rand.Float64() > 0.1 // 90% success rate
			status := "success"
			if !success {
				status = "error"
			}

			metrics.RecordPipelineExecution(pipelineType, status, totalDuration)

			if success {
				tracing.SetSpanStatus(span, codes.Ok, "Pipeline executed successfully")
				c.JSON(http.StatusOK, gin.H{
					"status":   "success",
					"duration": totalDuration.Milliseconds(),
					"steps":    len(steps),
				})
			} else {
				tracing.SetSpanStatus(span, codes.Error, "Pipeline execution failed")
				c.JSON(http.StatusInternalServerError, gin.H{"error": "Pipeline execution failed"})
			}
		})
	}

	// Security events simulation
	security := router.Group("/security")
	{
		security.GET("/anomaly", func(c *gin.Context) {
			_, span := tracing.StartAnomalyDetectionSpan(c.Request.Context(), "behavior_analysis")
			defer span.End()

			// Simulate anomaly detection
			time.Sleep(time.Duration(rand.Intn(100)) * time.Millisecond)

			anomalyTypes := []string{"unusual_traffic", "suspicious_pattern", "rate_anomaly"}
			severities := []string{"low", "medium", "high"}

			if rand.Float64() < 0.3 { // 30% chance of anomaly
				anomalyType := anomalyTypes[rand.Intn(len(anomalyTypes))]
				severity := severities[rand.Intn(len(severities))]

				metrics.RecordAnomalyDetection(anomalyType, severity)
				metrics.RecordSecurityEvent("anomaly_detected", severity)

				tracing.AddSpanAttributes(span,
					attribute.String("anomaly.type", anomalyType),
					attribute.String("anomaly.severity", severity),
				)
				tracing.SetSpanStatus(span, codes.Ok, "Anomaly detected")

				c.JSON(http.StatusOK, gin.H{
					"anomaly_detected": true,
					"type":             anomalyType,
					"severity":         severity,
				})
			} else {
				tracing.SetSpanStatus(span, codes.Ok, "No anomaly detected")
				c.JSON(http.StatusOK, gin.H{"anomaly_detected": false})
			}
		})
	}
}

// simulateWorkloads generates background workload to demonstrate metrics
func simulateWorkloads(metrics *observability.MetricsCollector, tracing *observability.TracingManager) {
	ticker := time.NewTicker(5 * time.Second)
	defer ticker.Stop()

	for range ticker.C {
		// Simulate GitHub API calls
		_, span := tracing.StartGitHubAPISpan(context.Background(), "/models", "GET")

		latency := time.Duration(rand.Intn(500)+100) * time.Millisecond
		time.Sleep(latency)

		statusCode := "200"
		if rand.Float64() < 0.05 { // 5% error rate
			statusCode = "500"
		}

		metrics.RecordGitHubAPIRequest("/models", statusCode, latency)

		if statusCode == "200" {
			tracing.SetSpanStatus(span, codes.Ok, "GitHub API call successful")
			// Simulate model discovery
			providers := []string{"openai", "anthropic", "meta"}
			provider := providers[rand.Intn(len(providers))]

			tracing.AddSpanEvent(span, "model_discovered",
				attribute.String("model.provider", provider),
			)
		} else {
			tracing.SetSpanStatus(span, codes.Error, "GitHub API call failed")
		}

		span.End()

		// Update session metrics
		sessionTypes := []string{"api", "websocket", "canvas"}
		for _, sessionType := range sessionTypes {
			count := float64(rand.Intn(100) + 10)
			metrics.GetMetrics().ActiveSessions.WithLabelValues(sessionType).Set(count)
		}

		log.Printf("📊 Background workload simulated - GitHub API: %s, Sessions updated", statusCode)
	}
}
