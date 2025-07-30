// Package middleware provides enhanced security middleware for HTTP API routes
// integrating authentication, rate limiting, and anomaly detection.
package middleware

import (
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/oleg121203/models-mcp-server/pkg/security"
)

// SecurityConfig holds configuration for all security middleware
type SecurityConfig struct {
	// Authentication
	EnableAuthentication bool     `yaml:"enable_authentication"`
	JWTSecret            string   `yaml:"jwt_secret"`
	RequiredPermissions  []string `yaml:"required_permissions"`

	// Rate limiting
	EnableRateLimiting bool `yaml:"enable_rate_limiting"`

	// Anomaly detection
	EnableAnomalyDetection bool `yaml:"enable_anomaly_detection"`

	// CORS
	EnableCORS       bool     `yaml:"enable_cors"`
	AllowedOrigins   []string `yaml:"allowed_origins"`
	AllowedMethods   []string `yaml:"allowed_methods"`
	AllowedHeaders   []string `yaml:"allowed_headers"`
	AllowCredentials bool     `yaml:"allow_credentials"`

	// Request validation
	EnableRequestValidation bool  `yaml:"enable_request_validation"`
	MaxRequestSize          int64 `yaml:"max_request_size"`

	// Logging
	EnableSecurityLogging bool `yaml:"enable_security_logging"`
}

// SecurityMiddleware provides comprehensive security middleware
type SecurityMiddleware struct {
	config          SecurityConfig
	authManager     *security.AuthManager
	rateLimiter     *security.RateLimiter
	anomalyDetector *security.AnomalyDetector
}

// NewSecurityMiddleware creates a new security middleware instance
func NewSecurityMiddleware(config SecurityConfig, authManager *security.AuthManager, rateLimiter *security.RateLimiter, anomalyDetector *security.AnomalyDetector) *SecurityMiddleware {
	// Set defaults
	if config.MaxRequestSize == 0 {
		config.MaxRequestSize = 10 * 1024 * 1024 // 10MB
	}
	if len(config.AllowedMethods) == 0 {
		config.AllowedMethods = []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"}
	}
	if len(config.AllowedHeaders) == 0 {
		config.AllowedHeaders = []string{"Origin", "Content-Type", "Accept", "Authorization", "X-Requested-With"}
	}

	return &SecurityMiddleware{
		config:          config,
		authManager:     authManager,
		rateLimiter:     rateLimiter,
		anomalyDetector: anomalyDetector,
	}
}

// Apply applies all security middleware to the router
func (sm *SecurityMiddleware) Apply(router *gin.Engine) {
	// CORS must be first
	if sm.config.EnableCORS {
		router.Use(sm.CORSMiddleware())
	}

	// Security logging
	if sm.config.EnableSecurityLogging {
		router.Use(sm.SecurityLoggingMiddleware())
	}

	// Request validation
	if sm.config.EnableRequestValidation {
		router.Use(sm.RequestValidationMiddleware())
	}

	// Rate limiting (before authentication to prevent brute force)
	if sm.config.EnableRateLimiting && sm.rateLimiter != nil {
		router.Use(sm.RateLimitingMiddleware())
	}

	// Anomaly detection
	if sm.config.EnableAnomalyDetection && sm.anomalyDetector != nil {
		router.Use(sm.AnomalyDetectionMiddleware())
	}
}

// AuthenticationMiddleware provides JWT authentication with enhanced security
func (sm *SecurityMiddleware) AuthenticationMiddleware(requiredPermissions ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		if !sm.config.EnableAuthentication {
			c.Next()
			return
		}

		// Extract client information
		clientIP := security.ExtractClientIP(sm.getHeaders(c), c.ClientIP())
		userAgent := c.GetHeader("User-Agent")

		// Extract token
		token := sm.extractToken(c)
		if token == "" {
			sm.recordSecurityEvent(c, "authentication", false, "No token provided")
			c.JSON(http.StatusUnauthorized, gin.H{
				"error":   "Unauthorized",
				"message": "Authentication token is required",
			})
			c.Abort()
			return
		}

		// Validate token
		claims, err := sm.authManager.ValidateToken(token)
		if err != nil {
			sm.recordSecurityEvent(c, "authentication", false, "Invalid token: "+err.Error())
			c.JSON(http.StatusUnauthorized, gin.H{
				"error":   "Unauthorized",
				"message": "Invalid authentication token",
			})
			c.Abort()
			return
		}

		// Check permissions
		if len(requiredPermissions) > 0 {
			user, err := sm.authManager.GetUser(claims.UserID)
			if err != nil {
				sm.recordSecurityEvent(c, "authorization", false, "User not found")
				c.JSON(http.StatusForbidden, gin.H{
					"error":   "Forbidden",
					"message": "User not found",
				})
				c.Abort()
				return
			}

			for _, required := range requiredPermissions {
				if !user.HasPermission(required) {
					sm.recordSecurityEvent(c, "authorization", false, "Insufficient permissions")
					c.JSON(http.StatusForbidden, gin.H{
						"error":   "Forbidden",
						"message": "Insufficient permissions",
					})
					c.Abort()
					return
				}
			}
		}

		// Set user context
		c.Set("user_id", claims.UserID)
		c.Set("user_claims", claims)
		c.Set("client_ip", clientIP)
		c.Set("user_agent", userAgent)

		sm.recordSecurityEvent(c, "authentication", true, "Successful authentication")
		c.Next()
	}
}

