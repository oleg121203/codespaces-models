package websocket

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

const (
	// Time allowed to write a message to the peer
	writeWait = 10 * time.Second

	// Time allowed to read the next pong message from the peer
	pongWait = 60 * time.Second

	// Send pings to peer with this period. Must be less than pongWait
	pingPeriod = (pongWait * 9) / 10

	// Maximum message size allowed from peer
	maxMessageSize = 8192
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  4096,
	WriteBufferSize: 4096,
	CheckOrigin: func(r *http.Request) bool {
		// Allow connections from any origin for now
		// In production, implement proper origin checking
		return true
	},
}

// Client represents a WebSocket client connection
type Client struct {
	// The websocket connection
	conn *websocket.Conn

	// Buffered channel of outbound messages
	send chan []byte

	// Client unique identifier
	ID string

	// User information
	UserID    string
	UserEmail string
	UserName  string

	// Client metadata
	UserAgent   string
	IPAddress   string
	ConnectedAt time.Time

	// Rooms the client has joined
	rooms map[string]bool

	// Hub reference
	hub *Hub

	// Client configuration
	config *ClientConfig

	// Mutex for thread safety
	mutex sync.RWMutex

	// Authentication state
	authenticated bool
	authToken     string
	permissions   []string
}

// ClientConfig contains configuration for WebSocket clients
type ClientConfig struct {
	ReadTimeout     time.Duration `json:"read_timeout"`
	WriteTimeout    time.Duration `json:"write_timeout"`
	PingInterval    time.Duration `json:"ping_interval"`
	MaxMessageSize  int64         `json:"max_message_size"`
	EnableHeartbeat bool          `json:"enable_heartbeat"`
	RequireAuth     bool          `json:"require_auth"`
}

// ClientInfo represents client information for API responses
type ClientInfo struct {
	ID            string    `json:"id"`
	UserID        string    `json:"user_id"`
	UserEmail     string    `json:"user_email"`
	UserName      string    `json:"user_name"`
	UserAgent     string    `json:"user_agent"`
	IPAddress     string    `json:"ip_address"`
	ConnectedAt   time.Time `json:"connected_at"`
	Rooms         []string  `json:"rooms"`
	Authenticated bool      `json:"authenticated"`
}

// AuthRequest represents an authentication request
type AuthRequest struct {
	Token string `json:"token"`
	Type  string `json:"type"` // "jwt", "api_key", etc.
}

// AuthResponse represents an authentication response
type AuthResponse struct {
	Success     bool     `json:"success"`
	UserID      string   `json:"user_id,omitempty"`
	UserEmail   string   `json:"user_email,omitempty"`
	UserName    string   `json:"user_name,omitempty"`
	Permissions []string `json:"permissions,omitempty"`
	Error       string   `json:"error,omitempty"`
}

// DefaultClientConfig returns default configuration for clients
func DefaultClientConfig() *ClientConfig {
	return &ClientConfig{
		ReadTimeout:     pongWait,
		WriteTimeout:    writeWait,
		PingInterval:    pingPeriod,
		MaxMessageSize:  maxMessageSize,
		EnableHeartbeat: true,
		RequireAuth:     false,
	}
}

// NewClient creates a new WebSocket client
func NewClient(hub *Hub, conn *websocket.Conn, id string, config *ClientConfig) *Client {
	if config == nil {
		config = DefaultClientConfig()
	}

	return &Client{
		conn:        conn,
		send:        make(chan []byte, 256),
		ID:          id,
		ConnectedAt: time.Now(),
		rooms:       make(map[string]bool),
		hub:         hub,
		config:      config,
	}
}

// ServeWS handles websocket requests from the peer
func ServeWS(hub *Hub, w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("WebSocket upgrade failed: %v", err)
		return
	}

	// Generate client ID (in production, use proper ID generation)
	clientID := generateClientID()

	// Extract client metadata
	client := NewClient(hub, conn, clientID, nil)
	client.UserAgent = r.UserAgent()
	client.IPAddress = getClientIP(r)

	// Register client with hub
	hub.RegisterClient(client)

	// Start client goroutines
	go client.writePump()
	go client.readPump()
}

