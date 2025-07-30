// Package performance provides comprehensive performance testing for the Models MCP Server
package performance

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/url"
	"sync"
	"testing"
	"time"

	"github.com/gorilla/websocket"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// WebSocketLoadTestConfig defines configuration for WebSocket load testing
type WebSocketLoadTestConfig struct {
	ServerURL           string        `json:"server_url"`
	MaxConnections      int           `json:"max_connections"`
	MessagesPerSecond   int           `json:"messages_per_second"`
	TestDuration        time.Duration `json:"test_duration"`
	ConnectionTimeout   time.Duration `json:"connection_timeout"`
	MessageTimeout      time.Duration `json:"message_timeout"`
	RampUpDuration      time.Duration `json:"ramp_up_duration"`
	ConcurrentCanvases  int           `json:"concurrent_canvases"`
	EnableCollaboration bool          `json:"enable_collaboration"`
}

// LoadTestMetrics tracks performance metrics during load testing
type LoadTestMetrics struct {
	ConnectionsEstablished int64         `json:"connections_established"`
	ConnectionsFailed      int64         `json:"connections_failed"`
	MessagesTransmitted    int64         `json:"messages_transmitted"`
	MessagesReceived       int64         `json:"messages_received"`
	MessagesFailed         int64         `json:"messages_failed"`
	AverageLatency         time.Duration `json:"average_latency"`
	MaxLatency             time.Duration `json:"max_latency"`
	MinLatency             time.Duration `json:"min_latency"`
	ThroughputMsgPerSec    float64       `json:"throughput_msg_per_sec"`
	ErrorRate              float64       `json:"error_rate"`
	MemoryUsageMB          float64       `json:"memory_usage_mb"`
	CPUUsagePercent        float64       `json:"cpu_usage_percent"`
	mutex                  sync.RWMutex
}

// WebSocketClient represents a single WebSocket client for load testing
type WebSocketClient struct {
	ID         int
	Connection *websocket.Conn
	Config     *WebSocketLoadTestConfig
	Metrics    *LoadTestMetrics
	CanvasID   string
	UserID     string
	IsActive   bool
	mutex      sync.RWMutex
}

// CanvasMessage represents a canvas collaboration message
type CanvasMessage struct {
	Type      string                 `json:"type"`
	CanvasID  string                 `json:"canvas_id"`
	UserID    string                 `json:"user_id"`
	Operation map[string]interface{} `json:"operation,omitempty"`
	Timestamp time.Time              `json:"timestamp"`
	MessageID string                 `json:"message_id"`
}

// TestWebSocketLoadBasic performs basic WebSocket load testing
func TestWebSocketLoadBasic(t *testing.T) {
	config := &WebSocketLoadTestConfig{
		ServerURL:           "ws://localhost:8081/ws",
		MaxConnections:      100,
		MessagesPerSecond:   50,
		TestDuration:        30 * time.Second,
		ConnectionTimeout:   5 * time.Second,
		MessageTimeout:      2 * time.Second,
		RampUpDuration:      5 * time.Second,
		ConcurrentCanvases:  10,
		EnableCollaboration: true,
	}

	metrics := &LoadTestMetrics{
		MinLatency: time.Hour, // Initialize with high value
	}

	ctx, cancel := context.WithTimeout(context.Background(), config.TestDuration+config.RampUpDuration)
	defer cancel()

	t.Logf("Starting WebSocket load test with %d connections", config.MaxConnections)
	
	err := runWebSocketLoadTest(ctx, config, metrics)
	require.NoError(t, err, "Load test should complete without errors")

	// Validate performance targets
	assert.LessOrEqual(t, metrics.AverageLatency, 100*time.Millisecond, 
		"Average latency should be less than 100ms, got %v", metrics.AverageLatency)
	
	assert.GreaterOrEqual(t, metrics.ThroughputMsgPerSec, 40.0, 
		"Throughput should be at least 40 msg/sec, got %.2f", metrics.ThroughputMsgPerSec)
	
	assert.LessOrEqual(t, metrics.ErrorRate, 0.05, 
		"Error rate should be less than 5%%, got %.2f%%", metrics.ErrorRate*100)

	t.Logf("Load test completed successfully:")
	t.Logf("  Connections: %d established, %d failed", 
		metrics.ConnectionsEstablished, metrics.ConnectionsFailed)
	t.Logf("  Messages: %d sent, %d received, %d failed", 
		metrics.MessagesTransmitted, metrics.MessagesReceived, metrics.MessagesFailed)
	t.Logf("  Latency: avg=%v, min=%v, max=%v", 
		metrics.AverageLatency, metrics.MinLatency, metrics.MaxLatency)
	t.Logf("  Throughput: %.2f msg/sec", metrics.ThroughputMsgPerSec)
	t.Logf("  Error rate: %.2f%%", metrics.ErrorRate*100)
}