// RateLimitingMiddleware provides rate limiting with adaptive behavior
func (sm *SecurityMiddleware) RateLimitingMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		if sm.rateLimiter == nil {
			c.Next()
			return
		}

		clientIP := security.ExtractClientIP(sm.getHeaders(c), c.ClientIP())
		userID := sm.getUserID(c)

		// Check rate limit
		result := sm.rateLimiter.CheckRateLimit(c.Request.Context(), clientIP, userID, security.RateLimitAPI)
		if !result.Allowed {
			sm.recordSecurityEvent(c, "rate_limit", false, result.Reason)

			c.Header("X-RateLimit-Remaining", "0")
			c.Header("X-RateLimit-Reset", result.ResetTime.Format(time.RFC3339))
			if result.RetryAfter > 0 {
				c.Header("Retry-After", result.RetryAfter.String())
			}

			c.JSON(http.StatusTooManyRequests, gin.H{
				"error":       "Rate Limit Exceeded",
				"message":     result.Reason,
				"retry_after": result.RetryAfter.Seconds(),
			})
			c.Abort()
			return
		}

		// Set rate limit headers
		c.Header("X-RateLimit-Remaining", string(rune(result.Remaining)))
		c.Header("X-RateLimit-Reset", result.ResetTime.Format(time.RFC3339))

		c.Next()
	}
}

// AnomalyDetectionMiddleware provides real-time anomaly detection
func (sm *SecurityMiddleware) AnomalyDetectionMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		if sm.anomalyDetector == nil {
			c.Next()
			return
		}

		start := time.Now()

		// Process request
		c.Next()

		// Create security event
		event := &security.SecurityEvent{
			ID:        generateSecurityEventID(),
			Type:      "api_request",
			Source:    security.ExtractClientIP(sm.getHeaders(c), c.ClientIP()),
			Target:    c.Request.URL.Path,
			Timestamp: start,
			IP:        security.ExtractClientIP(sm.getHeaders(c), c.ClientIP()),
			UserID:    sm.getUserID(c),
			UserAgent: c.GetHeader("User-Agent"),
			Success:   c.Writer.Status() < 400,
			Size:      int64(c.Writer.Size()),
			Metadata: map[string]interface{}{
				"method":        c.Request.Method,
				"path":          c.Request.URL.Path,
				"status_code":   c.Writer.Status(),
				"response_time": time.Since(start).Milliseconds(),
				"content_type":  c.GetHeader("Content-Type"),
			},
		}

		// Process event for anomaly detection
		anomalies := sm.anomalyDetector.ProcessEvent(event)

		// Log anomalies if any were detected
		if len(anomalies) > 0 {
			for _, anomaly := range anomalies {
				sm.logAnomaly(c, &anomaly)
			}
		}
	}
}

// CORSMiddleware provides CORS support with security considerations
func (sm *SecurityMiddleware) CORSMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		origin := c.GetHeader("Origin")

		// Check if origin is allowed
		allowedOrigin := sm.isOriginAllowed(origin)
		if allowedOrigin {
			c.Header("Access-Control-Allow-Origin", origin)
		}

		if sm.config.AllowCredentials {
			c.Header("Access-Control-Allow-Credentials", "true")
		}

		c.Header("Access-Control-Allow-Methods", strings.Join(sm.config.AllowedMethods, ", "))
		c.Header("Access-Control-Allow-Headers", strings.Join(sm.config.AllowedHeaders, ", "))
		c.Header("Access-Control-Max-Age", "86400") // 24 hours

		// Handle preflight requests
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}

		c.Next()
	}
}

// RequestValidationMiddleware provides basic request validation
func (sm *SecurityMiddleware) RequestValidationMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		// Check request size
		if c.Request.ContentLength > sm.config.MaxRequestSize {
			sm.recordSecurityEvent(c, "request_validation", false, "Request too large")
			c.JSON(http.StatusRequestEntityTooLarge, gin.H{
				"error":   "Request Too Large",
				"message": "Request size exceeds maximum allowed",
			})
			c.Abort()
			return
		}

		// Additional validation can be added here
		// - Content-Type validation
		// - Header validation
		// - Path validation

		c.Next()
	}
}

// SecurityLoggingMiddleware provides enhanced security logging
func (sm *SecurityMiddleware) SecurityLoggingMiddleware() gin.HandlerFunc {
	return gin.LoggerWithFormatter(func(param gin.LogFormatterParams) string {
		// Enhanced logging format with security information
		return fmt.Sprintf("[SECURITY] %v | %3d | %13v | %15s | %-7s %#v | UA: %s\n",
			param.TimeStamp.Format("2006/01/02 - 15:04:05"),
			param.StatusCode,
			param.Latency,
			param.ClientIP,
			param.Method,
			param.Path,
			param.Request.UserAgent(),
		)
	})
}