// readPump pumps messages from the websocket connection to the hub
func (c *Client) readPump() {
	defer func() {
		c.hub.UnregisterClient(c)
		c.conn.Close()
	}()

	c.conn.SetReadLimit(c.config.MaxMessageSize)
	c.conn.SetReadDeadline(time.Now().Add(c.config.ReadTimeout))
	c.conn.SetPongHandler(func(string) error {
		c.conn.SetReadDeadline(time.Now().Add(c.config.ReadTimeout))
		return nil
	})

	for {
		_, message, err := c.conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("WebSocket error: %v", err)
			}
			break
		}

		// Process message through hub
		if err := c.hub.ProcessMessage(c, message); err != nil {
			log.Printf("Message processing error: %v", err)
		}
	}
}

// writePump pumps messages from the hub to the websocket connection
func (c *Client) writePump() {
	ticker := time.NewTicker(c.config.PingInterval)
	defer func() {
		ticker.Stop()
		c.conn.Close()
	}()

	for {
		select {
		case message, ok := <-c.send:
			c.conn.SetWriteDeadline(time.Now().Add(c.config.WriteTimeout))
			if !ok {
				// The hub closed the channel
				c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			w, err := c.conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}
			w.Write(message)

			// Add queued messages to the current websocket message
			n := len(c.send)
			for i := 0; i < n; i++ {
				w.Write([]byte{'\n'})
				w.Write(<-c.send)
			}

			if err := w.Close(); err != nil {
				return
			}

		case <-ticker.C:
			c.conn.SetWriteDeadline(time.Now().Add(c.config.WriteTimeout))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

// SendMessage sends a message to the client
func (c *Client) SendMessage(message *Message) error {
	data, err := json.Marshal(message)
	if err != nil {
		return err
	}

	select {
	case c.send <- data:
		return nil
	default:
		// Client's send channel is full
		return ErrClientBufferFull
	}
}

// Authenticate authenticates the client
func (c *Client) Authenticate(token string) (*AuthResponse, error) {
	// TODO: Implement proper authentication
	// This is a placeholder implementation

	response := &AuthResponse{
		Success:     true,
		UserID:      "user123",
		UserEmail:   "user@example.com",
		UserName:    "Test User",
		Permissions: []string{"read", "write"},
	}

	c.mutex.Lock()
	c.authenticated = true
	c.authToken = token
	c.UserID = response.UserID
	c.UserEmail = response.UserEmail
	c.UserName = response.UserName
	c.permissions = response.Permissions
	c.mutex.Unlock()

	return response, nil
}

// HasPermission checks if the client has a specific permission
func (c *Client) HasPermission(permission string) bool {
	c.mutex.RLock()
	defer c.mutex.RUnlock()

	if !c.authenticated {
		return false
	}

	for _, perm := range c.permissions {
		if perm == permission || perm == "*" {
			return true
		}
	}
	return false
}

// GetInfo returns client information
func (c *Client) GetInfo() *ClientInfo {
	c.mutex.RLock()
	defer c.mutex.RUnlock()

	rooms := make([]string, 0, len(c.rooms))
	for room := range c.rooms {
		rooms = append(rooms, room)
	}

	return &ClientInfo{
		ID:            c.ID,
		UserID:        c.UserID,
		UserEmail:     c.UserEmail,
		UserName:      c.UserName,
		UserAgent:     c.UserAgent,
		IPAddress:     c.IPAddress,
		ConnectedAt:   c.ConnectedAt,
		Rooms:         rooms,
		Authenticated: c.authenticated,
	}
}

// Close closes the client connection
func (c *Client) Close() error {
	close(c.send)
	return c.conn.Close()
}

// IsConnected checks if the client is still connected
func (c *Client) IsConnected() bool {
	// Simple check - in production, implement proper connection health check
	select {
	case <-c.send:
		return false
	default:
		return true
	}
}

// Helper functions

func generateClientID() string {
	// Simple ID generation - in production, use UUID or similar
	return time.Now().Format("20060102150405") + "-" + "client"
}

func getClientIP(r *http.Request) string {
	// Check for forwarded IP headers
	if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
		return xff
	}
	if xri := r.Header.Get("X-Real-IP"); xri != "" {
		return xri
	}
	return r.RemoteAddr
}

// Custom errors
var (
	ErrClientBufferFull = fmt.Errorf("client send buffer is full")
	ErrClientNotAuth    = fmt.Errorf("client is not authenticated")
	ErrInvalidMessage   = fmt.Errorf("invalid message format")
)
