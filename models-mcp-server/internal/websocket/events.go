package websocket

import (
	"context"
	"encoding/json"
	"fmt"
	"sync"
	"time"
)

// EventType represents the type of WebSocket event
type EventType string

const (
	// System events
	EventTypeClientConnected    EventType = "client_connected"
	EventTypeClientDisconnected EventType = "client_disconnected"
	EventTypeRoomCreated        EventType = "room_created"
	EventTypeRoomDestroyed      EventType = "room_destroyed"
	EventTypeClientJoinedRoom   EventType = "client_joined_room"
	EventTypeClientLeftRoom     EventType = "client_left_room"

	// Canvas events
	EventTypeCanvasCreated   EventType = "canvas_created"
	EventTypeCanvasUpdated   EventType = "canvas_updated"
	EventTypeCanvasDeleted   EventType = "canvas_deleted"
	EventTypeCanvasStateSync EventType = "canvas_state_sync"
	EventTypeCanvasOperation EventType = "canvas_operation"

	// Pipeline events
	EventTypePipelineStarted  EventType = "pipeline_started"
	EventTypePipelineProgress EventType = "pipeline_progress"
	EventTypePipelineComplete EventType = "pipeline_complete"
	EventTypePipelineError    EventType = "pipeline_error"

	// Model events
	EventTypeModelSelected EventType = "model_selected"
	EventTypeModelResponse EventType = "model_response"
	EventTypeModelError    EventType = "model_error"

	// Collaboration events
	EventTypeCursorMove   EventType = "cursor_move"
	EventTypeUserTyping   EventType = "user_typing"
	EventTypeUserPresence EventType = "user_presence"
	EventTypeLiveEdit     EventType = "live_edit"

	// System metrics events
	EventTypeMetricsUpdate EventType = "metrics_update"
	EventTypeHealthCheck   EventType = "health_check"
	EventTypeSystemAlert   EventType = "system_alert"
)

// Event represents a WebSocket event
type Event struct {
	ID        string                 `json:"id"`
	Type      EventType              `json:"type"`
	Source    string                 `json:"source"`
	Target    string                 `json:"target,omitempty"`
	Room      string                 `json:"room,omitempty"`
	Data      map[string]interface{} `json:"data"`
	Metadata  map[string]interface{} `json:"metadata,omitempty"`
	Timestamp time.Time              `json:"timestamp"`
	Priority  EventPriority          `json:"priority"`
}

// EventPriority represents event priority levels
type EventPriority int

const (
	PriorityLow EventPriority = iota
	PriorityNormal
	PriorityHigh
	PriorityCritical
)

// EventSubscription represents an event subscription
type EventSubscription struct {
	ID        string      `json:"id"`
	ClientID  string      `json:"client_id"`
	EventType EventType   `json:"event_type"`
	Room      string      `json:"room,omitempty"`
	Filter    EventFilter `json:"filter,omitempty"`
	CreatedAt time.Time   `json:"created_at"`
}

// EventFilter allows filtering events based on criteria
type EventFilter struct {
	Source   []string               `json:"source,omitempty"`
	Target   []string               `json:"target,omitempty"`
	Priority []EventPriority        `json:"priority,omitempty"`
	Metadata map[string]interface{} `json:"metadata,omitempty"`
	DataKeys []string               `json:"data_keys,omitempty"`
}

// EventHandler interface for handling specific event types
type EventHandler interface {
	HandleEvent(ctx context.Context, event *Event) error
	GetEventTypes() []EventType
	GetPriority() EventPriority
}

// EventBus manages event publishing and subscription
type EventBus struct {
	hub           *Hub
	subscriptions map[string]*EventSubscription
	handlers      map[EventType][]EventHandler
	eventQueue    chan *Event
	config        *EventBusConfig
	metrics       *EventBusMetrics
	mutex         sync.RWMutex
	ctx           context.Context
	cancel        context.CancelFunc
}

