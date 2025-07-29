// Package security provides rate limiting and DDoS protection
// with special focus on WebSocket connections and Canvas collaboration.
package security

import (
	"context"
	"fmt"
	"net"
	"strings"
	"sync"
	"time"

	"golang.org/x/time/rate"
)

// RateLimitType represents different types of rate limits
type RateLimitType string

const (
	RateLimitAPI           RateLimitType = "api"
	RateLimitWebSocket     RateLimitType = "websocket"
	RateLimitCanvasOps     RateLimitType = "canvas_ops"
	RateLimitModelInference RateLimitType = "model_inference"
	RateLimitPipelineExec  RateLimitType = "pipeline_exec"
	RateLimitAuthentication RateLimitType = "auth"
)

// RateLimitConfig defines rate limiting configuration
type RateLimitConfig struct {
	// API rate limits
	APIRequestsPerMinute int `yaml:"api_requests_per_minute"`
	APIBurstSize         int `yaml:"api_burst_size"`
	
	// WebSocket rate limits
	WSConnectionsPerIP     int `yaml:"ws_connections_per_ip"`
	WSMessagesPerSecond    int `yaml:"ws_messages_per_second"`
	WSMessageBurstSize     int `yaml:"ws_message_burst_size"`
	
	// Canvas operation rate limits
	CanvasOpsPerSecond     int `yaml:"canvas_ops_per_second"`
	CanvasOpsBurstSize     int `yaml:"canvas_ops_burst_size"`
	
	// Model inference rate limits
	ModelInferencePerMinute int `yaml:"model_inference_per_minute"`
	ModelInferenceBurstSize int `yaml:"model_inference_burst_size"`
	
	// Pipeline execution rate limits
	PipelineExecPerHour     int `yaml:"pipeline_exec_per_hour"`
	PipelineExecBurstSize   int `yaml:"pipeline_exec_burst_size"`
	
	// Authentication rate limits
	AuthAttemptsPerMinute   int           `yaml:"auth_attempts_per_minute"`
	AuthLockoutDuration     time.Duration `yaml:"auth_lockout_duration"`
	
	// Global DDoS protection
	GlobalRequestsPerSecond int `yaml:"global_requests_per_second"`
	MaxConnectionsPerIP     int `yaml:"max_connections_per_ip"`
	
	// Behavioral analysis
	EnableBehavioralAnalysis bool          `yaml:"enable_behavioral_analysis"`
	SuspiciousThreshold      float64       `yaml:"suspicious_threshold"`
	BanDuration              time.Duration `yaml:"ban_duration"`
}

// RateLimiter provides adaptive rate limiting with DDoS protection
type RateLimiter struct {
	config    RateLimitConfig
	limiters  map[string]*ClientLimiter
	mutex     sync.RWMutex
	analyzer  *BehavioralAnalyzer
	blocklist map[string]time.Time // IP -> ban expiry time
	banMutex  sync.RWMutex
}

// ClientLimiter tracks rate limits for a specific client
type ClientLimiter struct {
	IP        string
	UserID    string
	LastSeen  time.Time
	Limiters  map[RateLimitType]*rate.Limiter
	Counters  map[string]*Counter
	Score     *ReputationScore
}

// Counter tracks request counts over time windows
type Counter struct {
	Minute map[int64]int
	Hour   map[int64]int
	Day    map[int64]int
	mutex  sync.RWMutex
}

// ReputationScore tracks client behavior for adaptive limiting
type ReputationScore struct {
	Score            float64   `json:"score"`
	TotalRequests    int64     `json:"total_requests"`
	FailedRequests   int64     `json:"failed_requests"`
	SuspiciousEvents int64     `json:"suspicious_events"`
	LastUpdated      time.Time `json:"last_updated"`
}

// BehavioralAnalyzer analyzes client behavior patterns
type BehavioralAnalyzer struct {
	enabled           bool
	suspiciousPatterns map[string]func(*ClientLimiter) bool
	mutex             sync.RWMutex
}

// RateLimitResult represents the result of a rate limit check
type RateLimitResult struct {
	Allowed    bool          `json:"allowed"`
	Remaining  int           `json:"remaining"`
	ResetTime  time.Time     `json:"reset_time"`
	RetryAfter time.Duration `json:"retry_after,omitempty"`
	Reason     string        `json:"reason,omitempty"`
}

