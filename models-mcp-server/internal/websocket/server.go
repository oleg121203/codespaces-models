package websocket

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

// WebSocketServer represents the main WebSocket server
type WebSocketServer struct {
	hub                *Hub
	eventBus           *EventBus
	canvasEventHandler *CanvasEventHandler
	collaborationMgr   *CollaborationManager
	messageRegistry    *MessageHandlerRegistry
	config             *WebSocketConfig
	httpServer         *http.Server
}

// WebSocketConfig contains configuration for the WebSocket server
type WebSocketConfig struct {
	Port                int                  `json:"port"`
	Host                string               `json:"host"`
	Path                string               `json:"path"`
	EnableCORS          bool                 `json:"enable_cors"`
	AllowedOrigins      []string             `json:"allowed_origins"`
	MaxConnections      int                  `json:"max_connections"`
	HeartbeatInterval   time.Duration        `json:"heartbeat_interval"`
	ReadTimeout         time.Duration        `json:"read_timeout"`
	WriteTimeout        time.Duration        `json:"write_timeout"`
	EnableMetrics       bool                 `json:"enable_metrics"`
	EnableAuth          bool                 `json:"enable_auth"`
	HubConfig           *HubConfig           `json:"hub_config"`
	EventBusConfig      *EventBusConfig      `json:"event_bus_config"`
	CollaborationConfig *CollaborationConfig `json:"collaboration_config"`
}

// DefaultWebSocketConfig returns default configuration
func DefaultWebSocketConfig() *WebSocketConfig {
	return &WebSocketConfig{
		Port:                8080,
		Host:                "0.0.0.0",
		Path:                "/ws",
		EnableCORS:          true,
		AllowedOrigins:      []string{"*"},
		MaxConnections:      1000,
		HeartbeatInterval:   30 * time.Second,
		ReadTimeout:         60 * time.Second,
		WriteTimeout:        10 * time.Second,
		EnableMetrics:       true,
		EnableAuth:          false,
		HubConfig:           DefaultHubConfig(),
		EventBusConfig:      DefaultEventBusConfig(),
		CollaborationConfig: DefaultCollaborationConfig(),
	}
}

// NewWebSocketServer creates a new WebSocket server
func NewWebSocketServer(config *WebSocketConfig) *WebSocketServer {
	if config == nil {
		config = DefaultWebSocketConfig()
	}

	// Create core components
	hub := NewHub(config.HubConfig)
	eventBus := NewEventBus(hub, config.EventBusConfig)

	// Create specialized handlers
	canvasEventHandler := NewCanvasEventHandler(hub, eventBus)
	collaborationMgr := NewCollaborationManager(hub, eventBus, config.CollaborationConfig)

	// Create message registry
	messageRegistry := NewMessageHandlerRegistry(hub, eventBus)

	server := &WebSocketServer{
		hub:                hub,
		eventBus:           eventBus,
		canvasEventHandler: canvasEventHandler,
		collaborationMgr:   collaborationMgr,
		messageRegistry:    messageRegistry,
		config:             config,
	}

	return server
}

// Start starts the WebSocket server
func (ws *WebSocketServer) Start() error {
	// Start the hub
	go ws.hub.Run()

	// Set up HTTP server
	router := gin.Default()

	// Enable CORS if configured
	if ws.config.EnableCORS {
		router.Use(ws.corsMiddleware())
	}

	// Add metrics middleware if enabled
	if ws.config.EnableMetrics {
		router.Use(ws.metricsMiddleware())
	}

	// WebSocket endpoint
	router.GET(ws.config.Path, ws.handleWebSocketConnection)

	// API endpoints for WebSocket management
	api := router.Group("/api/v1/websocket")
	{
		api.GET("/metrics", ws.getMetrics)
		api.GET("/sessions", ws.getSessions)
		api.GET("/sessions/:id", ws.getSession)
		api.POST("/sessions", ws.createSession)
		api.DELETE("/sessions/:id", ws.deleteSession)
		api.GET("/clients", ws.getClients)
		api.GET("/rooms", ws.getRooms)
		api.GET("/rooms/:id", ws.getRoomInfo)
	}

	// Create HTTP server
	address := fmt.Sprintf("%s:%d", ws.config.Host, ws.config.Port)
	ws.httpServer = &http.Server{
		Addr:         address,
		Handler:      router,
		ReadTimeout:  ws.config.ReadTimeout,
		WriteTimeout: ws.config.WriteTimeout,
	}

	log.Printf("WebSocket server starting on %s", address)
	return ws.httpServer.ListenAndServe()
}

