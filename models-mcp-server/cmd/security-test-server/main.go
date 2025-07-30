// Security Test Server - validates security middleware integration
package main

import (
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/oleg121203/models-mcp-server/internal/api/middleware"
	"github.com/oleg121203/models-mcp-server/pkg/security"
)

// getUserID extracts user ID from Gin context
func getUserID(c *gin.Context) string {
	if userID, exists := c.Get("user_id"); exists {
		if id, ok := userID.(string); ok {
			return id
		}
	}
	return "unknown"
}

func main() {
	// Create Gin router
	r := gin.New()

	// Initialize security configurations
	authConfig := security.AuthConfig{
		JWTSecret:    "test-secret-key-for-development",
		Issuer:       "models-mcp-server",
		AccessTTL:    time.Hour,
		RefreshTTL:   time.Hour * 24 * 7,
		APIKeyTTL:    time.Hour * 24 * 30,
		WebSocketTTL: time.Hour * 8,
		RedirectURL:  "http://localhost:8080",
	}

	rateLimitConfig := security.RateLimitConfig{
		APIRequestsPerMinute:    60,
		APIBurstSize:            10,
		WSConnectionsPerIP:      5,
		WSMessagesPerSecond:     50,
		WSMessageBurstSize:      10,
		CanvasOpsPerSecond:      20,
		CanvasOpsBurstSize:      5,
		ModelInferencePerMinute: 30,
		ModelInferenceBurstSize: 5,
		PipelineExecPerHour:     10,
		PipelineExecBurstSize:   2,
	}

	anomalyConfig := security.AnomalyDetectorConfig{
		TrafficSpikeThreshold:    2.0,
		UnusualPatternThreshold:  0.8,
		CanvasFloodThreshold:     100,
		BruteForceThreshold:      10,
		ModelAbuseThreshold:      50,
		AnalysisWindowDuration:   time.Minute * 5,
		HistoryRetentionDuration: time.Hour * 24,
		EnableMLDetection:        false,
		EnableAutomaticResponse:  true,
	}

	securityMiddlewareConfig := middleware.SecurityConfig{
		EnableAuthentication:   true,
		JWTSecret:              "test-secret-key-for-development",
		EnableRateLimiting:     true,
		EnableAnomalyDetection: true,
		EnableCORS:             true,
		AllowedOrigins: []string{
			"http://localhost:3000",
			"http://localhost:8080",
		},
		AllowedMethods:          []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:          []string{"Origin", "Content-Type", "Authorization", "X-API-Key"},
		AllowCredentials:        true,
		EnableRequestValidation: true,
		MaxRequestSize:          10 * 1024 * 1024, // 10MB
		EnableSecurityLogging:   true,
	}

	// Initialize security components
	authManager, err := security.NewAuthManager(authConfig)
	if err != nil {
		log.Fatal("Failed to create auth manager:", err)
	}

	rateLimiter := security.NewRateLimiter(rateLimitConfig)
	anomalyDetector := security.NewAnomalyDetector(anomalyConfig, rateLimiter, authManager)

	// Initialize security middleware
	securityMiddleware := middleware.NewSecurityMiddleware(securityMiddlewareConfig, authManager, rateLimiter, anomalyDetector)

	// Apply global security middleware using the Apply method
	securityMiddleware.Apply(r)

	// Public routes (no authentication required)
	public := r.Group("/api/v1/public")
	{
		public.GET("/health", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{
				"status":    "healthy",
				"timestamp": time.Now().Unix(),
				"security":  "enabled",
			})
		})

		public.POST("/auth/login", func(c *gin.Context) {
			// Simulate login (in real app, validate credentials)
			c.JSON(http.StatusOK, gin.H{
				"token":         "mock-jwt-token",
				"refresh_token": "mock-refresh-token",
				"expires_in":    3600,
			})
		})

		public.GET("/auth/github", func(c *gin.Context) {
			// Simulate GitHub OAuth2 redirect
			c.JSON(http.StatusOK, gin.H{
				"auth_url": "https://github.com/login/oauth/authorize?client_id=mock&redirect_uri=mock",
			})
		})
	}

	// Protected routes (authentication required)
	protected := r.Group("/api/v1/protected")
	protected.Use(securityMiddleware.AuthenticationMiddleware())
	{
		protected.GET("/profile", func(c *gin.Context) {
			userID := getUserID(c)
			c.JSON(http.StatusOK, gin.H{
				"user_id": userID,
				"message": "Profile accessed successfully",
			})
		})

		protected.GET("/models", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{
				"models": []string{"gpt-4o", "claude-3.5-sonnet", "llama-3.2-90b"},
				"count":  3,
			})
		})
	}

	// Admin routes (requires admin permissions)
	admin := r.Group("/api/v1/admin")
	admin.Use(securityMiddleware.AuthenticationMiddleware())
	admin.Use(securityMiddleware.RequirePermissions("admin"))
	{
		admin.GET("/users", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{
				"users": []gin.H{
					{"id": "1", "email": "admin@example.com", "role": "admin"},
					{"id": "2", "email": "user@example.com", "role": "user"},
				},
			})
		})

		admin.DELETE("/users/:id", func(c *gin.Context) {
			userID := c.Param("id")
			c.JSON(http.StatusOK, gin.H{
				"message": "User deleted successfully",
				"user_id": userID,
			})
		})
	}

	// Canvas collaboration routes
	canvas := r.Group("/api/v1/canvas")
	canvas.Use(securityMiddleware.AuthenticationMiddleware())
	canvas.Use(securityMiddleware.CanvasOperationMiddleware())
	{
		canvas.GET("/projects", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{
				"projects": []gin.H{
					{"id": "1", "name": "AI Model Comparison", "type": "canvas"},
					{"id": "2", "name": "Pipeline Builder", "type": "canvas"},
				},
			})
		})

		canvas.POST("/projects/:id/operations", func(c *gin.Context) {
			projectID := c.Param("id")
			c.JSON(http.StatusOK, gin.H{
				"message":    "Canvas operation applied",
				"project_id": projectID,
				"timestamp":  time.Now().Unix(),
			})
		})
	}

	// Pipeline execution routes
	pipeline := r.Group("/api/v1/pipeline")
	pipeline.Use(securityMiddleware.AuthenticationMiddleware())
	pipeline.Use(securityMiddleware.PipelineExecutionMiddleware())
	{
		pipeline.POST("/execute", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{
				"execution_id":       "exec-12345",
				"status":             "started",
				"estimated_duration": "5m",
			})
		})

		pipeline.GET("/executions/:id", func(c *gin.Context) {
			execID := c.Param("id")
			c.JSON(http.StatusOK, gin.H{
				"execution_id": execID,
				"status":       "completed",
				"result":       "success",
			})
		})
	}

	// Model inference routes
	inference := r.Group("/api/v1/inference")
	inference.Use(securityMiddleware.AuthenticationMiddleware())
	inference.Use(securityMiddleware.ModelInferenceMiddleware())
	{
		inference.POST("/text", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{
				"response": "This is a mock AI response",
				"model":    "gpt-4o",
				"tokens":   150,
			})
		})

		inference.POST("/image", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{
				"response":   "This image shows a cat sitting on a table",
				"model":      "gpt-4o-vision",
				"confidence": 0.95,
			})
		})
	}

	// WebSocket endpoint for real-time collaboration
	r.GET("/ws/canvas/:project_id", securityMiddleware.AuthenticationMiddleware(), func(c *gin.Context) {
		projectID := c.Param("project_id")
		userID := getUserID(c)

		c.JSON(http.StatusOK, gin.H{
			"message":    "WebSocket connection would be established here",
			"project_id": projectID,
			"user_id":    userID,
			"timestamp":  time.Now().Unix(),
		})
	})

	// Security testing endpoints
	testing := r.Group("/api/v1/test")
	{
		// Test rate limiting - apply specific rate limiting
		testing.GET("/rate-limit", securityMiddleware.RateLimitingMiddleware(), func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{
				"message":   "Rate limit test passed",
				"timestamp": time.Now().Unix(),
			})
		})

		// Test anomaly detection
		testing.GET("/anomaly", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{
				"message": "Normal request",
			})
		})

		// Test large payload (should be blocked if > max size)
		testing.POST("/large-payload", securityMiddleware.RequestValidationMiddleware(), func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{
				"message": "Payload accepted",
			})
		})
	}

	log.Println("🔒 Security Test Server starting on :8080")
	log.Println("🔗 Available endpoints:")
	log.Println("  GET  /api/v1/public/health - Health check (public)")
	log.Println("  POST /api/v1/public/auth/login - Login (public)")
	log.Println("  GET  /api/v1/protected/profile - User profile (auth required)")
	log.Println("  GET  /api/v1/admin/users - Admin users (admin permissions required)")
	log.Println("  GET  /api/v1/canvas/projects - Canvas projects (auth + rate limit)")
	log.Println("  POST /api/v1/pipeline/execute - Pipeline execution (auth + rate limit)")
	log.Println("  POST /api/v1/inference/text - Text inference (auth + rate limit)")
	log.Println("  GET  /ws/canvas/:project_id - WebSocket endpoint (WebSocket auth)")
	log.Println("  GET  /api/v1/test/rate-limit - Rate limiting test")
	log.Println("")
	log.Println("🧪 Test commands:")
	log.Println("  curl http://localhost:8080/api/v1/public/health")
	log.Println("  curl -X POST http://localhost:8080/api/v1/public/auth/login")
	log.Println("  curl -H \"Authorization: Bearer mock-jwt-token\" http://localhost:8080/api/v1/protected/profile")

	if err := r.Run(":8080"); err != nil {
		log.Fatal("Failed to start server:", err)
	}
}
