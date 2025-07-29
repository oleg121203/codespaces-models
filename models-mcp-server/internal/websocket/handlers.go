package websocket

import (
	"encoding/json"
	"fmt"
	"time"
)

// MessageHandlerRegistry manages all message handlers
type MessageHandlerRegistry struct {
	handlers map[string]MessageHandler
	hub      *Hub
	eventBus *EventBus
}

// NewMessageHandlerRegistry creates a new message handler registry
func NewMessageHandlerRegistry(hub *Hub, eventBus *EventBus) *MessageHandlerRegistry {
	registry := &MessageHandlerRegistry{
		handlers: make(map[string]MessageHandler),
		hub:      hub,
		eventBus: eventBus,
	}

	// Register built-in handlers
	registry.registerBuiltinHandlers()

	return registry
}

// RegisterHandler registers a message handler
func (r *MessageHandlerRegistry) RegisterHandler(handler MessageHandler) {
	r.handlers[handler.GetMessageType()] = handler
}

// HandleMessage handles an incoming message
func (r *MessageHandlerRegistry) HandleMessage(client *Client, message *Message) error {
	handler, exists := r.handlers[message.Type]
	if !exists {
		return fmt.Errorf("unknown message type: %s", message.Type)
	}

	return handler.HandleMessage(client, message)
}

// GetHandlers returns all registered handlers
func (r *MessageHandlerRegistry) GetHandlers() map[string]MessageHandler {
	return r.handlers
}

func (r *MessageHandlerRegistry) registerBuiltinHandlers() {
	// Authentication handlers
	r.RegisterHandler(&AuthHandler{hub: r.hub})

	// Room management handlers
	r.RegisterHandler(&JoinRoomHandler{hub: r.hub})
	r.RegisterHandler(&LeaveRoomHandler{hub: r.hub})
	r.RegisterHandler(&CreateRoomHandler{hub: r.hub})

	// Canvas handlers
	r.RegisterHandler(&CanvasOperationHandler{hub: r.hub, eventBus: r.eventBus})
	r.RegisterHandler(&CanvasStateHandler{hub: r.hub, eventBus: r.eventBus})
	r.RegisterHandler(&CanvasSyncHandler{hub: r.hub, eventBus: r.eventBus})

	// Pipeline handlers
	r.RegisterHandler(&PipelineExecuteHandler{hub: r.hub, eventBus: r.eventBus})
	r.RegisterHandler(&PipelineStatusHandler{hub: r.hub, eventBus: r.eventBus})

	// Model handlers
	r.RegisterHandler(&ModelSelectHandler{hub: r.hub, eventBus: r.eventBus})
	r.RegisterHandler(&ModelInferenceHandler{hub: r.hub, eventBus: r.eventBus})

	// Collaboration handlers
	r.RegisterHandler(&CursorHandler{hub: r.hub, eventBus: r.eventBus})
	r.RegisterHandler(&TypingHandler{hub: r.hub, eventBus: r.eventBus})
	r.RegisterHandler(&PresenceHandler{hub: r.hub, eventBus: r.eventBus})

	// Subscription handlers
	r.RegisterHandler(&SubscribeHandler{hub: r.hub, eventBus: r.eventBus})
	r.RegisterHandler(&UnsubscribeHandler{hub: r.hub, eventBus: r.eventBus})

	// System handlers
	r.RegisterHandler(&PingHandler{})
	r.RegisterHandler(&MetricsHandler{hub: r.hub})
}

// AuthHandler handles authentication messages
type AuthHandler struct {
	hub *Hub
}

func (h *AuthHandler) HandleMessage(client *Client, message *Message) error {
	token, ok := message.Data["token"].(string)
	if !ok {
		return h.sendError(client, "token is required")
	}

	authType, _ := message.Data["type"].(string)
	if authType == "" {
		authType = "jwt"
	}

	// Authenticate the client
	response, err := client.Authenticate(token)
	if err != nil {
		return h.sendError(client, fmt.Sprintf("authentication failed: %v", err))
	}

	// Send response
	return h.sendResponse(client, map[string]interface{}{
		"authenticated": response.Success,
		"user_id":       response.UserID,
		"user_email":    response.UserEmail,
		"user_name":     response.UserName,
		"permissions":   response.Permissions,
	})
}

func (h *AuthHandler) GetMessageType() string {
	return "auth"
}