// NewRateLimiter creates a new rate limiter with adaptive behavior
func NewRateLimiter(config RateLimitConfig) *RateLimiter {
	// Set default values
	if config.APIRequestsPerMinute == 0 {
		config.APIRequestsPerMinute = 1000
	}
	if config.APIBurstSize == 0 {
		config.APIBurstSize = 100
	}
	if config.WSConnectionsPerIP == 0 {
		config.WSConnectionsPerIP = 10
	}
	if config.WSMessagesPerSecond == 0 {
		config.WSMessagesPerSecond = 100
	}
	if config.WSMessageBurstSize == 0 {
		config.WSMessageBurstSize = 200
	}
	if config.CanvasOpsPerSecond == 0 {
		config.CanvasOpsPerSecond = 50
	}
	if config.CanvasOpsBurstSize == 0 {
		config.CanvasOpsBurstSize = 100
	}
	if config.ModelInferencePerMinute == 0 {
		config.ModelInferencePerMinute = 100
	}
	if config.ModelInferenceBurstSize == 0 {
		config.ModelInferenceBurstSize = 10
	}
	if config.PipelineExecPerHour == 0 {
		config.PipelineExecPerHour = 50
	}
	if config.PipelineExecBurstSize == 0 {
		config.PipelineExecBurstSize = 5
	}
	if config.AuthAttemptsPerMinute == 0 {
		config.AuthAttemptsPerMinute = 5
	}
	if config.AuthLockoutDuration == 0 {
		config.AuthLockoutDuration = 15 * time.Minute
	}
	if config.GlobalRequestsPerSecond == 0 {
		config.GlobalRequestsPerSecond = 10000
	}
	if config.MaxConnectionsPerIP == 0 {
		config.MaxConnectionsPerIP = 100
	}
	if config.SuspiciousThreshold == 0 {
		config.SuspiciousThreshold = 0.3
	}
	if config.BanDuration == 0 {
		config.BanDuration = 1 * time.Hour
	}

	rl := &RateLimiter{
		config:    config,
		limiters:  make(map[string]*ClientLimiter),
		blocklist: make(map[string]time.Time),
		analyzer:  NewBehavioralAnalyzer(config.EnableBehavioralAnalysis),
	}

	// Start cleanup goroutine
	go rl.cleanup()

	return rl
}

// CheckRateLimit checks if a request should be allowed
func (rl *RateLimiter) CheckRateLimit(ctx context.Context, clientIP, userID string, limitType RateLimitType) *RateLimitResult {
	// Check if IP is banned
	if rl.isBlocked(clientIP) {
		return &RateLimitResult{
			Allowed:    false,
			Reason:     "IP address is temporarily banned due to suspicious activity",
			RetryAfter: rl.getBanTimeRemaining(clientIP),
		}
	}

	rl.mutex.Lock()
	defer rl.mutex.Unlock()

	clientKey := rl.getClientKey(clientIP, userID)
	client := rl.getOrCreateClient(clientKey, clientIP, userID)

	// Update last seen
	client.LastSeen = time.Now()

	// Get appropriate limiter
	limiter := client.Limiters[limitType]
	if limiter == nil {
		limiter = rl.createLimiterForType(limitType, client)
		client.Limiters[limitType] = limiter
	}

	// Check rate limit
	if !limiter.Allow() {
		// Record failed request
		rl.recordFailedRequest(client, limitType)
		
		return &RateLimitResult{
			Allowed:    false,
			Remaining:  0,
			ResetTime:  time.Now().Add(rl.getResetDuration(limitType)),
			RetryAfter: rl.getRetryAfter(limitType),
			Reason:     fmt.Sprintf("Rate limit exceeded for %s", limitType),
		}
	}

	// Record successful request
	rl.recordSuccessfulRequest(client, limitType)

	// Analyze behavior if enabled
	if rl.analyzer.enabled {
		if rl.analyzer.IsSuspicious(client) {
			rl.handleSuspiciousActivity(client)
		}
	}

	return &RateLimitResult{
		Allowed:   true,
		Remaining: int(limiter.Tokens()),
		ResetTime: time.Now().Add(rl.getResetDuration(limitType)),
	}
}

