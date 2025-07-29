// Package security provides WebSocket-specific security middleware
// for protecting real-time collaboration features.
package security

import (
	"fmt"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

// WebSocketSecurityConfig configures WebSocket security settings
type WebSocketSecurityConfig struct {
	// Authentication
	RequireAuthentication   bool     `yaml:"require_authentication"`
	AllowedTokenTypes      []string  `yaml:"allowed_token_types"`
	
	// Origin validation
	AllowedOrigins         []string  `yaml:"allowed_origins"`
	StrictOriginCheck      bool      `yaml:"strict_origin_check"`
	
	// Connection limits
	MaxConnectionsPerUser  int       `yaml:"max_connections_per_user"`
	MaxConnectionsPerIP    int       `yaml:"max_connections_per_ip"`
	MaxConnectionsGlobal   int       `yaml:"max_connections_global"`
	
	// Message validation
	MaxMessageSize         int64     `yaml:"max_message_size"`
	MaxMessagesPerSecond   int       `yaml:"max_messages_per_second"`
	RequireMessageValidation bool    `yaml:"require_message_validation"`
	
	// Canvas-specific security
	RequireCanvasPermissions bool    `yaml:"require_canvas_permissions"`
	ValidateCanvasOperations bool    `yaml:"validate_canvas_operations"`
	
	// Rate limiting
	EnableRateLimiting     bool      `yaml:"enable_rate_limiting"`
	EnableAnomalyDetection bool      `yaml:"enable_anomaly_detection"`
	
	// Timeouts
	HandshakeTimeout       time.Duration `yaml:"handshake_timeout"`
	ReadTimeout            time.Duration `yaml:"read_timeout"`
	WriteTimeout           time.Duration `yaml:"write_timeout"`
	PingInterval           time.Duration `yaml:"ping_interval"`
	PongTimeout            time.Duration `yaml:"pong_timeout"`
}

// WebSocketSecurity provides security middleware for WebSocket connections
type WebSocketSecurity struct {
	config           WebSocketSecurityConfig
	authManager      *AuthManager
	rateLimiter      *RateLimiter
	anomalyDetector  *AnomalyDetector
	connectionTracker *ConnectionTracker
	upgrader         websocket.Upgrader
}

// ConnectionTracker tracks active WebSocket connections
type ConnectionTracker struct {
	connections      map[string]*ConnectionInfo
	userConnections  map[string]int    // userID -> count
	ipConnections    map[string]int    // IP -> count
	globalCount      int
	mutex           sync.RWMutex
}

// ConnectionInfo holds information about a WebSocket connection
type ConnectionInfo struct {
	ID               string            `json:"id"`
	UserID           string            `json:"user_id"`
	IP               string            `json:"ip"`
	UserAgent        string            `json:"user_agent"`
	ConnectedAt      time.Time         `json:"connected_at"`
	LastActivity     time.Time         `json:"last_activity"`
	MessageCount     int64             `json:"message_count"`
	CanvasRooms      []string          `json:"canvas_rooms"`
	Permissions      []string          `json:"permissions"`
	IsAuthenticated  bool              `json:"is_authenticated"`
	Metadata         map[string]string `json:"metadata"`
}

// WebSocketMessage represents a validated WebSocket message
type WebSocketMessage struct {
	Type      string                 `json:"type"`
	Payload   map[string]interface{} `json:"payload"`
	Timestamp time.Time              `json:"timestamp"`
	UserID    string                 `json:"user_id"`
	SessionID string                 `json:"session_id"`
}

// NewWebSocketSecurity creates a new WebSocket security middleware
func NewWebSocketSecurity(config WebSocketSecurityConfig, authManager *AuthManager, rateLimiter *RateLimiter, anomalyDetector *AnomalyDetector) *WebSocketSecurity {
	// Set default values
	if config.MaxConnectionsPerUser == 0 {
		config.MaxConnectionsPerUser = 5
	}
	if config.MaxConnectionsPerIP == 0 {
		config.MaxConnectionsPerIP = 10
	}
	if config.MaxConnectionsGlobal == 0 {
		config.MaxConnectionsGlobal = 10000
	}
	if config.MaxMessageSize == 0 {
		config.MaxMessageSize = 1024 * 1024 // 1MB
	}
	if config.MaxMessagesPerSecond == 0 {
		config.MaxMessagesPerSecond = 100
	}
	if config.HandshakeTimeout == 0 {
		config.HandshakeTimeout = 10 * time.Second
	}
	if config.ReadTimeout == 0 {
		config.ReadTimeout = 60 * time.Second
	}
	if config.WriteTimeout == 0 {
		config.WriteTimeout = 10 * time.Second
	}
	if config.PingInterval == 0 {
		config.PingInterval = 30 * time.Second
	}
	if config.PongTimeout == 0 {
		config.PongTimeout = 10 * time.Second
	}

	wss := &WebSocketSecurity{
		config:          config,
		authManager:     authManager,
		rateLimiter:     rateLimiter,
		anomalyDetector: anomalyDetector,
		connectionTracker: &ConnectionTracker{
			connections:     make(map[string]*ConnectionInfo),
			userConnections: make(map[string]int),
			ipConnections:   make(map[string]int),
		},
		upgrader: websocket.Upgrader{
			HandshakeTimeout: config.HandshakeTimeout,
			CheckOrigin:      func(r *http.Request) bool { return true }, // Will be overridden
		},
	}

	// Configure the upgrader
	wss.upgrader.CheckOrigin = wss.checkOrigin
	wss.upgrader.ReadBufferSize = 1024
	wss.upgrader.WriteBufferSize = 1024

	return wss
}

// SecureUpgrade performs a secure WebSocket upgrade with full security checks
func (wss *WebSocketSecurity) SecureUpgrade(w http.ResponseWriter, r *http.Request) (*websocket.Conn, *ConnectionInfo, error) {
	// Extract client information
	clientIP := ExtractClientIP(wss.getHeaders(r), r.RemoteAddr)
	userAgent := r.UserAgent()

	// Step 1: Validate origin
	if wss.config.StrictOriginCheck {
		if !wss.checkOrigin(r) {
			return nil, nil, fmt.Errorf("origin not allowed")
		}
	}

	// Step 2: Check connection limits
	if err := wss.checkConnectionLimits(clientIP, ""); err != nil {
		return nil, nil, fmt.Errorf("connection limit exceeded: %w", err)
	}

	// Step 3: Authenticate if required
	var claims *Claims
	var userID string
	if wss.config.RequireAuthentication {
		token := wss.extractTokenFromRequest(r)
		if token == "" {
			return nil, nil, fmt.Errorf("authentication required")
		}

		var err error
		claims, err = wss.authManager.ValidateToken(token)
		if err != nil {
			return nil, nil, fmt.Errorf("invalid token: %w", err)
		}

		// Check token type
		if !wss.isAllowedTokenType(string(claims.TokenType)) {
			return nil, nil, fmt.Errorf("token type not allowed for WebSocket")
		}

		userID = claims.UserID

		// Check user-specific connection limits
		if err := wss.checkConnectionLimits(clientIP, userID); err != nil {
			return nil, nil, fmt.Errorf("user connection limit exceeded: %w", err)
		}
	}

	// Step 4: Check rate limits
	if wss.config.EnableRateLimiting && wss.rateLimiter != nil {
		result := wss.rateLimiter.CheckWebSocketConnection(clientIP, userID)
		if !result.Allowed {
			return nil, nil, fmt.Errorf("rate limit exceeded: %s", result.Reason)
		}
	}

	// Step 5: Record security event for anomaly detection
	if wss.config.EnableAnomalyDetection && wss.anomalyDetector != nil {
		event := &SecurityEvent{
			ID:        generateID(),
			Type:      "websocket_connection",
			Source:    clientIP,
			Timestamp: time.Now(),
			IP:        clientIP,
			UserID:    userID,
			UserAgent: userAgent,
			Success:   true,
			Metadata: map[string]interface{}{
				"user_agent": userAgent,
				"origin":     r.Header.Get("Origin"),
			},
		}
		wss.anomalyDetector.ProcessEvent(event)
	}

	// Step 6: Perform the upgrade
	conn, err := wss.upgrader.Upgrade(w, r, nil)
	if err != nil {
		return nil, nil, fmt.Errorf("failed to upgrade connection: %w", err)
	}

	// Step 7: Create connection info and track it
	connInfo := &ConnectionInfo{
		ID:              generateID(),
		UserID:          userID,
		IP:              clientIP,
		UserAgent:       userAgent,
		ConnectedAt:     time.Now(),
		LastActivity:    time.Now(),
		MessageCount:    0,
		CanvasRooms:     []string{},
		Permissions:     []string{},
		IsAuthenticated: claims != nil,
		Metadata:        make(map[string]string),
	}

	if claims != nil {
		connInfo.Permissions = claims.Permissions
		connInfo.CanvasRooms = claims.CanvasRooms
	}

	wss.connectionTracker.AddConnection(connInfo)

	// Step 8: Configure connection settings
	conn.SetReadLimit(wss.config.MaxMessageSize)
	conn.SetReadDeadline(time.Now().Add(wss.config.ReadTimeout))
	conn.SetPongHandler(func(string) error {
		conn.SetReadDeadline(time.Now().Add(wss.config.ReadTimeout))
		return nil
	})

	return conn, connInfo, nil
}

// ValidateMessage validates an incoming WebSocket message
func (wss *WebSocketSecurity) ValidateMessage(connInfo *ConnectionInfo, messageType int, data []byte) (*WebSocketMessage, error) {
	// Update connection activity
	connInfo.LastActivity = time.Now()
	connInfo.MessageCount++

	// Check message size
	if int64(len(data)) > wss.config.MaxMessageSize {
		return nil, fmt.Errorf("message too large: %d bytes (max: %d)", len(data), wss.config.MaxMessageSize)
	}

	// Check rate limits
	if wss.config.EnableRateLimiting && wss.rateLimiter != nil {
		result := wss.rateLimiter.CheckRateLimit(nil, connInfo.IP, connInfo.UserID, RateLimitWebSocket)
		if !result.Allowed {
			return nil, fmt.Errorf("message rate limit exceeded: %s", result.Reason)
		}
	}

	// Record message event for anomaly detection
	if wss.config.EnableAnomalyDetection && wss.anomalyDetector != nil {
		event := &SecurityEvent{
			ID:        generateID(),
			Type:      "websocket_message",
			Source:    connInfo.IP,
			Timestamp: time.Now(),
			IP:        connInfo.IP,
			UserID:    connInfo.UserID,
			Success:   true,
			Size:      int64(len(data)),
			Metadata: map[string]interface{}{
				"message_type": messageType,
				"connection_id": connInfo.ID,
			},
		}
		wss.anomalyDetector.ProcessEvent(event)
	}

	// Parse and validate message structure if required
	if wss.config.RequireMessageValidation {
		// This would implement message structure validation
		// For now, we'll return a basic message structure
		return &WebSocketMessage{
			Type:      "unknown",
			Payload:   make(map[string]interface{}),
			Timestamp: time.Now(),
			UserID:    connInfo.UserID,
		}, nil
	}

	return &WebSocketMessage{
		Type:      "raw",
		Payload:   map[string]interface{}{"data": string(data)},
		Timestamp: time.Now(),
		UserID:    connInfo.UserID,
	}, nil
}

// ValidateCanvasOperation validates a canvas-specific operation
func (wss *WebSocketSecurity) ValidateCanvasOperation(connInfo *ConnectionInfo, operation map[string]interface{}) error {
	if !wss.config.ValidateCanvasOperations {
		return nil
	}

	// Check canvas permissions
	if wss.config.RequireCanvasPermissions {
		canvasRoom, ok := operation["canvas_room"].(string)
		if !ok {
			return fmt.Errorf("canvas_room is required")
		}

		if !wss.hasCanvasAccess(connInfo, canvasRoom) {
			return fmt.Errorf("access denied to canvas room: %s", canvasRoom)
		}
	}

	// Check operation-specific rate limits
	if wss.config.EnableRateLimiting && wss.rateLimiter != nil {
		operationType := "unknown"
		if opType, ok := operation["type"].(string); ok {
			operationType = opType
		}

		result := wss.rateLimiter.CheckCanvasOperation(connInfo.IP, connInfo.UserID, operationType)
		if !result.Allowed {
			return fmt.Errorf("canvas operation rate limit exceeded: %s", result.Reason)
		}
	}

	// Record canvas operation for anomaly detection
	if wss.config.EnableAnomalyDetection && wss.anomalyDetector != nil {
		event := &SecurityEvent{
			ID:        generateID(),
			Type:      "canvas_operation",
			Source:    connInfo.IP,
			Timestamp: time.Now(),
			IP:        connInfo.IP,
			UserID:    connInfo.UserID,
			Success:   true,
			Metadata: map[string]interface{}{
				"operation_type": operation["type"],
				"canvas_room":    operation["canvas_room"],
				"connection_id":  connInfo.ID,
			},
		}
		wss.anomalyDetector.ProcessEvent(event)
	}

	return nil
}

// DisconnectConnection handles secure disconnection of a WebSocket connection
func (wss *WebSocketSecurity) DisconnectConnection(connInfo *ConnectionInfo) {
	wss.connectionTracker.RemoveConnection(connInfo.ID)
}

// GetConnectionStats returns statistics about active connections
func (wss *WebSocketSecurity) GetConnectionStats() map[string]interface{} {
	return wss.connectionTracker.GetStats()
}

// Private helper methods

func (wss *WebSocketSecurity) checkOrigin(r *http.Request) bool {
	if len(wss.config.AllowedOrigins) == 0 {
		return true // Allow all origins if none specified
	}

	origin := r.Header.Get("Origin")
	if origin == "" {
		return !wss.config.StrictOriginCheck
	}

	for _, allowedOrigin := range wss.config.AllowedOrigins {
		if origin == allowedOrigin || allowedOrigin == "*" {
			return true
		}
		// Check for wildcard patterns
		if strings.HasPrefix(allowedOrigin, "*.") && strings.HasSuffix(origin, allowedOrigin[1:]) {
			return true
		}
	}

	return false
}

func (wss *WebSocketSecurity) checkConnectionLimits(ip, userID string) error {
	stats := wss.connectionTracker.GetStats()

	// Check global limit
	if globalCount, ok := stats["global_connections"].(int); ok {
		if globalCount >= wss.config.MaxConnectionsGlobal {
			return fmt.Errorf("global connection limit exceeded")
		}
	}

	// Check IP limit
	if ipCounts, ok := stats["ip_connections"].(map[string]int); ok {
		if count, exists := ipCounts[ip]; exists && count >= wss.config.MaxConnectionsPerIP {
			return fmt.Errorf("IP connection limit exceeded")
		}
	}

	// Check user limit (if authenticated)
	if userID != "" {
		if userCounts, ok := stats["user_connections"].(map[string]int); ok {
			if count, exists := userCounts[userID]; exists && count >= wss.config.MaxConnectionsPerUser {
				return fmt.Errorf("user connection limit exceeded")
			}
		}
	}

	return nil
}

func (wss *WebSocketSecurity) extractTokenFromRequest(r *http.Request) string {
	// Check Authorization header
	auth := r.Header.Get("Authorization")
	if strings.HasPrefix(auth, "Bearer ") {
		return strings.TrimPrefix(auth, "Bearer ")
	}

	// Check query parameter
	return r.URL.Query().Get("token")
}

func (wss *WebSocketSecurity) isAllowedTokenType(tokenType string) bool {
	if len(wss.config.AllowedTokenTypes) == 0 {
		return true // Allow all types if none specified
	}

	for _, allowedType := range wss.config.AllowedTokenTypes {
		if tokenType == allowedType {
			return true
		}
	}
	return false
}

func (wss *WebSocketSecurity) hasCanvasAccess(connInfo *ConnectionInfo, canvasRoom string) bool {
	for _, room := range connInfo.CanvasRooms {
		if room == canvasRoom || room == "*" {
			return true
		}
	}
	return false
}

func (wss *WebSocketSecurity) getHeaders(r *http.Request) map[string]string {
	headers := make(map[string]string)
	for name, values := range r.Header {
		if len(values) > 0 {
			headers[name] = values[0]
		}
	}
	return headers
}

// ConnectionTracker methods

func (ct *ConnectionTracker) AddConnection(connInfo *ConnectionInfo) {
	ct.mutex.Lock()
	defer ct.mutex.Unlock()

	ct.connections[connInfo.ID] = connInfo
	ct.globalCount++

	if connInfo.UserID != "" {
		ct.userConnections[connInfo.UserID]++
	}
	ct.ipConnections[connInfo.IP]++
}

func (ct *ConnectionTracker) RemoveConnection(connectionID string) {
	ct.mutex.Lock()
	defer ct.mutex.Unlock()

	connInfo, exists := ct.connections[connectionID]
	if !exists {
		return
	}

	delete(ct.connections, connectionID)
	ct.globalCount--

	if connInfo.UserID != "" {
		ct.userConnections[connInfo.UserID]--
		if ct.userConnections[connInfo.UserID] <= 0 {
			delete(ct.userConnections, connInfo.UserID)
		}
	}

	ct.ipConnections[connInfo.IP]--
	if ct.ipConnections[connInfo.IP] <= 0 {
		delete(ct.ipConnections, connInfo.IP)
	}
}

func (ct *ConnectionTracker) GetConnection(connectionID string) *ConnectionInfo {
	ct.mutex.RLock()
	defer ct.mutex.RUnlock()
	return ct.connections[connectionID]
}

func (ct *ConnectionTracker) GetStats() map[string]interface{} {
	ct.mutex.RLock()
	defer ct.mutex.RUnlock()

	return map[string]interface{}{
		"global_connections": ct.globalCount,
		"user_connections":   ct.userConnections,
		"ip_connections":     ct.ipConnections,
		"total_tracked":      len(ct.connections),
	}
}

func (ct *ConnectionTracker) GetConnectionsByUser(userID string) []*ConnectionInfo {
	ct.mutex.RLock()
	defer ct.mutex.RUnlock()

	var connections []*ConnectionInfo
	for _, conn := range ct.connections {
		if conn.UserID == userID {
			connections = append(connections, conn)
		}
	}
	return connections
}

func (ct *ConnectionTracker) GetConnectionsByIP(ip string) []*ConnectionInfo {
	ct.mutex.RLock()
	defer ct.mutex.RUnlock()

	var connections []*ConnectionInfo
	for _, conn := range ct.connections {
		if conn.IP == ip {
			connections = append(connections, conn)
		}
	}
	return connections
}
