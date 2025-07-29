package websocket

import (
	"context"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

func TestWebSocketServer(t *testing.T) {
	// Create test server
	gin.SetMode(gin.TestMode)

	config := DefaultWebSocketConfig()
	config.Port = 0 // Use random port for testing

	server := NewWebSocketServer(config)

	// Create test router
	router := gin.New()
	router.GET("/ws", server.handleWebSocketConnection)

	// Start test HTTP server
	testServer := httptest.NewServer(router)
	defer testServer.Close()

	// Convert HTTP URL to WebSocket URL
	wsURL := "ws" + strings.TrimPrefix(testServer.URL, "http") + "/ws"

	// Test WebSocket connection
	dialer := websocket.Dialer{}
	conn, _, err := dialer.Dial(wsURL, nil)
	if err != nil {
		t.Fatalf("Failed to connect to WebSocket: %v", err)
	}
	defer conn.Close()

	// Test ping message
	pingMsg := map[string]interface{}{
		"type": "ping",
		"data": map[string]interface{}{
			"timestamp": time.Now(),
		},
	}

	if err := conn.WriteJSON(pingMsg); err != nil {
		t.Fatalf("Failed to send ping message: %v", err)
	}

	// Read response
	var response map[string]interface{}
	if err := conn.ReadJSON(&response); err != nil {
		t.Fatalf("Failed to read response: %v", err)
	}

	// Check if we got a welcome message or pong
	if response["type"] != "welcome" && response["type"] != "pong" {
		t.Errorf("Expected welcome or pong message, got: %v", response["type"])
	}

	t.Logf("WebSocket test successful, received: %v", response["type"])
}

func TestHubOperations(t *testing.T) {
	config := DefaultHubConfig()
	config.MaxClients = 2

	hub := NewHub(config)

	// Start hub in background
	go hub.Run()
	defer hub.Shutdown()

	// Test metrics
	metrics := hub.GetMetrics()
	if metrics == nil {
		t.Fatal("Hub metrics should not be nil")
	}

	if metrics.ActiveClients != 0 {
		t.Errorf("Expected 0 active clients, got %d", metrics.ActiveClients)
	}

	t.Logf("Hub test successful, metrics: active_clients=%d", metrics.ActiveClients)
}

func TestEventBus(t *testing.T) {
	hub := NewHub(DefaultHubConfig())
	eventBus := NewEventBus(hub, DefaultEventBusConfig())
	defer eventBus.Shutdown()

	// Test event publishing
	event := &Event{
		Type:   EventTypeCanvasOperation,
		Source: "test",
		Data: map[string]interface{}{
			"test": "data",
		},
		Priority: PriorityNormal,
	}

	err := eventBus.Publish(event)
	if err != nil {
		t.Fatalf("Failed to publish event: %v", err)
	}

	// Give some time for processing
	time.Sleep(100 * time.Millisecond)

	// Test metrics
	metrics := eventBus.GetMetrics()
	if metrics.EventsPublished == 0 {
		t.Error("Expected at least 1 published event")
	}

	t.Logf("EventBus test successful, events_published=%d", metrics.EventsPublished)
}

func TestCollaborationManager(t *testing.T) {
	hub := NewHub(DefaultHubConfig())
	eventBus := NewEventBus(hub, DefaultEventBusConfig())
	collabMgr := NewCollaborationManager(hub, eventBus, DefaultCollaborationConfig())

	// Test session creation
	session, err := collabMgr.CreateSession("test-canvas", "user1", "Test Session", "Test Description")
	if err != nil {
		t.Fatalf("Failed to create session: %v", err)
	}

	if session.ID == "" {
		t.Error("Session ID should not be empty")
	}

	if session.CanvasID != "test-canvas" {
		t.Errorf("Expected canvas ID 'test-canvas', got '%s'", session.CanvasID)
	}

	// Test joining session
	participant, err := collabMgr.JoinSession(session.ID, "user2", "User 2", "user2@example.com")
	if err != nil {
		t.Fatalf("Failed to join session: %v", err)
	}

	if participant.UserID != "user2" {
		t.Errorf("Expected user ID 'user2', got '%s'", participant.UserID)
	}

	// Test getting session
	retrievedSession, err := collabMgr.GetSession(session.ID)
	if err != nil {
		t.Fatalf("Failed to get session: %v", err)
	}

	if len(retrievedSession.Participants) != 1 {
		t.Errorf("Expected 1 participant, got %d", len(retrievedSession.Participants))
	}

	t.Logf("Collaboration test successful, session_id=%s, participants=%d",
		session.ID, len(retrievedSession.Participants))
}

func TestCanvasEventHandler(t *testing.T) {
	hub := NewHub(DefaultHubConfig())
	eventBus := NewEventBus(hub, DefaultEventBusConfig())
	canvasHandler := NewCanvasEventHandler(hub, eventBus)

	// Test canvas operation event
	event := &Event{
		Type:   EventTypeCanvasOperation,
		Source: "test-client",
		Room:   "test-canvas",
		Data: map[string]interface{}{
			"canvas_id": "test-canvas",
			"operation": map[string]interface{}{
				"type":       "create",
				"element_id": "element-1",
				"data":       map[string]interface{}{"x": 100, "y": 200},
			},
			"user_id": "user1",
		},
		Priority: PriorityHigh,
	}

	ctx := context.Background()
	err := canvasHandler.HandleEvent(ctx, event)
	if err != nil {
		t.Fatalf("Failed to handle canvas event: %v", err)
	}

	t.Logf("Canvas event handler test successful")
}

func TestOperationalTransform(t *testing.T) {
	ot := NewOperationalTransform()

	// Create test operations
	op1 := &CollaborativeOperation{
		ID:        "op1",
		SessionID: "session1",
		UserID:    "user1",
		Version:   1,
		Operation: &CanvasOperation{
			Type:      OpTypeCreate,
			ElementID: "element-1",
			Data:      map[string]interface{}{"x": 100, "y": 200},
		},
		Timestamp: time.Now(),
	}

	op2 := &CollaborativeOperation{
		ID:        "op2",
		SessionID: "session1",
		UserID:    "user2",
		Version:   1,
		Operation: &CanvasOperation{
			Type:      OpTypeUpdate,
			ElementID: "element-1",
			Data:      map[string]interface{}{"x": 150, "y": 250},
		},
		Timestamp: time.Now().Add(time.Millisecond),
	}

	// Test transformation
	transformed, err := ot.transformPair(op1, op2)
	if err != nil {
		t.Fatalf("Failed to transform operations: %v", err)
	}

	if transformed == nil {
		t.Fatal("Transformed operation should not be nil")
	}

	if len(transformed.Dependencies) == 0 {
		t.Error("Transformed operation should have dependencies")
	}

	t.Logf("Operational transform test successful, dependencies=%v", transformed.Dependencies)
}

// Benchmark tests
func BenchmarkEventPublishing(b *testing.B) {
	hub := NewHub(DefaultHubConfig())
	eventBus := NewEventBus(hub, DefaultEventBusConfig())
	defer eventBus.Shutdown()

	event := &Event{
		Type:     EventTypeCanvasOperation,
		Source:   "benchmark",
		Data:     map[string]interface{}{"test": "data"},
		Priority: PriorityNormal,
	}

	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		eventBus.Publish(event)
	}
}

func BenchmarkOperationalTransform(b *testing.B) {
	ot := NewOperationalTransform()

	op1 := &CollaborativeOperation{
		ID:        "op1",
		SessionID: "session1",
		UserID:    "user1",
		Version:   1,
		Operation: &CanvasOperation{
			Type:      OpTypeCreate,
			ElementID: "element-1",
			Data:      map[string]interface{}{"x": 100, "y": 200},
		},
		Timestamp: time.Now(),
	}

	op2 := &CollaborativeOperation{
		ID:        "op2",
		SessionID: "session1",
		UserID:    "user2",
		Version:   1,
		Operation: &CanvasOperation{
			Type:      OpTypeUpdate,
			ElementID: "element-1",
			Data:      map[string]interface{}{"x": 150, "y": 250},
		},
		Timestamp: time.Now().Add(time.Millisecond),
	}

	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		ot.TransformPair(op1, op2)
	}
}