// CheckWebSocketConnection checks if a WebSocket connection should be allowed
func (rl *RateLimiter) CheckWebSocketConnection(clientIP, userID string) *RateLimitResult {
	// Check concurrent connections limit
	connectionCount := rl.getConnectionCount(clientIP)
	if connectionCount >= rl.config.MaxConnectionsPerIP {
		return &RateLimitResult{
			Allowed: false,
			Reason:  fmt.Sprintf("Maximum connections per IP exceeded (%d)", rl.config.MaxConnectionsPerIP),
		}
	}

	return rl.CheckRateLimit(context.Background(), clientIP, userID, RateLimitWebSocket)
}

// CheckCanvasOperation checks if a canvas operation should be allowed
func (rl *RateLimiter) CheckCanvasOperation(clientIP, userID string, operationType string) *RateLimitResult {
	result := rl.CheckRateLimit(context.Background(), clientIP, userID, RateLimitCanvasOps)
	
	// Additional checks for specific canvas operations
	if result.Allowed {
		// Check for rapid-fire operations that might indicate automation
		client := rl.getClient(rl.getClientKey(clientIP, userID))
		if client != nil && rl.isRapidFireOperation(client, operationType) {
			result.Allowed = false
			result.Reason = "Rapid-fire canvas operations detected, please slow down"
			rl.recordSuspiciousEvent(client)
		}
	}
	
	return result
}

// RecordWebSocketMessage records a WebSocket message for rate limiting
func (rl *RateLimiter) RecordWebSocketMessage(clientIP, userID string) {
	rl.CheckRateLimit(context.Background(), clientIP, userID, RateLimitWebSocket)
}

// BanIP temporarily bans an IP address
func (rl *RateLimiter) BanIP(ip string, duration time.Duration) {
	rl.banMutex.Lock()
	defer rl.banMutex.Unlock()
	
	rl.blocklist[ip] = time.Now().Add(duration)
}

// UnbanIP removes an IP from the ban list
func (rl *RateLimiter) UnbanIP(ip string) {
	rl.banMutex.Lock()
	defer rl.banMutex.Unlock()
	
	delete(rl.blocklist, ip)
}

// GetClientStats returns statistics for a client
func (rl *RateLimiter) GetClientStats(clientIP, userID string) *ClientLimiter {
	rl.mutex.RLock()
	defer rl.mutex.RUnlock()
	
	clientKey := rl.getClientKey(clientIP, userID)
	return rl.limiters[clientKey]
}

// Private methods

func (rl *RateLimiter) getClientKey(ip, userID string) string {
	if userID != "" {
		return fmt.Sprintf("user:%s", userID)
	}
	return fmt.Sprintf("ip:%s", ip)
}

func (rl *RateLimiter) getOrCreateClient(key, ip, userID string) *ClientLimiter {
	client := rl.limiters[key]
	if client == nil {
		client = &ClientLimiter{
			IP:       ip,
			UserID:   userID,
			LastSeen: time.Now(),
			Limiters: make(map[RateLimitType]*rate.Limiter),
			Counters: make(map[string]*Counter),
			Score:    &ReputationScore{Score: 1.0, LastUpdated: time.Now()},
		}
		rl.limiters[key] = client
	}
	return client
}

func (rl *RateLimiter) getClient(key string) *ClientLimiter {
	rl.mutex.RLock()
	defer rl.mutex.RUnlock()
	return rl.limiters[key]
}

func (rl *RateLimiter) createLimiterForType(limitType RateLimitType, client *ClientLimiter) *rate.Limiter {
	var r rate.Limit
	var burst int

	// Adjust rate based on reputation score
	multiplier := client.Score.Score
	if multiplier < 0.1 {
		multiplier = 0.1 // Minimum rate
	}

	switch limitType {
	case RateLimitAPI:
		r = rate.Limit(float64(rl.config.APIRequestsPerMinute) * multiplier / 60.0)
		burst = int(float64(rl.config.APIBurstSize) * multiplier)
	case RateLimitWebSocket:
		r = rate.Limit(float64(rl.config.WSMessagesPerSecond) * multiplier)
		burst = int(float64(rl.config.WSMessageBurstSize) * multiplier)
	case RateLimitCanvasOps:
		r = rate.Limit(float64(rl.config.CanvasOpsPerSecond) * multiplier)
		burst = int(float64(rl.config.CanvasOpsBurstSize) * multiplier)
	case RateLimitModelInference:
		r = rate.Limit(float64(rl.config.ModelInferencePerMinute) * multiplier / 60.0)
		burst = int(float64(rl.config.ModelInferenceBurstSize) * multiplier)
	case RateLimitPipelineExec:
		r = rate.Limit(float64(rl.config.PipelineExecPerHour) * multiplier / 3600.0)
		burst = int(float64(rl.config.PipelineExecBurstSize) * multiplier)
	case RateLimitAuthentication:
		r = rate.Limit(float64(rl.config.AuthAttemptsPerMinute) / 60.0)
		burst = 1 // Very low burst for auth attempts
	default:
		r = rate.Limit(100) // Default rate
		burst = 10
	}

	if burst < 1 {
		burst = 1
	}

	return rate.NewLimiter(r, burst)
}