// EventBusConfig contains configuration for the event bus
type EventBusConfig struct {
	QueueSize         int           `json:"queue_size"`
	WorkerCount       int           `json:"worker_count"`
	ProcessTimeout    time.Duration `json:"process_timeout"`
	RetryAttempts     int           `json:"retry_attempts"`
	RetryDelay        time.Duration `json:"retry_delay"`
	EnableMetrics     bool          `json:"enable_metrics"`
	EnablePersistence bool          `json:"enable_persistence"`
}

// EventBusMetrics tracks event bus performance
type EventBusMetrics struct {
	EventsPublished  int64         `json:"events_published"`
	EventsProcessed  int64         `json:"events_processed"`
	EventsDropped    int64         `json:"events_dropped"`
	HandlersExecuted int64         `json:"handlers_executed"`
	HandlerErrors    int64         `json:"handler_errors"`
	AverageLatency   time.Duration `json:"average_latency"`
	QueueSize        int           `json:"queue_size"`
}

// DefaultEventBusConfig returns default configuration for the event bus
func DefaultEventBusConfig() *EventBusConfig {
	return &EventBusConfig{
		QueueSize:         10000,
		WorkerCount:       5,
		ProcessTimeout:    30 * time.Second,
		RetryAttempts:     3,
		RetryDelay:        1 * time.Second,
		EnableMetrics:     true,
		EnablePersistence: false,
	}
}

// NewEventBus creates a new event bus
func NewEventBus(hub *Hub, config *EventBusConfig) *EventBus {
	if config == nil {
		config = DefaultEventBusConfig()
	}

	ctx, cancel := context.WithCancel(context.Background())

	bus := &EventBus{
		hub:           hub,
		subscriptions: make(map[string]*EventSubscription),
		handlers:      make(map[EventType][]EventHandler),
		eventQueue:    make(chan *Event, config.QueueSize),
		config:        config,
		metrics:       &EventBusMetrics{},
		ctx:           ctx,
		cancel:        cancel,
	}

	// Start worker goroutines
	for i := 0; i < config.WorkerCount; i++ {
		go bus.worker()
	}

	return bus
}

// Publish publishes an event to the bus
func (eb *EventBus) Publish(event *Event) error {
	if event.ID == "" {
		event.ID = generateEventID()
	}
	if event.Timestamp.IsZero() {
		event.Timestamp = time.Now()
	}

	select {
	case eb.eventQueue <- event:
		if eb.config.EnableMetrics {
			eb.metrics.EventsPublished++
		}
		return nil
	case <-eb.ctx.Done():
		return fmt.Errorf("event bus is shutting down")
	default:
		if eb.config.EnableMetrics {
			eb.metrics.EventsDropped++
		}
		return fmt.Errorf("event queue is full")
	}
}

// Subscribe subscribes a client to specific event types
func (eb *EventBus) Subscribe(clientID string, eventType EventType, room string, filter *EventFilter) (*EventSubscription, error) {
	eb.mutex.Lock()
	defer eb.mutex.Unlock()

	subscription := &EventSubscription{
		ID:        generateSubscriptionID(),
		ClientID:  clientID,
		EventType: eventType,
		Room:      room,
		CreatedAt: time.Now(),
	}

	if filter != nil {
		subscription.Filter = *filter
	}

	eb.subscriptions[subscription.ID] = subscription
	return subscription, nil
}

// Unsubscribe removes a subscription
func (eb *EventBus) Unsubscribe(subscriptionID string) error {
	eb.mutex.Lock()
	defer eb.mutex.Unlock()

	delete(eb.subscriptions, subscriptionID)
	return nil
}

// RegisterHandler registers an event handler
func (eb *EventBus) RegisterHandler(handler EventHandler) {
	eb.mutex.Lock()
	defer eb.mutex.Unlock()

	for _, eventType := range handler.GetEventTypes() {
		if eb.handlers[eventType] == nil {
			eb.handlers[eventType] = make([]EventHandler, 0)
		}
		eb.handlers[eventType] = append(eb.handlers[eventType], handler)
	}
}