// TestWebSocketLoadHeavy performs heavy load testing with 1000+ connections
func TestWebSocketLoadHeavy(t *testing.T) {
	if testing.Short() {
		t.Skip("Skipping heavy load test in short mode")
	}

	config := &WebSocketLoadTestConfig{
		ServerURL:           "ws://localhost:8081/ws",
		MaxConnections:      1000,
		MessagesPerSecond:   200,
		TestDuration:        60 * time.Second,
		ConnectionTimeout:   10 * time.Second,
		MessageTimeout:      5 * time.Second,
		RampUpDuration:      15 * time.Second,
		ConcurrentCanvases:  50,
		EnableCollaboration: true,
	}

	metrics := &LoadTestMetrics{
		MinLatency: time.Hour,
	}

	ctx, cancel := context.WithTimeout(context.Background(), config.TestDuration+config.RampUpDuration)
	defer cancel()

	t.Logf("Starting HEAVY WebSocket load test with %d connections", config.MaxConnections)
	
	err := runWebSocketLoadTest(ctx, config, metrics)
	require.NoError(t, err, "Heavy load test should complete without errors")

	// More relaxed targets for heavy load
	assert.LessOrEqual(t, metrics.AverageLatency, 200*time.Millisecond, 
		"Average latency should be less than 200ms under heavy load, got %v", metrics.AverageLatency)
	
	assert.GreaterOrEqual(t, metrics.ThroughputMsgPerSec, 150.0, 
		"Throughput should be at least 150 msg/sec under heavy load, got %.2f", metrics.ThroughputMsgPerSec)
	
	assert.LessOrEqual(t, metrics.ErrorRate, 0.10, 
		"Error rate should be less than 10%% under heavy load, got %.2f%%", metrics.ErrorRate*100)

	t.Logf("Heavy load test completed:")
	t.Logf("  Target: 1000+ concurrent connections achieved: %d", metrics.ConnectionsEstablished)
	t.Logf("  Performance: %.2f msg/sec throughput", metrics.ThroughputMsgPerSec)
	t.Logf("  Reliability: %.2f%% error rate", metrics.ErrorRate*100)
}

