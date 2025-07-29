package websocket

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"sync"
	"time"
)

// Hub maintains the set of active clients and broadcasts messages to the clients
type Hub struct {
	// Registered clients
	clients map[*Client]bool

	// Inbound messages from the clients
	broadcast chan []byte

	// Register requests from the clients
	register chan *Client

	// Unregister requests from clients
	unregister chan *Client

	// Rooms for organizing clients by context
	rooms map[string]map[*Client]bool

	// Message handlers
	handlers map[string]MessageHandler

	// Hub configuration
	config *HubConfig

	// Metrics
	metrics *HubMetrics

	// Mutex for thread safety
	mutex sync.RWMutex

	// Context for graceful shutdown
	ctx    context.Context
	cancel context.CancelFunc
}

// HubConfig contains configuration for the WebSocket hub
type HubConfig struct {
	MaxClients        int           `json:"max_clients"`
	HeartbeatInterval time.Duration `json:"heartbeat_interval"`
	ReadTimeout       time.Duration `json:"read_timeout"`
	WriteTimeout      time.Duration `json:"write_timeout"`
	BufferSize        int           `json:"buffer_size"`
	EnableMetrics     bool          `json:"enable_metrics"`
	LogLevel          string        `json:"log_level"`
}

// HubMetrics tracks hub performance metrics
type HubMetrics struct {
	TotalClients     int64     `json:"total_clients"`
	ActiveClients    int64     `json:"active_clients"`
	TotalRooms       int64     `json:"total_rooms"`
	MessagesSent     int64     `json:"messages_sent"`
	MessagesReceived int64     `json:"messages_received"`
	Errors           int64     `json:"errors"`
	StartTime        time.Time `json:"start_time"`
	LastActivity     time.Time `json:"last_activity"`
}

// Message represents a WebSocket message
type Message struct {
	Type      string                 `json:"type"`
	Room      string                 `json:"room,omitempty"`
	Sender    string                 `json:"sender,omitempty"`
	Recipient string                 `json:"recipient,omitempty"`
	Data      map[string]interface{} `json:"data,omitempty"`
	Timestamp time.Time              `json:"timestamp"`
	ID        string                 `json:"id,omitempty"`
}

// MessageHandler defines the interface for handling messages
type MessageHandler interface {
	HandleMessage(client *Client, message *Message) error
	GetMessageType() string
}

// DefaultHubConfig returns default configuration for the hub
func DefaultHubConfig() *HubConfig {
	return &HubConfig{
		MaxClients:        1000,
		HeartbeatInterval: 30 * time.Second,
		ReadTimeout:       60 * time.Second,
		WriteTimeout:      10 * time.Second,
		BufferSize:        256,
		EnableMetrics:     true,
		LogLevel:          "info",
	}
}

// NewHub creates a new WebSocket hub
func NewHub(config *HubConfig) *Hub {
	if config == nil {
		config = DefaultHubConfig()
	}

	ctx, cancel := context.WithCancel(context.Background())

	hub := &Hub{
		clients:    make(map[*Client]bool),
		broadcast:  make(chan []byte, config.BufferSize),
		register:   make(chan *Client, config.BufferSize),
		unregister: make(chan *Client, config.BufferSize),
		rooms:      make(map[string]map[*Client]bool),
		handlers:   make(map[string]MessageHandler),
		config:     config,
		metrics: &HubMetrics{
			StartTime: time.Now(),
		},
		ctx:    ctx,
		cancel: cancel,
	}

	// Register built-in handlers
	hub.registerBuiltinHandlers()

	return hub
}

// Run starts the hub and handles client management
func (h *Hub) Run() {
	defer h.cancel()

	// Start heartbeat routine
	heartbeatTicker := time.NewTicker(h.config.HeartbeatInterval)
	defer heartbeatTicker.Stop()

	// Start metrics routine
	var metricsTicker *time.Ticker
	if h.config.EnableMetrics {
		metricsTicker = time.NewTicker(30 * time.Second)
		defer metricsTicker.Stop()
	}

	for {
		select {
		case <-h.ctx.Done():
			log.Println("WebSocket hub shutting down")
			return

		case client := <-h.register:
			h.registerClient(client)

		case client := <-h.unregister:
			h.unregisterClient(client)

		case message := <-h.broadcast:
			h.broadcastMessage(message)

		case <-heartbeatTicker.C:
			h.sendHeartbeat()

		case <-func() <-chan time.Time {
			if metricsTicker != nil {
				return metricsTicker.C
			}
			return make(chan time.Time) // Never fires
		}():
			h.updateMetrics()
		}
	}
}

