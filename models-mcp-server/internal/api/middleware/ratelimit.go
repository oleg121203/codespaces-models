package middleware

import (
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/time/rate"
)

// RateLimiter represents a rate limiter
type RateLimiter struct {
	limiters map[string]*rate.Limiter
	mu       sync.RWMutex
	rate     rate.Limit
	burst    int
	cleanup  time.Duration
}

// NewRateLimiter creates a new rate limiter
func NewRateLimiter(requestsPerSecond float64, burst int) *RateLimiter {
	rl := &RateLimiter{
		limiters: make(map[string]*rate.Limiter),
		rate:     rate.Limit(requestsPerSecond),
		burst:    burst,
		cleanup:  time.Minute * 5,
	}

	// Start cleanup routine
	go rl.cleanupRoutine()

	return rl
}

// GetLimiter returns a rate limiter for the given key
func (rl *RateLimiter) GetLimiter(key string) *rate.Limiter {
	rl.mu.Lock()
	defer rl.mu.Unlock()

	limiter, exists := rl.limiters[key]
	if !exists {
		limiter = rate.NewLimiter(rl.rate, rl.burst)
		rl.limiters[key] = limiter
	}

	return limiter
}

// cleanupRoutine removes unused limiters
func (rl *RateLimiter) cleanupRoutine() {
	ticker := time.NewTicker(rl.cleanup)
	defer ticker.Stop()

	for range ticker.C {
		rl.mu.Lock()
		for key, limiter := range rl.limiters {
			// Remove limiters that haven't been used recently
			if limiter.Tokens() == float64(rl.burst) {
				delete(rl.limiters, key)
			}
		}
		rl.mu.Unlock()
	}
}

// RateLimit middleware for rate limiting
func RateLimit(requestsPerSecond float64, burst int) gin.HandlerFunc {
	limiter := NewRateLimiter(requestsPerSecond, burst)

	return func(c *gin.Context) {
		// Use IP address as the key for rate limiting
		key := c.ClientIP()

		// Allow override with user ID if authenticated
		if userID, exists := c.Get("user_id"); exists {
			if uid, ok := userID.(string); ok && uid != "" {
				key = "user:" + uid
			}
		}

		limiter := limiter.GetLimiter(key)
		if !limiter.Allow() {
			c.Header("X-RateLimit-Limit", strconv.Itoa(burst))
			c.Header("X-RateLimit-Remaining", "0")
			c.Header("X-RateLimit-Reset", strconv.FormatInt(time.Now().Add(time.Second).Unix(), 10))
			
			c.JSON(http.StatusTooManyRequests, gin.H{
				"error":   "Rate Limit Exceeded",
				"message": "Too many requests, please try again later",
			})
			c.Abort()
			return
		}

		// Add rate limit headers
		c.Header("X-RateLimit-Limit", strconv.Itoa(burst))
		c.Header("X-RateLimit-Remaining", strconv.FormatFloat(limiter.Tokens(), 'f', -1, 64))
		c.Next()
	}
}

// ParseRateLimit parses rate limit string (e.g., "100/m", "10/s")
func ParseRateLimit(rateLimitStr string) (float64, int, error) {
	parts := strings.Split(rateLimitStr, "/")
	if len(parts) != 2 {
		return 0, 0, http.ErrNotSupported
	}

	requests, err := strconv.Atoi(parts[0])
	if err != nil {
		return 0, 0, err
	}

	var duration time.Duration
	switch parts[1] {
	case "s", "sec", "second":
		duration = time.Second
	case "m", "min", "minute":
		duration = time.Minute
	case "h", "hour":
		duration = time.Hour
	case "d", "day":
		duration = 24 * time.Hour
	default:
		return 0, 0, http.ErrNotSupported
	}

	requestsPerSecond := float64(requests) / duration.Seconds()
	burst := requests

	// For very low rates, increase burst to allow some flexibility
	if burst < 5 {
		burst = 5
	}

	return requestsPerSecond, burst, nil
}

// AdaptiveRateLimit provides different rate limits based on user type
func AdaptiveRateLimit(limits map[string]string) gin.HandlerFunc {
	limiters := make(map[string]*RateLimiter)

	// Parse and create limiters for each user type
	for userType, limitStr := range limits {
		requestsPerSecond, burst, err := ParseRateLimit(limitStr)
		if err != nil {
			// Use default if parsing fails
			requestsPerSecond, burst = 1, 10
		}
		limiters[userType] = NewRateLimiter(requestsPerSecond, burst)
	}

	// Ensure we have a default limiter
	if _, exists := limiters["default"]; !exists {
		limiters["default"] = NewRateLimiter(1, 10) // 1 req/sec, burst of 10
	}

	return func(c *gin.Context) {
		// Determine user type
		userType := "default"
		
		// Check if user is authenticated
		if userID, exists := c.Get("user_id"); exists && userID != "" {
			userType = "authenticated"
			
			// Check for premium/admin users
			if roles, exists := c.Get("user_roles"); exists {
				if userRoles, ok := roles.([]string); ok {
					for _, role := range userRoles {
						if role == "admin" || role == "super_admin" {
							userType = "admin"
							break
						} else if role == "premium" {
							userType = "premium"
						}
					}
				}
			}
		}

		// Get appropriate limiter
		limiter, exists := limiters[userType]
		if !exists {
			limiter = limiters["default"]
		}

		// Use IP address as the key, but include user type
		key := c.ClientIP() + ":" + userType
		if userID, exists := c.Get("user_id"); exists {
			if uid, ok := userID.(string); ok && uid != "" {
				key = "user:" + uid + ":" + userType
			}
		}

		rateLimiter := limiter.GetLimiter(key)
		if !rateLimiter.Allow() {
			c.Header("X-RateLimit-Type", userType)
			c.Header("X-RateLimit-Limit", strconv.Itoa(limiter.burst))
			c.Header("X-RateLimit-Remaining", "0")
			c.Header("X-RateLimit-Reset", strconv.FormatInt(time.Now().Add(time.Second).Unix(), 10))
			
			c.JSON(http.StatusTooManyRequests, gin.H{
				"error":     "Rate Limit Exceeded",
				"message":   "Too many requests for user type: " + userType,
				"user_type": userType,
			})
			c.Abort()
			return
		}

		// Add rate limit headers
		c.Header("X-RateLimit-Type", userType)
		c.Header("X-RateLimit-Limit", strconv.Itoa(limiter.burst))
		c.Header("X-RateLimit-Remaining", strconv.FormatFloat(rateLimiter.Tokens(), 'f', -1, 64))
		c.Next()
	}
}