// runWebSocketLoadTest executes the actual load test
func runWebSocketLoadTest(ctx context.Context, config *WebSocketLoadTestConfig, metrics *LoadTestMetrics) error {
	var wg sync.WaitGroup
	clients := make([]*WebSocketClient, config.MaxConnections)
	
	// Ramp up connections gradually
	connectionsPerSecond := config.MaxConnections / int(config.RampUpDuration.Seconds())
	if connectionsPerSecond < 1 {
		connectionsPerSecond = 1
	}

	ticker := time.NewTicker(time.Second / time.Duration(connectionsPerSecond))
	defer ticker.Stop()

	connectedClients := 0
	startTime := time.Now()

	// Create connections with gradual ramp-up
	go func() {
		defer ticker.Stop()
		for i := 0; i < config.MaxConnections && ctx.Err() == nil; i++ {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				wg.Add(1)
				go func(clientID int) {
					defer wg.Done()
					client, err := createWebSocketClient(clientID, config, metrics)
					if err != nil {
						metrics.incrementConnectionsFailed()
						log.Printf("Failed to create client %d: %v", clientID, err)
						return
					}
					clients[clientID] = client
					metrics.incrementConnectionsEstablished()
					connectedClients++

					// Start client message loop
					if config.EnableCollaboration {
						go client.runCollaborationLoop(ctx)
					} else {
						go client.runBasicMessageLoop(ctx)
					}
				}(i)
			}
		}
	}()

	// Wait for test duration
	testTimer := time.NewTimer(config.TestDuration)
	defer testTimer.Stop()

	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-testTimer.C:
		// Test completed
	}

	// Calculate final metrics
	endTime := time.Now()
	testDuration := endTime.Sub(startTime)
	
	metrics.mutex.Lock()
	if metrics.MessagesTransmitted > 0 {
		metrics.ThroughputMsgPerSec = float64(metrics.MessagesTransmitted) / testDuration.Seconds()
		totalMessages := metrics.MessagesTransmitted + metrics.MessagesFailed
		if totalMessages > 0 {
			metrics.ErrorRate = float64(metrics.MessagesFailed) / float64(totalMessages)
		}
	}
	metrics.mutex.Unlock()

	// Close all connections
	for _, client := range clients {
		if client != nil {
			client.Close()
		}
	}

	wg.Wait()
	return nil
}

// createWebSocketClient creates a new WebSocket client for load testing
func createWebSocketClient(id int, config *WebSocketLoadTestConfig, metrics *LoadTestMetrics) (*WebSocketClient, error) {
	u, err := url.Parse(config.ServerURL)
	if err != nil {
		return nil, fmt.Errorf("invalid server URL: %w", err)
	}

	dialer := websocket.Dialer{
		HandshakeTimeout: config.ConnectionTimeout,
	}

	conn, _, err := dialer.Dial(u.String(), nil)
	if err != nil {
		return nil, fmt.Errorf("failed to connect: %w", err)
	}

	client := &WebSocketClient{
		ID:         id,
		Connection: conn,
		Config:     config,
		Metrics:    metrics,
		CanvasID:   fmt.Sprintf("canvas_%d", id%config.ConcurrentCanvases),
		UserID:     fmt.Sprintf("user_%d", id),
		IsActive:   true,
	}

	return client, nil
}

// runBasicMessageLoop runs a basic message sending loop
func (c *WebSocketClient) runBasicMessageLoop(ctx context.Context) {
	defer c.Close()

	ticker := time.NewTicker(time.Second / time.Duration(c.Config.MessagesPerSecond))
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			if !c.IsActive {
				return
			}

			message := CanvasMessage{
				Type:      "ping",
				CanvasID:  c.CanvasID,
				UserID:    c.UserID,
				Timestamp: time.Now(),
				MessageID: fmt.Sprintf("msg_%d_%d", c.ID, time.Now().UnixNano()),
			}

			if err := c.sendMessage(message); err != nil {
				c.Metrics.incrementMessagesFailed()
				continue
			}
			c.Metrics.incrementMessagesTransmitted()
		}
	}
}

// runCollaborationLoop runs a collaboration simulation loop
func (c *WebSocketClient) runCollaborationLoop(ctx context.Context) {
	defer c.Close()

	ticker := time.NewTicker(time.Second / time.Duration(c.Config.MessagesPerSecond))
	defer ticker.Stop()

	operationTypes := []string{"canvas_element_add", "canvas_element_update", "canvas_element_delete", "cursor_move"}

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			if !c.IsActive {
				return
			}

			opType := operationTypes[c.ID%len(operationTypes)]
			operation := c.generateCanvasOperation(opType)

			message := CanvasMessage{
				Type:      "canvas_operation",
				CanvasID:  c.CanvasID,
				UserID:    c.UserID,
				Operation: operation,
				Timestamp: time.Now(),
				MessageID: fmt.Sprintf("msg_%d_%d", c.ID, time.Now().UnixNano()),
			}

			if err := c.sendMessage(message); err != nil {
				c.Metrics.incrementMessagesFailed()
				continue
			}
			c.Metrics.incrementMessagesTransmitted()
		}
	}
}