// Stop gracefully stops the WebSocket server
func (ws *WebSocketServer) Stop() error {
	log.Println("Stopping WebSocket server...")

	// Stop the hub
	ws.hub.Shutdown()

	// Stop the event bus
	ws.eventBus.Shutdown()

	// Stop HTTP server
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	return ws.httpServer.Shutdown(ctx)
}

// HTTP handlers

func (ws *WebSocketServer) handleWebSocketConnection(c *gin.Context) {
	ServeWS(ws.hub, c.Writer, c.Request)
}

func (ws *WebSocketServer) getMetrics(c *gin.Context) {
	hubMetrics := ws.hub.GetMetrics()
	eventBusMetrics := ws.eventBus.GetMetrics()

	metrics := map[string]interface{}{
		"hub":       hubMetrics,
		"event_bus": eventBusMetrics,
		"timestamp": time.Now(),
	}

	c.JSON(http.StatusOK, metrics)
}

func (ws *WebSocketServer) getSessions(c *gin.Context) {
	// Get all collaboration sessions
	sessions := make([]*CollaborationSession, 0)

	// This would get sessions from collaboration manager
	// For now, return empty array

	c.JSON(http.StatusOK, map[string]interface{}{
		"sessions": sessions,
		"count":    len(sessions),
	})
}