// RegisterClient registers a new client
func (h *Hub) RegisterClient(client *Client) {
	select {
	case h.register <- client:
	case <-h.ctx.Done():
		log.Println("Failed to register client: hub is shutting down")
	}
}

// UnregisterClient unregisters a client
func (h *Hub) UnregisterClient(client *Client) {
	select {
	case h.unregister <- client:
	case <-h.ctx.Done():
		log.Println("Failed to unregister client: hub is shutting down")
	}
}

// BroadcastMessage broadcasts a message to all clients
func (h *Hub) BroadcastMessage(message []byte) {
	select {
	case h.broadcast <- message:
	case <-h.ctx.Done():
		log.Println("Failed to broadcast message: hub is shutting down")
	}
}

// SendToRoom sends a message to all clients in a specific room
func (h *Hub) SendToRoom(room string, message []byte) {
	h.mutex.RLock()
	roomClients, exists := h.rooms[room]
	h.mutex.RUnlock()

	if !exists {
		return
	}

	for client := range roomClients {
		select {
		case client.send <- message:
		default:
			// Client's send channel is full, close it
			h.UnregisterClient(client)
		}
	}
}

// SendToClient sends a message to a specific client
func (h *Hub) SendToClient(clientID string, message []byte) {
	h.mutex.RLock()
	defer h.mutex.RUnlock()

	for client := range h.clients {
		if client.ID == clientID {
			select {
			case client.send <- message:
			default:
				// Client's send channel is full, close it
				h.UnregisterClient(client)
			}
			break
		}
	}
}

// JoinRoom adds a client to a room
func (h *Hub) JoinRoom(client *Client, room string) {
	h.mutex.Lock()
	defer h.mutex.Unlock()

	if h.rooms[room] == nil {
		h.rooms[room] = make(map[*Client]bool)
	}

	h.rooms[room][client] = true
	client.rooms[room] = true

	// Send room join notification
	message := &Message{
		Type:      "room_joined",
		Room:      room,
		Sender:    "system",
		Recipient: client.ID,
		Data: map[string]interface{}{
			"room":      room,
			"client_id": client.ID,
		},
		Timestamp: time.Now(),
	}

	h.sendMessageToClient(client, message)
}

// LeaveRoom removes a client from a room
func (h *Hub) LeaveRoom(client *Client, room string) {
	h.mutex.Lock()
	defer h.mutex.Unlock()

	if roomClients, exists := h.rooms[room]; exists {
		delete(roomClients, client)
		delete(client.rooms, room)

		// Remove room if empty
		if len(roomClients) == 0 {
			delete(h.rooms, room)
		}
	}
}

// RegisterHandler registers a message handler
func (h *Hub) RegisterHandler(handler MessageHandler) {
	h.handlers[handler.GetMessageType()] = handler
}

// ProcessMessage processes an incoming message from a client
func (h *Hub) ProcessMessage(client *Client, data []byte) error {
	var message Message
	if err := json.Unmarshal(data, &message); err != nil {
		return fmt.Errorf("failed to unmarshal message: %w", err)
	}

	message.Timestamp = time.Now()
	message.Sender = client.ID

	// Update metrics
	if h.config.EnableMetrics {
		h.metrics.MessagesReceived++
		h.metrics.LastActivity = time.Now()
	}

	// Find and execute handler
	if handler, exists := h.handlers[message.Type]; exists {
		return handler.HandleMessage(client, &message)
	}

	// Default handling for unknown message types
	log.Printf("Unknown message type: %s", message.Type)
	return nil
}

// GetMetrics returns current hub metrics
func (h *Hub) GetMetrics() *HubMetrics {
	h.mutex.RLock()
	defer h.mutex.RUnlock()

	// Create a copy to avoid race conditions
	metrics := *h.metrics
	metrics.ActiveClients = int64(len(h.clients))
	metrics.TotalRooms = int64(len(h.rooms))

	return &metrics
}

// GetRoomInfo returns information about a specific room
func (h *Hub) GetRoomInfo(room string) map[string]interface{} {
	h.mutex.RLock()
	defer h.mutex.RUnlock()

	roomClients, exists := h.rooms[room]
	if !exists {
		return nil
	}

	clientIDs := make([]string, 0, len(roomClients))
	for client := range roomClients {
		clientIDs = append(clientIDs, client.ID)
	}

	return map[string]interface{}{
		"room":         room,
		"client_count": len(roomClients),
		"clients":      clientIDs,
	}
}

// Shutdown gracefully shuts down the hub
func (h *Hub) Shutdown() {
	log.Println("Shutting down WebSocket hub...")
	h.cancel()

	// Close all client connections
	h.mutex.RLock()
	for client := range h.clients {
		close(client.send)
	}
	h.mutex.RUnlock()
}