func (rl *RateLimiter) getResetDuration(limitType RateLimitType) time.Duration {
	switch limitType {
	case RateLimitAPI:
		return time.Minute
	case RateLimitWebSocket:
		return time.Second
	case RateLimitCanvasOps:
		return time.Second
	case RateLimitModelInference:
		return time.Minute
	case RateLimitPipelineExec:
		return time.Hour
	case RateLimitAuthentication:
		return time.Minute
	default:
		return time.Minute
	}
}

func (rl *RateLimiter) getRetryAfter(limitType RateLimitType) time.Duration {
	switch limitType {
	case RateLimitAPI:
		return 1 * time.Second
	case RateLimitWebSocket:
		return 100 * time.Millisecond
	case RateLimitCanvasOps:
		return 200 * time.Millisecond
	case RateLimitModelInference:
		return 5 * time.Second
	case RateLimitPipelineExec:
		return 1 * time.Minute
	case RateLimitAuthentication:
		return rl.config.AuthLockoutDuration
	default:
		return 1 * time.Second
	}
}

func (rl *RateLimiter) recordSuccessfulRequest(client *ClientLimiter, limitType RateLimitType) {
	client.Score.TotalRequests++
	// Gradually improve reputation for successful requests
	if client.Score.Score < 1.0 {
		client.Score.Score += 0.001
		if client.Score.Score > 1.0 {
			client.Score.Score = 1.0
		}
	}
	client.Score.LastUpdated = time.Now()
}

func (rl *RateLimiter) recordFailedRequest(client *ClientLimiter, limitType RateLimitType) {
	client.Score.TotalRequests++
	client.Score.FailedRequests++
	
	// Degrade reputation for failed requests
	client.Score.Score -= 0.01
	if client.Score.Score < 0.1 {
		client.Score.Score = 0.1
	}
	client.Score.LastUpdated = time.Now()
}

func (rl *RateLimiter) recordSuspiciousEvent(client *ClientLimiter) {
	client.Score.SuspiciousEvents++
	client.Score.Score -= 0.05
	if client.Score.Score < 0.1 {
		client.Score.Score = 0.1
	}
	client.Score.LastUpdated = time.Now()
}

func (rl *RateLimiter) isBlocked(ip string) bool {
	rl.banMutex.RLock()
	defer rl.banMutex.RUnlock()
	
	banExpiry, banned := rl.blocklist[ip]
	if !banned {
		return false
	}
	
	if time.Now().After(banExpiry) {
		// Ban expired, remove it
		delete(rl.blocklist, ip)
		return false
	}
	
	return true
}

func (rl *RateLimiter) getBanTimeRemaining(ip string) time.Duration {
	rl.banMutex.RLock()
	defer rl.banMutex.RUnlock()
	
	banExpiry, banned := rl.blocklist[ip]
	if !banned {
		return 0
	}
	
	remaining := time.Until(banExpiry)
	if remaining < 0 {
		return 0
	}
	
	return remaining
}

func (rl *RateLimiter) getConnectionCount(ip string) int {
	// This would typically be implemented with a connection tracker
	// For now, we'll use a simple counter
	count := 0
	for _, client := range rl.limiters {
		if client.IP == ip {
			count++
		}
	}
	return count
}