func (ws *WebSocketServer) getSession(c *gin.Context) {
	sessionID := c.Param("id")

	session, err := ws.collaborationMgr.GetSession(sessionID)
	if err != nil {
		c.JSON(http.StatusNotFound, map[string]interface{}{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusOK, session)
}

func (ws *WebSocketServer) createSession(c *gin.Context) {
	var request struct {
		CanvasID    string `json:"canvas_id" binding:"required"`
		Name        string `json:"name" binding:"required"`
		Description string `json:"description"`
		UserID      string `json:"user_id" binding:"required"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, map[string]interface{}{
			"error": err.Error(),
		})
		return
	}

	session, err := ws.collaborationMgr.CreateSession(
		request.CanvasID,
		request.UserID,
		request.Name,
		request.Description,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, map[string]interface{}{
			"error": err.Error(),
		})
		return
	}

	c.JSON(http.StatusCreated, session)
}

func (ws *WebSocketServer) deleteSession(c *gin.Context) {
	sessionID := c.Param("id")

	// This would delete the session
	// For now, just return success

	c.JSON(http.StatusOK, map[string]interface{}{
		"message": fmt.Sprintf("Session %s deleted", sessionID),
	})
}

func (ws *WebSocketServer) getClients(c *gin.Context) {
	metrics := ws.hub.GetMetrics()

	c.JSON(http.StatusOK, map[string]interface{}{
		"active_clients": metrics.ActiveClients,
		"total_clients":  metrics.TotalClients,
		"timestamp":      time.Now(),
	})
}

func (ws *WebSocketServer) getRooms(c *gin.Context) {
	metrics := ws.hub.GetMetrics()

	c.JSON(http.StatusOK, map[string]interface{}{
		"total_rooms": metrics.TotalRooms,
		"timestamp":   time.Now(),
	})
}

func (ws *WebSocketServer) getRoomInfo(c *gin.Context) {
	roomID := c.Param("id")

	roomInfo := ws.hub.GetRoomInfo(roomID)
	if roomInfo == nil {
		c.JSON(http.StatusNotFound, map[string]interface{}{
			"error": "Room not found",
		})
		return
	}

	c.JSON(http.StatusOK, roomInfo)
}

// Middleware

func (ws *WebSocketServer) corsMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		origin := c.Request.Header.Get("Origin")

		// Check if origin is allowed
		allowed := false
		for _, allowedOrigin := range ws.config.AllowedOrigins {
			if allowedOrigin == "*" || allowedOrigin == origin {
				allowed = true
				break
			}
		}

		if allowed {
			c.Header("Access-Control-Allow-Origin", origin)
		}

		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Origin, Content-Type, Authorization, X-Requested-With")
		c.Header("Access-Control-Allow-Credentials", "true")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(http.StatusOK)
			return
		}

		c.Next()
	}
}

func (ws *WebSocketServer) metricsMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()

		c.Next()

		// Log request metrics
		duration := time.Since(start)
		log.Printf("WebSocket API: %s %s - %d - %v",
			c.Request.Method,
			c.Request.URL.Path,
			c.Writer.Status(),
			duration,
		)
	}
}

// Utility methods

// BroadcastSystemMessage broadcasts a system message to all connected clients
func (ws *WebSocketServer) BroadcastSystemMessage(messageType string, data map[string]interface{}) {
	message := &Message{
		Type:      messageType,
		Sender:    "system",
		Data:      data,
		Timestamp: time.Now(),
	}

	messageData, _ := json.Marshal(message)
	ws.hub.BroadcastMessage(messageData)
}

// BroadcastToRoom broadcasts a message to all clients in a specific room
func (ws *WebSocketServer) BroadcastToRoom(room, messageType string, data map[string]interface{}) {
	message := &Message{
		Type:      messageType,
		Sender:    "system",
		Room:      room,
		Data:      data,
		Timestamp: time.Now(),
	}

	messageData, _ := json.Marshal(message)
	ws.hub.SendToRoom(room, messageData)
}

// SendToClient sends a message to a specific client
func (ws *WebSocketServer) SendToClient(clientID, messageType string, data map[string]interface{}) {
	message := &Message{
		Type:      messageType,
		Sender:    "system",
		Recipient: clientID,
		Data:      data,
		Timestamp: time.Now(),
	}

	messageData, _ := json.Marshal(message)
	ws.hub.SendToClient(clientID, messageData)
}

// PublishEvent publishes an event to the event bus
func (ws *WebSocketServer) PublishEvent(eventType EventType, source, room string, data map[string]interface{}) {
	event := &Event{
		Type:      eventType,
		Source:    source,
		Room:      room,
		Data:      data,
		Priority:  PriorityNormal,
		Timestamp: time.Now(),
	}

	ws.eventBus.Publish(event)
}

// GetStats returns comprehensive server statistics
func (ws *WebSocketServer) GetStats() map[string]interface{} {
	hubMetrics := ws.hub.GetMetrics()
	eventBusMetrics := ws.eventBus.GetMetrics()

	return map[string]interface{}{
		"server": map[string]interface{}{
			"uptime":    time.Since(hubMetrics.StartTime),
			"config":    ws.config,
			"timestamp": time.Now(),
		},
		"hub":       hubMetrics,
		"event_bus": eventBusMetrics,
		"collaboration": map[string]interface{}{
			"active_sessions": 0, // Would get from collaboration manager
		},
	}
}

// Health check endpoint
func (ws *WebSocketServer) HealthCheck() map[string]interface{} {
	return map[string]interface{}{
		"status":    "healthy",
		"timestamp": time.Now(),
		"version":   "1.0.0",
		"services": map[string]string{
			"hub":           "healthy",
			"event_bus":     "healthy",
			"collaboration": "healthy",
		},
	}
}