// Private methods

func (h *Hub) registerClient(client *Client) {
	if len(h.clients) >= h.config.MaxClients {
		log.Printf("Max clients reached, rejecting client %s", client.ID)
		close(client.send)
		return
	}

	h.mutex.Lock()
	h.clients[client] = true
	client.rooms = make(map[string]bool)
	h.mutex.Unlock()

	if h.config.EnableMetrics {
		h.metrics.TotalClients++
	}

	log.Printf("Client registered: %s", client.ID)

	// Send welcome message
	welcome := &Message{
		Type:      "welcome",
		Sender:    "system",
		Recipient: client.ID,
		Data: map[string]interface{}{
			"client_id":   client.ID,
			"server_time": time.Now(),
		},
		Timestamp: time.Now(),
	}

	h.sendMessageToClient(client, welcome)
}

func (h *Hub) unregisterClient(client *Client) {
	h.mutex.Lock()
	defer h.mutex.Unlock()

	if _, ok := h.clients[client]; ok {
		delete(h.clients, client)
		close(client.send)

		// Remove client from all rooms
		for room := range client.rooms {
			if roomClients, exists := h.rooms[room]; exists {
				delete(roomClients, client)
				// Remove room if empty
				if len(roomClients) == 0 {
					delete(h.rooms, room)
				}
			}
		}

		log.Printf("Client unregistered: %s", client.ID)
	}
}

func (h *Hub) broadcastMessage(message []byte) {
	h.mutex.RLock()
	defer h.mutex.RUnlock()

	for client := range h.clients {
		select {
		case client.send <- message:
		default:
			// Client's send channel is full, close it
			delete(h.clients, client)
			close(client.send)
		}
	}

	if h.config.EnableMetrics {
		h.metrics.MessagesSent++
	}
}

func (h *Hub) sendHeartbeat() {
	heartbeat := &Message{
		Type:      "heartbeat",
		Sender:    "system",
		Data:      map[string]interface{}{"timestamp": time.Now()},
		Timestamp: time.Now(),
	}

	data, _ := json.Marshal(heartbeat)
	h.BroadcastMessage(data)
}

func (h *Hub) sendMessageToClient(client *Client, message *Message) {
	data, err := json.Marshal(message)
	if err != nil {
		log.Printf("Failed to marshal message: %v", err)
		return
	}

	select {
	case client.send <- data:
	default:
		// Client's send channel is full, close it
		h.UnregisterClient(client)
	}
}

func (h *Hub) updateMetrics() {
	// This could be extended to persist metrics to a database
	// or send them to a monitoring system
	metrics := h.GetMetrics()
	log.Printf("Hub metrics: active_clients=%d, total_rooms=%d, messages_sent=%d, messages_received=%d",
		metrics.ActiveClients, metrics.TotalRooms, metrics.MessagesSent, metrics.MessagesReceived)
}

func (h *Hub) registerBuiltinHandlers() {
	// Register built-in message handlers
	h.RegisterHandler(&PingHandler{})
	h.RegisterHandler(&JoinRoomHandler{hub: h})
	h.RegisterHandler(&LeaveRoomHandler{hub: h})
}

// Built-in message handlers

// PingHandler handles ping messages
type PingHandler struct{}

func (p *PingHandler) HandleMessage(client *Client, message *Message) error {
	response := &Message{
		Type:      "pong",
		Sender:    "system",
		Recipient: client.ID,
		Data:      message.Data,
		Timestamp: time.Now(),
	}

	data, _ := json.Marshal(response)
	select {
	case client.send <- data:
	default:
		// Client disconnected
	}

	return nil
}

func (p *PingHandler) GetMessageType() string {
	return "ping"
}

// JoinRoomHandler handles room join requests
type JoinRoomHandler struct {
	hub *Hub
}

func (j *JoinRoomHandler) HandleMessage(client *Client, message *Message) error {
	room, ok := message.Data["room"].(string)
	if !ok {
		return fmt.Errorf("room parameter required")
	}

	j.hub.JoinRoom(client, room)
	return nil
}

func (j *JoinRoomHandler) GetMessageType() string {
	return "join_room"
}

// LeaveRoomHandler handles room leave requests
type LeaveRoomHandler struct {
	hub *Hub
}

func (l *LeaveRoomHandler) HandleMessage(client *Client, message *Message) error {
	room, ok := message.Data["room"].(string)
	if !ok {
		return fmt.Errorf("room parameter required")
	}

	l.hub.LeaveRoom(client, room)
	return nil
}

func (l *LeaveRoomHandler) GetMessageType() string {
	return "leave_room"
}