func (rl *RateLimiter) isRapidFireOperation(client *ClientLimiter, operationType string) bool {
	// Check if the same operation type is being performed too rapidly
	counter := client.Counters[operationType]
	if counter == nil {
		counter = &Counter{
			Minute: make(map[int64]int),
			Hour:   make(map[int64]int),
			Day:    make(map[int64]int),
		}
		client.Counters[operationType] = counter
	}
	
	now := time.Now()
	minute := now.Unix() / 60
	
	counter.mutex.Lock()
	defer counter.mutex.Unlock()
	
	counter.Minute[minute]++
	
	// Consider rapid-fire if more than 30 operations per minute
	return counter.Minute[minute] > 30
}

func (rl *RateLimiter) handleSuspiciousActivity(client *ClientLimiter) {
	// Temporarily ban the IP if score is too low
	if client.Score.Score < rl.config.SuspiciousThreshold {
		rl.BanIP(client.IP, rl.config.BanDuration)
	}
}

func (rl *RateLimiter) cleanup() {
	ticker := time.NewTicker(5 * time.Minute)
	defer ticker.Stop()
	
	for range ticker.C {
		rl.cleanupExpiredClients()
		rl.cleanupExpiredBans()
	}
}

func (rl *RateLimiter) cleanupExpiredClients() {
	rl.mutex.Lock()
	defer rl.mutex.Unlock()
	
	cutoff := time.Now().Add(-1 * time.Hour)
	for key, client := range rl.limiters {
		if client.LastSeen.Before(cutoff) {
			delete(rl.limiters, key)
		}
	}
}

func (rl *RateLimiter) cleanupExpiredBans() {
	rl.banMutex.Lock()
	defer rl.banMutex.Unlock()
	
	now := time.Now()
	for ip, expiry := range rl.blocklist {
		if now.After(expiry) {
			delete(rl.blocklist, ip)
		}
	}
}

// NewBehavioralAnalyzer creates a new behavioral analyzer
func NewBehavioralAnalyzer(enabled bool) *BehavioralAnalyzer {
	analyzer := &BehavioralAnalyzer{
		enabled:            enabled,
		suspiciousPatterns: make(map[string]func(*ClientLimiter) bool),
	}
	
	if enabled {
		analyzer.registerDefaultPatterns()
	}
	
	return analyzer
}

// IsSuspicious checks if a client's behavior is suspicious
func (ba *BehavioralAnalyzer) IsSuspicious(client *ClientLimiter) bool {
	if !ba.enabled {
		return false
	}
	
	ba.mutex.RLock()
	defer ba.mutex.RUnlock()
	
	for _, pattern := range ba.suspiciousPatterns {
		if pattern(client) {
			return true
		}
	}
	
	return false
}

func (ba *BehavioralAnalyzer) registerDefaultPatterns() {
	// High failure rate
	ba.suspiciousPatterns["high_failure_rate"] = func(client *ClientLimiter) bool {
		if client.Score.TotalRequests < 100 {
			return false
		}
		failureRate := float64(client.Score.FailedRequests) / float64(client.Score.TotalRequests)
		return failureRate > 0.5
	}
	
	// Too many suspicious events
	ba.suspiciousPatterns["suspicious_events"] = func(client *ClientLimiter) bool {
		return client.Score.SuspiciousEvents > 10
	}
	
	// Reputation score too low
	ba.suspiciousPatterns["low_reputation"] = func(client *ClientLimiter) bool {
		return client.Score.Score < 0.2
	}
}

// ExtractClientIP extracts the real client IP from request headers
func ExtractClientIP(headers map[string]string, remoteAddr string) string {
	// Check X-Forwarded-For header
	if xff := headers["X-Forwarded-For"]; xff != "" {
		// Take the first IP in the chain
		ips := strings.Split(xff, ",")
		if len(ips) > 0 {
			ip := strings.TrimSpace(ips[0])
			if net.ParseIP(ip) != nil {
				return ip
			}
		}
	}
	
	// Check X-Real-IP header
	if xri := headers["X-Real-IP"]; xri != "" {
		if net.ParseIP(xri) != nil {
			return xri
		}
	}
	
	// Check CF-Connecting-IP (Cloudflare)
	if cfip := headers["CF-Connecting-IP"]; cfip != "" {
		if net.ParseIP(cfip) != nil {
			return cfip
		}
	}
	
	// Fall back to remote address
	if host, _, err := net.SplitHostPort(remoteAddr); err == nil {
		return host
	}
	
	return remoteAddr
}