// GetSubscriptions returns all subscriptions for a client
func (eb *EventBus) GetSubscriptions(clientID string) []*EventSubscription {
	eb.mutex.RLock()
	defer eb.mutex.RUnlock()

	var subscriptions []*EventSubscription
	for _, sub := range eb.subscriptions {
		if sub.ClientID == clientID {
			subscriptions = append(subscriptions, sub)
		}
	}
	return subscriptions
}

// GetMetrics returns current event bus metrics
func (eb *EventBus) GetMetrics() *EventBusMetrics {
	eb.mutex.RLock()
	defer eb.mutex.RUnlock()

	metrics := *eb.metrics
	metrics.QueueSize = len(eb.eventQueue)
	return &metrics
}

// Shutdown gracefully shuts down the event bus
func (eb *EventBus) Shutdown() {
	eb.cancel()
}

// Private methods

func (eb *EventBus) worker() {
	for {
		select {
		case event := <-eb.eventQueue:
			eb.processEvent(event)
		case <-eb.ctx.Done():
			return
		}
	}
}

func (eb *EventBus) processEvent(event *Event) {
	start := time.Now()
	defer func() {
		if eb.config.EnableMetrics {
			eb.metrics.EventsProcessed++
			// Update average latency
			latency := time.Since(start)
			eb.metrics.AverageLatency = (eb.metrics.AverageLatency + latency) / 2
		}
	}()

	// Execute registered handlers
	eb.executeHandlers(event)

	// Distribute to subscribed clients
	eb.distributeToClients(event)
}

func (eb *EventBus) executeHandlers(event *Event) {
	eb.mutex.RLock()
	handlers := eb.handlers[event.Type]
	eb.mutex.RUnlock()

	for _, handler := range handlers {
		func(h EventHandler) {
			defer func() {
				if r := recover(); r != nil {
					if eb.config.EnableMetrics {
						eb.metrics.HandlerErrors++
					}
				}
			}()

			ctx, cancel := context.WithTimeout(eb.ctx, eb.config.ProcessTimeout)
			defer cancel()

			if err := h.HandleEvent(ctx, event); err != nil {
				if eb.config.EnableMetrics {
					eb.metrics.HandlerErrors++
				}
			} else {
				if eb.config.EnableMetrics {
					eb.metrics.HandlersExecuted++
				}
			}
		}(handler)
	}
}

func (eb *EventBus) distributeToClients(event *Event) {
	eb.mutex.RLock()
	defer eb.mutex.RUnlock()

	for _, subscription := range eb.subscriptions {
		if eb.matchesSubscription(event, subscription) {
			// Send to client
			eb.sendEventToClient(subscription.ClientID, event)
		}
	}
}

func (eb *EventBus) matchesSubscription(event *Event, subscription *EventSubscription) bool {
	// Check event type
	if subscription.EventType != event.Type {
		return false
	}

	// Check room if specified
	if subscription.Room != "" && subscription.Room != event.Room {
		return false
	}

	// Apply filters
	return eb.applyEventFilter(event, &subscription.Filter)
}

func (eb *EventBus) applyEventFilter(event *Event, filter *EventFilter) bool {
	if filter == nil {
		return true
	}

	// Check source filter
	if len(filter.Source) > 0 {
		found := false
		for _, source := range filter.Source {
			if source == event.Source {
				found = true
				break
			}
		}
		if !found {
			return false
		}
	}

	// Check target filter
	if len(filter.Target) > 0 && event.Target != "" {
		found := false
		for _, target := range filter.Target {
			if target == event.Target {
				found = true
				break
			}
		}
		if !found {
			return false
		}
	}

	// Check priority filter
	if len(filter.Priority) > 0 {
		found := false
		for _, priority := range filter.Priority {
			if priority == event.Priority {
				found = true
				break
			}
		}
		if !found {
			return false
		}
	}

	return true
}