// RequirePermissions creates a middleware that requires specific permissions
func (sm *SecurityMiddleware) RequirePermissions(permissions ...string) gin.HandlerFunc {
	return sm.AuthenticationMiddleware(permissions...)
}

// Helper methods

func (sm *SecurityMiddleware) extractToken(c *gin.Context) string {
	// Check Authorization header
	auth := c.GetHeader("Authorization")
	if strings.HasPrefix(auth, "Bearer ") {
		return strings.TrimPrefix(auth, "Bearer ")
	}

	// Check query parameter (for WebSocket upgrade)
	if token := c.Query("token"); token != "" {
		return token
	}

	// Check cookie
	if cookie, err := c.Cookie("auth_token"); err == nil {
		return cookie
	}

	return ""
}

func (sm *SecurityMiddleware) getUserID(c *gin.Context) string {
	if userID, exists := c.Get("user_id"); exists {
		if id, ok := userID.(string); ok {
			return id
		}
	}
	return ""
}

func (sm *SecurityMiddleware) getHeaders(c *gin.Context) map[string]string {
	headers := make(map[string]string)
	for name, values := range c.Request.Header {
		if len(values) > 0 {
			headers[name] = values[0]
		}
	}
	return headers
}

func (sm *SecurityMiddleware) isOriginAllowed(origin string) bool {
	if len(sm.config.AllowedOrigins) == 0 {
		return true
	}

	for _, allowed := range sm.config.AllowedOrigins {
		if allowed == "*" || allowed == origin {
			return true
		}
		// Check wildcard patterns
		if strings.HasPrefix(allowed, "*.") {
			domain := strings.TrimPrefix(allowed, "*.")
			if strings.HasSuffix(origin, "."+domain) || origin == domain {
				return true
			}
		}
	}

	return false
}

func (sm *SecurityMiddleware) recordSecurityEvent(c *gin.Context, eventType string, success bool, details string) {
	if !sm.config.EnableSecurityLogging {
		return
	}

	// In a real implementation, this would log to a security audit system
	// For now, we'll use standard logging
	status := "SUCCESS"
	if !success {
		status = "FAILURE"
	}

	// Log security event
	// This could be enhanced to send to external security systems
	c.Header("X-Security-Event", fmt.Sprintf("%s:%s", eventType, status))
}

func (sm *SecurityMiddleware) logAnomaly(c *gin.Context, anomaly *security.Anomaly) {
	// Log anomaly detection
	// In production, this would integrate with alerting systems
	c.Header("X-Anomaly-Detected", string(anomaly.Type))
}

func generateSecurityEventID() string {
	// Generate a unique ID for security events
	return fmt.Sprintf("sec_%d", time.Now().UnixNano())
}

// Additional middleware for specific use cases

// CanvasOperationMiddleware provides specific security for canvas operations
func (sm *SecurityMiddleware) CanvasOperationMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		// Check canvas-specific rate limits
		if sm.rateLimiter != nil {
			clientIP := security.ExtractClientIP(sm.getHeaders(c), c.ClientIP())
			userID := sm.getUserID(c)

			result := sm.rateLimiter.CheckRateLimit(c.Request.Context(), clientIP, userID, security.RateLimitCanvasOps)
			if !result.Allowed {
				c.JSON(http.StatusTooManyRequests, gin.H{
					"error":   "Canvas Operation Rate Limit Exceeded",
					"message": result.Reason,
				})
				c.Abort()
				return
			}
		}

		c.Next()
	}
}

// ModelInferenceMiddleware provides specific security for model inference
func (sm *SecurityMiddleware) ModelInferenceMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		// Check model inference rate limits
		if sm.rateLimiter != nil {
			clientIP := security.ExtractClientIP(sm.getHeaders(c), c.ClientIP())
			userID := sm.getUserID(c)

			result := sm.rateLimiter.CheckRateLimit(c.Request.Context(), clientIP, userID, security.RateLimitModelInference)
			if !result.Allowed {
				c.JSON(http.StatusTooManyRequests, gin.H{
					"error":   "Model Inference Rate Limit Exceeded",
					"message": result.Reason,
				})
				c.Abort()
				return
			}
		}

		c.Next()
	}
}

// PipelineExecutionMiddleware provides specific security for pipeline execution
func (sm *SecurityMiddleware) PipelineExecutionMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		// Check pipeline execution rate limits
		if sm.rateLimiter != nil {
			clientIP := security.ExtractClientIP(sm.getHeaders(c), c.ClientIP())
			userID := sm.getUserID(c)

			result := sm.rateLimiter.CheckRateLimit(c.Request.Context(), clientIP, userID, security.RateLimitPipelineExec)
			if !result.Allowed {
				c.JSON(http.StatusTooManyRequests, gin.H{
					"error":   "Pipeline Execution Rate Limit Exceeded",
					"message": result.Reason,
				})
				c.Abort()
				return
			}
		}

		c.Next()
	}
}