// generateCanvasOperation generates a realistic canvas operation
func (c *WebSocketClient) generateCanvasOperation(opType string) map[string]interface{} {
	switch opType {
	case "canvas_element_add":
		return map[string]interface{}{
			"type":      "add",
			"element":   map[string]interface{}{
				"id":   fmt.Sprintf("element_%d_%d", c.ID, time.Now().UnixNano()),
				"type": "model_node",
				"x":    float64(c.ID % 800),
				"y":    float64((c.ID * 13) % 600),
				"config": map[string]interface{}{
					"model": "gpt-4o",
					"temperature": 0.7,
				},
			},
		}
	case "canvas_element_update":
		return map[string]interface{}{
			"type": "update",
			"element_id": fmt.Sprintf("element_%d", c.ID),
			"changes": map[string]interface{}{
				"x": float64(c.ID % 800),
				"y": float64((c.ID * 17) % 600),
			},
		}
	case "canvas_element_delete":
		return map[string]interface{}{
			"type": "delete",
			"element_id": fmt.Sprintf("element_%d", c.ID),
		}
	case "cursor_move":
		return map[string]interface{}{
			"type": "cursor",
			"x": float64(c.ID % 800),
			"y": float64((c.ID * 19) % 600),
		}
	default:
		return map[string]interface{}{
			"type": "unknown",
		}
	}
}

// sendMessage sends a message and measures latency
func (c *WebSocketClient) sendMessage(message CanvasMessage) error {
	startTime := time.Now()
	
	c.Connection.SetWriteDeadline(time.Now().Add(c.Config.MessageTimeout))
	err := c.Connection.WriteJSON(message)
	
	if err == nil {
		latency := time.Since(startTime)
		c.Metrics.updateLatency(latency)
	}
	
	return err
}

// Close closes the WebSocket connection
func (c *WebSocketClient) Close() {
	c.mutex.Lock()
	defer c.mutex.Unlock()
	
	c.IsActive = false
	if c.Connection != nil {
		c.Connection.Close()
	}
}

// Metrics helper methods with thread safety
func (m *LoadTestMetrics) incrementConnectionsEstablished() {
	m.mutex.Lock()
	defer m.mutex.Unlock()
	m.ConnectionsEstablished++
}

func (m *LoadTestMetrics) incrementConnectionsFailed() {
	m.mutex.Lock()
	defer m.mutex.Unlock()
	m.ConnectionsFailed++
}

func (m *LoadTestMetrics) incrementMessagesTransmitted() {
	m.mutex.Lock()
	defer m.mutex.Unlock()
	m.MessagesTransmitted++
}

func (m *LoadTestMetrics) incrementMessagesReceived() {
	m.mutex.Lock()
	defer m.mutex.Unlock()
	m.MessagesReceived++
}

func (m *LoadTestMetrics) incrementMessagesFailed() {
	m.mutex.Lock()
	defer m.mutex.Unlock()
	m.MessagesFailed++
}

func (m *LoadTestMetrics) updateLatency(latency time.Duration) {
	m.mutex.Lock()
	defer m.mutex.Unlock()
	
	if latency > m.MaxLatency {
		m.MaxLatency = latency
	}
	if latency < m.MinLatency {
		m.MinLatency = latency
	}
	
	// Simple moving average for demonstration
	// In production, use more sophisticated latency tracking
	if m.AverageLatency == 0 {
		m.AverageLatency = latency
	} else {
		m.AverageLatency = (m.AverageLatency + latency) / 2
	}
}