func (eb *EventBus) sendEventToClient(clientID string, event *Event) {
	// Convert event to message
	message := &Message{
		Type:      "event",
		Sender:    "system",
		Recipient: clientID,
		Data: map[string]interface{}{
			"event": event,
		},
		Timestamp: time.Now(),
	}

	// Send through hub
	eb.hub.SendToClient(clientID, eb.serializeMessage(message))
}

func (eb *EventBus) serializeMessage(message *Message) []byte {
	data, _ := json.Marshal(message)
	return data
}

// Helper functions

func generateEventID() string {
	return fmt.Sprintf("event-%d", time.Now().UnixNano())
}

func generateSubscriptionID() string {
	return fmt.Sprintf("sub-%d", time.Now().UnixNano())
}

// Built-in event handlers

// SystemEventHandler handles system-level events
type SystemEventHandler struct {
	hub *Hub
}

func NewSystemEventHandler(hub *Hub) *SystemEventHandler {
	return &SystemEventHandler{hub: hub}
}

func (seh *SystemEventHandler) HandleEvent(ctx context.Context, event *Event) error {
	switch event.Type {
	case EventTypeClientConnected:
		return seh.handleClientConnected(event)
	case EventTypeClientDisconnected:
		return seh.handleClientDisconnected(event)
	case EventTypeRoomCreated:
		return seh.handleRoomCreated(event)
	case EventTypeRoomDestroyed:
		return seh.handleRoomDestroyed(event)
	}
	return nil
}

func (seh *SystemEventHandler) GetEventTypes() []EventType {
	return []EventType{
		EventTypeClientConnected,
		EventTypeClientDisconnected,
		EventTypeRoomCreated,
		EventTypeRoomDestroyed,
		EventTypeClientJoinedRoom,
		EventTypeClientLeftRoom,
	}
}

func (seh *SystemEventHandler) GetPriority() EventPriority {
	return PriorityNormal
}

func (seh *SystemEventHandler) handleClientConnected(event *Event) error {
	// Log client connection
	clientID := event.Data["client_id"].(string)
	fmt.Printf("Client connected: %s\n", clientID)
	return nil
}

func (seh *SystemEventHandler) handleClientDisconnected(event *Event) error {
	// Log client disconnection
	clientID := event.Data["client_id"].(string)
	fmt.Printf("Client disconnected: %s\n", clientID)
	return nil
}

func (seh *SystemEventHandler) handleRoomCreated(event *Event) error {
	// Log room creation
	room := event.Data["room"].(string)
	fmt.Printf("Room created: %s\n", room)
	return nil
}

func (seh *SystemEventHandler) handleRoomDestroyed(event *Event) error {
	// Log room destruction
	room := event.Data["room"].(string)
	fmt.Printf("Room destroyed: %s\n", room)
	return nil
}

// MetricsEventHandler handles metrics events
type MetricsEventHandler struct {
	hub *Hub
}

func NewMetricsEventHandler(hub *Hub) *MetricsEventHandler {
	return &MetricsEventHandler{hub: hub}
}

func (meh *MetricsEventHandler) HandleEvent(ctx context.Context, event *Event) error {
	switch event.Type {
	case EventTypeMetricsUpdate:
		return meh.handleMetricsUpdate(event)
	case EventTypeHealthCheck:
		return meh.handleHealthCheck(event)
	case EventTypeSystemAlert:
		return meh.handleSystemAlert(event)
	}
	return nil
}

func (meh *MetricsEventHandler) GetEventTypes() []EventType {
	return []EventType{
		EventTypeMetricsUpdate,
		EventTypeHealthCheck,
		EventTypeSystemAlert,
	}
}

func (meh *MetricsEventHandler) GetPriority() EventPriority {
	return PriorityHigh
}

func (meh *MetricsEventHandler) handleMetricsUpdate(event *Event) error {
	// Handle metrics update
	return nil
}

func (meh *MetricsEventHandler) handleHealthCheck(event *Event) error {
	// Handle health check
	return nil
}

func (meh *MetricsEventHandler) handleSystemAlert(event *Event) error {
	// Handle system alert - could send notifications, etc.
	return nil
}