func (h *AuthHandler) sendResponse(client *Client, data map[string]interface{}) error {
	response := &Message{
		Type:      "auth_response",
		Sender:    "system",
		Recipient: client.ID,
		Data:      data,
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

func (h *AuthHandler) sendError(client *Client, errorMsg string) error {
	response := &Message{
		Type:      "auth_error",
		Sender:    "system",
		Recipient: client.ID,
		Data:      map[string]interface{}{"error": errorMsg},
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

// CreateRoomHandler handles room creation messages
type CreateRoomHandler struct {
	hub *Hub
}

func (h *CreateRoomHandler) HandleMessage(client *Client, message *Message) error {
	roomName, ok := message.Data["room"].(string)
	if !ok {
		return h.sendError(client, "room name is required")
	}

	// Check if client is authenticated
	if !client.authenticated {
		return h.sendError(client, "authentication required")
	}

	// Check permissions
	if !client.HasPermission("create_room") {
		return h.sendError(client, "insufficient permissions")
	}

	// Create room by joining it (rooms are created implicitly)
	h.hub.JoinRoom(client, roomName)

	return h.sendResponse(client, map[string]interface{}{
		"room":    roomName,
		"created": true,
	})
}

func (h *CreateRoomHandler) GetMessageType() string {
	return "create_room"
}

func (h *CreateRoomHandler) sendResponse(client *Client, data map[string]interface{}) error {
	response := &Message{
		Type:      "room_created",
		Sender:    "system",
		Recipient: client.ID,
		Data:      data,
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

func (h *CreateRoomHandler) sendError(client *Client, errorMsg string) error {
	response := &Message{
		Type:      "room_error",
		Sender:    "system",
		Recipient: client.ID,
		Data:      map[string]interface{}{"error": errorMsg},
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

// CanvasOperationHandler handles canvas operations
type CanvasOperationHandler struct {
	hub      *Hub
	eventBus *EventBus
}

func (h *CanvasOperationHandler) HandleMessage(client *Client, message *Message) error {
	canvasID, ok := message.Data["canvas_id"].(string)
	if !ok {
		return h.sendError(client, "canvas_id is required")
	}

	operation, ok := message.Data["operation"]
	if !ok {
		return h.sendError(client, "operation is required")
	}

	// Validate permissions
	if !client.HasPermission("canvas_edit") {
		return h.sendError(client, "insufficient permissions")
	}

	// Publish canvas operation event
	event := &Event{
		Type:   EventTypeCanvasOperation,
		Source: client.ID,
		Room:   canvasID,
		Data: map[string]interface{}{
			"canvas_id": canvasID,
			"operation": operation,
			"user_id":   client.UserID,
		},
		Priority: PriorityHigh,
	}

	if err := h.eventBus.Publish(event); err != nil {
		return h.sendError(client, fmt.Sprintf("failed to publish operation: %v", err))
	}

	// Broadcast to other clients in the room
	h.broadcastToRoom(canvasID, client.ID, "canvas_operation", map[string]interface{}{
		"canvas_id": canvasID,
		"operation": operation,
		"user_id":   client.UserID,
		"user_name": client.UserName,
	})

	return h.sendResponse(client, map[string]interface{}{
		"canvas_id":    canvasID,
		"operation_id": event.ID,
		"status":       "applied",
	})
}

func (h *CanvasOperationHandler) GetMessageType() string {
	return "canvas_operation"
}

func (h *CanvasOperationHandler) sendResponse(client *Client, data map[string]interface{}) error {
	response := &Message{
		Type:      "canvas_operation_response",
		Sender:    "system",
		Recipient: client.ID,
		Data:      data,
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

func (h *CanvasOperationHandler) sendError(client *Client, errorMsg string) error {
	response := &Message{
		Type:      "canvas_operation_error",
		Sender:    "system",
		Recipient: client.ID,
		Data:      map[string]interface{}{"error": errorMsg},
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

func (h *CanvasOperationHandler) broadcastToRoom(room, excludeClient, messageType string, data map[string]interface{}) {
	message := &Message{
		Type:      messageType,
		Sender:    "system",
		Room:      room,
		Data:      data,
		Timestamp: time.Now(),
	}

	jsonData, _ := json.Marshal(message)
	h.hub.SendToRoom(room, jsonData)
}

// CanvasStateHandler handles canvas state synchronization
type CanvasStateHandler struct {
	hub      *Hub
	eventBus *EventBus
}

func (h *CanvasStateHandler) HandleMessage(client *Client, message *Message) error {
	canvasID, ok := message.Data["canvas_id"].(string)
	if !ok {
		return h.sendError(client, "canvas_id is required")
	}

	// Get canvas state (this would integrate with actual canvas storage)
	canvasState := h.getCanvasState(canvasID)

	return h.sendResponse(client, map[string]interface{}{
		"canvas_id": canvasID,
		"state":     canvasState,
		"version":   time.Now().Unix(), // Simplified versioning
	})
}

func (h *CanvasStateHandler) GetMessageType() string {
	return "canvas_get_state"
}

func (h *CanvasStateHandler) getCanvasState(canvasID string) map[string]interface{} {
	// This is a placeholder - in production, this would fetch from actual storage
	return map[string]interface{}{
		"elements": []interface{}{},
		"metadata": map[string]interface{}{
			"created_at": time.Now(),
			"updated_at": time.Now(),
		},
	}
}

func (h *CanvasStateHandler) sendResponse(client *Client, data map[string]interface{}) error {
	response := &Message{
		Type:      "canvas_state_response",
		Sender:    "system",
		Recipient: client.ID,
		Data:      data,
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

func (h *CanvasStateHandler) sendError(client *Client, errorMsg string) error {
	response := &Message{
		Type:      "canvas_state_error",
		Sender:    "system",
		Recipient: client.ID,
		Data:      map[string]interface{}{"error": errorMsg},
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

// CanvasSyncHandler handles real-time canvas synchronization
type CanvasSyncHandler struct {
	hub      *Hub
	eventBus *EventBus
}

func (h *CanvasSyncHandler) HandleMessage(client *Client, message *Message) error {
	canvasID, ok := message.Data["canvas_id"].(string)
	if !ok {
		return h.sendError(client, "canvas_id is required")
	}

	syncType, _ := message.Data["sync_type"].(string)
	if syncType == "" {
		syncType = "full"
	}

	// Join canvas room for real-time updates
	h.hub.JoinRoom(client, canvasID)

	// Send current state
	return h.sendCanvasSync(client, canvasID, syncType)
}

func (h *CanvasSyncHandler) GetMessageType() string {
	return "canvas_sync"
}

func (h *CanvasSyncHandler) sendCanvasSync(client *Client, canvasID, syncType string) error {
	// This would integrate with actual canvas state management
	syncData := map[string]interface{}{
		"canvas_id":     canvasID,
		"sync_type":     syncType,
		"operations":    []interface{}{},
		"collaborators": h.getCollaborators(canvasID),
		"version":       time.Now().Unix(),
	}

	response := &Message{
		Type:      "canvas_sync_response",
		Sender:    "system",
		Recipient: client.ID,
		Data:      syncData,
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

func (h *CanvasSyncHandler) getCollaborators(canvasID string) []map[string]interface{} {
	// Get all clients in the canvas room
	roomInfo := h.hub.GetRoomInfo(canvasID)
	if roomInfo == nil {
		return []map[string]interface{}{}
	}

	// This is simplified - in production, you'd get full user info
	collaborators := make([]map[string]interface{}, 0)
	if clientIDs, ok := roomInfo["clients"].([]string); ok {
		for _, clientID := range clientIDs {
			collaborators = append(collaborators, map[string]interface{}{
				"client_id": clientID,
				"user_name": "User", // Would be actual user name
				"cursor":    map[string]interface{}{"x": 0, "y": 0},
			})
		}
	}

	return collaborators
}

func (h *CanvasSyncHandler) sendError(client *Client, errorMsg string) error {
	response := &Message{
		Type:      "canvas_sync_error",
		Sender:    "system",
		Recipient: client.ID,
		Data:      map[string]interface{}{"error": errorMsg},
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

// PipelineExecuteHandler handles pipeline execution requests
type PipelineExecuteHandler struct {
	hub      *Hub
	eventBus *EventBus
}

func (h *PipelineExecuteHandler) HandleMessage(client *Client, message *Message) error {
	pipelineID, ok := message.Data["pipeline_id"].(string)
	if !ok {
		return h.sendError(client, "pipeline_id is required")
	}

	config, _ := message.Data["config"].(map[string]interface{})

	// Validate permissions
	if !client.HasPermission("pipeline_execute") {
		return h.sendError(client, "insufficient permissions")
	}

	// Start pipeline execution (this would integrate with actual pipeline system)
	executionID := fmt.Sprintf("exec-%d", time.Now().UnixNano())

	// Publish pipeline started event
	event := &Event{
		Type:   EventTypePipelineStarted,
		Source: client.ID,
		Data: map[string]interface{}{
			"pipeline_id":  pipelineID,
			"execution_id": executionID,
			"config":       config,
			"user_id":      client.UserID,
		},
		Priority: PriorityHigh,
	}

	if err := h.eventBus.Publish(event); err != nil {
		return h.sendError(client, fmt.Sprintf("failed to start pipeline: %v", err))
	}

	return h.sendResponse(client, map[string]interface{}{
		"pipeline_id":  pipelineID,
		"execution_id": executionID,
		"status":       "started",
	})
}

func (h *PipelineExecuteHandler) GetMessageType() string {
	return "pipeline_execute"
}

func (h *PipelineExecuteHandler) sendResponse(client *Client, data map[string]interface{}) error {
	response := &Message{
		Type:      "pipeline_execute_response",
		Sender:    "system",
		Recipient: client.ID,
		Data:      data,
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

func (h *PipelineExecuteHandler) sendError(client *Client, errorMsg string) error {
	response := &Message{
		Type:      "pipeline_execute_error",
		Sender:    "system",
		Recipient: client.ID,
		Data:      map[string]interface{}{"error": errorMsg},
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

// SubscribeHandler handles event subscriptions
type SubscribeHandler struct {
	hub      *Hub
	eventBus *EventBus
}

func (h *SubscribeHandler) HandleMessage(client *Client, message *Message) error {
	eventType, ok := message.Data["event_type"].(string)
	if !ok {
		return h.sendError(client, "event_type is required")
	}

	room, _ := message.Data["room"].(string)
	filterData, _ := message.Data["filter"].(map[string]interface{})

	var filter *EventFilter
	if filterData != nil {
		// Convert filter data (simplified)
		filter = &EventFilter{}
		if sources, ok := filterData["source"].([]interface{}); ok {
			for _, s := range sources {
				if str, ok := s.(string); ok {
					filter.Source = append(filter.Source, str)
				}
			}
		}
	}

	subscription, err := h.eventBus.Subscribe(client.ID, EventType(eventType), room, filter)
	if err != nil {
		return h.sendError(client, fmt.Sprintf("subscription failed: %v", err))
	}

	return h.sendResponse(client, map[string]interface{}{
		"subscription_id": subscription.ID,
		"event_type":      subscription.EventType,
		"room":            subscription.Room,
	})
}

func (h *SubscribeHandler) GetMessageType() string {
	return "subscribe"
}

func (h *SubscribeHandler) sendResponse(client *Client, data map[string]interface{}) error {
	response := &Message{
		Type:      "subscribe_response",
		Sender:    "system",
		Recipient: client.ID,
		Data:      data,
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

func (h *SubscribeHandler) sendError(client *Client, errorMsg string) error {
	response := &Message{
		Type:      "subscribe_error",
		Sender:    "system",
		Recipient: client.ID,
		Data:      map[string]interface{}{"error": errorMsg},
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

// Additional handler stubs for completeness

type PipelineStatusHandler struct {
	hub      *Hub
	eventBus *EventBus
}

func (h *PipelineStatusHandler) HandleMessage(client *Client, message *Message) error {
	// Implementation for pipeline status queries
	return nil
}

func (h *PipelineStatusHandler) GetMessageType() string {
	return "pipeline_status"
}

type ModelSelectHandler struct {
	hub      *Hub
	eventBus *EventBus
}

func (h *ModelSelectHandler) HandleMessage(client *Client, message *Message) error {
	// Implementation for model selection
	return nil
}

func (h *ModelSelectHandler) GetMessageType() string {
	return "model_select"
}

type ModelInferenceHandler struct {
	hub      *Hub
	eventBus *EventBus
}

func (h *ModelInferenceHandler) HandleMessage(client *Client, message *Message) error {
	// Implementation for model inference requests
	return nil
}

func (h *ModelInferenceHandler) GetMessageType() string {
	return "model_inference"
}

type CursorHandler struct {
	hub      *Hub
	eventBus *EventBus
}

func (h *CursorHandler) HandleMessage(client *Client, message *Message) error {
	// Implementation for cursor movement
	return nil
}

func (h *CursorHandler) GetMessageType() string {
	return "cursor_move"
}

type TypingHandler struct {
	hub      *Hub
	eventBus *EventBus
}

func (h *TypingHandler) HandleMessage(client *Client, message *Message) error {
	// Implementation for typing indicators
	return nil
}

func (h *TypingHandler) GetMessageType() string {
	return "user_typing"
}

type PresenceHandler struct {
	hub      *Hub
	eventBus *EventBus
}

func (h *PresenceHandler) HandleMessage(client *Client, message *Message) error {
	// Implementation for user presence
	return nil
}

func (h *PresenceHandler) GetMessageType() string {
	return "user_presence"
}

type UnsubscribeHandler struct {
	hub      *Hub
	eventBus *EventBus
}

func (h *UnsubscribeHandler) HandleMessage(client *Client, message *Message) error {
	// Implementation for unsubscribing from events
	return nil
}

func (h *UnsubscribeHandler) GetMessageType() string {
	return "unsubscribe"
}

type MetricsHandler struct {
	hub *Hub
}

func (h *MetricsHandler) HandleMessage(client *Client, message *Message) error {
	// Implementation for metrics queries
	metrics := h.hub.GetMetrics()

	response := &Message{
		Type:      "metrics_response",
		Sender:    "system",
		Recipient: client.ID,
		Data:      map[string]interface{}{"metrics": metrics},
		Timestamp: time.Now(),
	}
	return client.SendMessage(response)
}

func (h *MetricsHandler) GetMessageType() string {
	return "get_metrics"
}
