package websocket

import (
	"context"
	"encoding/json"
	"fmt"
	"sync"
	"time"
)

// CanvasEvent represents a canvas-specific event
type CanvasEvent struct {
	Event
	CanvasID  string          `json:"canvas_id"`
	Operation CanvasOperation `json:"operation"`
	UserID    string          `json:"user_id"`
	UserName  string          `json:"user_name"`
	Version   int64           `json:"version"`
	Conflict  *ConflictInfo   `json:"conflict,omitempty"`
}

// CanvasOperation represents an operation on a canvas
type CanvasOperation struct {
	Type       CanvasOpType           `json:"type"`
	ElementID  string                 `json:"element_id,omitempty"`
	Data       map[string]interface{} `json:"data"`
	Position   *Position              `json:"position,omitempty"`
	Transform  *Transform             `json:"transform,omitempty"`
	Properties map[string]interface{} `json:"properties,omitempty"`
	Timestamp  time.Time              `json:"timestamp"`
}

// CanvasOpType represents the type of canvas operation
type CanvasOpType string

const (
	OpTypeCreate  CanvasOpType = "create"
	OpTypeUpdate  CanvasOpType = "update"
	OpTypeDelete  CanvasOpType = "delete"
	OpTypeMove    CanvasOpType = "move"
	OpTypeResize  CanvasOpType = "resize"
	OpTypeStyle   CanvasOpType = "style"
	OpTypeGroup   CanvasOpType = "group"
	OpTypeUngroup CanvasOpType = "ungroup"
	OpTypeLayer   CanvasOpType = "layer"
	OpTypeText    CanvasOpType = "text"
	OpTypeDraw    CanvasOpType = "draw"
	OpTypeErase   CanvasOpType = "erase"
)

// Position represents coordinates on the canvas
type Position struct {
	X float64 `json:"x"`
	Y float64 `json:"y"`
}

// Transform represents transformation data
type Transform struct {
	Scale    float64 `json:"scale"`
	Rotation float64 `json:"rotation"`
	SkewX    float64 `json:"skew_x"`
	SkewY    float64 `json:"skew_y"`
}

// ConflictInfo represents information about operation conflicts
type ConflictInfo struct {
	ConflictType   ConflictType           `json:"conflict_type"`
	ConflictingOp  *CanvasOperation       `json:"conflicting_op"`
	Resolution     string                 `json:"resolution"`
	ResolutionData map[string]interface{} `json:"resolution_data,omitempty"`
}

// ConflictType represents the type of conflict
type ConflictType string

const (
	ConflictConcurrentEdit   ConflictType = "concurrent_edit"
	ConflictVersionMismatch  ConflictType = "version_mismatch"
	ConflictElementDeleted   ConflictType = "element_deleted"
	ConflictPermissionDenied ConflictType = "permission_denied"
)

// CursorPosition represents a user's cursor position
type CursorPosition struct {
	UserID    string    `json:"user_id"`
	UserName  string    `json:"user_name"`
	CanvasID  string    `json:"canvas_id"`
	Position  Position  `json:"position"`
	Timestamp time.Time `json:"timestamp"`
	Color     string    `json:"color,omitempty"`
}

// UserPresence represents a user's presence status
type UserPresence struct {
	UserID       string                 `json:"user_id"`
	UserName     string                 `json:"user_name"`
	Status       PresenceStatus         `json:"status"`
	CanvasID     string                 `json:"canvas_id"`
	LastActivity time.Time              `json:"last_activity"`
	Metadata     map[string]interface{} `json:"metadata,omitempty"`
}

// PresenceStatus represents presence status
type PresenceStatus string

const (
	PresenceOnline  PresenceStatus = "online"
	PresenceIdle    PresenceStatus = "idle"
	PresenceTyping  PresenceStatus = "typing"
	PresenceOffline PresenceStatus = "offline"
)

// CanvasEventHandler handles canvas-specific events
type CanvasEventHandler struct {
	hub              *Hub
	eventBus         *EventBus
	operationHistory map[string][]*CanvasOperation         // canvasID -> operations
	activeUsers      map[string]map[string]*UserPresence   // canvasID -> userID -> presence
	cursors          map[string]map[string]*CursorPosition // canvasID -> userID -> cursor
	mutex            sync.RWMutex
	conflictResolver *ConflictResolver
}

// NewCanvasEventHandler creates a new canvas event handler
func NewCanvasEventHandler(hub *Hub, eventBus *EventBus) *CanvasEventHandler {
	handler := &CanvasEventHandler{
		hub:              hub,
		eventBus:         eventBus,
		operationHistory: make(map[string][]*CanvasOperation),
		activeUsers:      make(map[string]map[string]*UserPresence),
		cursors:          make(map[string]map[string]*CursorPosition),
		conflictResolver: NewConflictResolver(),
	}

	// Register with event bus
	eventBus.RegisterHandler(handler)

	return handler
}

// HandleEvent handles canvas events
func (h *CanvasEventHandler) HandleEvent(ctx context.Context, event *Event) error {
	switch event.Type {
	case EventTypeCanvasOperation:
		return h.handleCanvasOperation(ctx, event)
	case EventTypeCanvasStateSync:
		return h.handleCanvasStateSync(ctx, event)
	case EventTypeCursorMove:
		return h.handleCursorMove(ctx, event)
	case EventTypeUserPresence:
		return h.handleUserPresence(ctx, event)
	case EventTypeUserTyping:
		return h.handleUserTyping(ctx, event)
	}
	return nil
}

// GetEventTypes returns handled event types
func (h *CanvasEventHandler) GetEventTypes() []EventType {
	return []EventType{
		EventTypeCanvasOperation,
		EventTypeCanvasStateSync,
		EventTypeCursorMove,
		EventTypeUserPresence,
		EventTypeUserTyping,
	}
}

// GetPriority returns handler priority
func (h *CanvasEventHandler) GetPriority() EventPriority {
	return PriorityHigh
}

// HandleCanvasOperation processes canvas operations
func (h *CanvasEventHandler) handleCanvasOperation(ctx context.Context, event *Event) error {
	canvasID, ok := event.Data["canvas_id"].(string)
	if !ok {
		return fmt.Errorf("canvas_id is required")
	}

	operationData, ok := event.Data["operation"].(map[string]interface{})
	if !ok {
		return fmt.Errorf("operation data is required")
	}

	// Parse operation
	operation, err := h.parseCanvasOperation(operationData)
	if err != nil {
		return fmt.Errorf("failed to parse operation: %w", err)
	}

	// Check for conflicts
	conflict := h.checkForConflicts(canvasID, operation)
	if conflict != nil {
		// Handle conflict
		return h.handleConflict(ctx, canvasID, operation, conflict)
	}

	// Apply operation
	h.applyOperation(canvasID, operation)

	// Broadcast to all canvas clients
	return h.broadcastCanvasOperation(canvasID, operation, event.Source)
}

// HandleCanvasStateSync synchronizes canvas state
func (h *CanvasEventHandler) handleCanvasStateSync(ctx context.Context, event *Event) error {
	canvasID, ok := event.Data["canvas_id"].(string)
	if !ok {
		return fmt.Errorf("canvas_id is required")
	}

	clientID := event.Source

	// Get canvas state
	state := h.getCanvasState(canvasID)

	// Send state to requesting client
	return h.sendCanvasState(clientID, canvasID, state)
}

// HandleCursorMove processes cursor movement
func (h *CanvasEventHandler) handleCursorMove(ctx context.Context, event *Event) error {
	canvasID, ok := event.Data["canvas_id"].(string)
	if !ok {
		return fmt.Errorf("canvas_id is required")
	}

	userID, _ := event.Data["user_id"].(string)
	userName, _ := event.Data["user_name"].(string)

	positionData, ok := event.Data["position"].(map[string]interface{})
	if !ok {
		return fmt.Errorf("position is required")
	}

	x, _ := positionData["x"].(float64)
	y, _ := positionData["y"].(float64)

	cursor := &CursorPosition{
		UserID:    userID,
		UserName:  userName,
		CanvasID:  canvasID,
		Position:  Position{X: x, Y: y},
		Timestamp: time.Now(),
	}

	// Update cursor position
	h.updateCursorPosition(canvasID, userID, cursor)

	// Broadcast to other users in canvas
	return h.broadcastCursorMove(canvasID, cursor, event.Source)
}

// HandleUserPresence processes user presence updates
func (h *CanvasEventHandler) handleUserPresence(ctx context.Context, event *Event) error {
	canvasID, ok := event.Data["canvas_id"].(string)
	if !ok {
		return fmt.Errorf("canvas_id is required")
	}

	userID, _ := event.Data["user_id"].(string)
	userName, _ := event.Data["user_name"].(string)
	status, _ := event.Data["status"].(string)

	presence := &UserPresence{
		UserID:       userID,
		UserName:     userName,
		Status:       PresenceStatus(status),
		CanvasID:     canvasID,
		LastActivity: time.Now(),
	}

	// Update presence
	h.updateUserPresence(canvasID, userID, presence)

	// Broadcast presence update
	return h.broadcastPresenceUpdate(canvasID, presence, event.Source)
}

// HandleUserTyping processes typing indicators
func (h *CanvasEventHandler) handleUserTyping(ctx context.Context, event *Event) error {
	canvasID, ok := event.Data["canvas_id"].(string)
	if !ok {
		return fmt.Errorf("canvas_id is required")
	}

	userID, _ := event.Data["user_id"].(string)
	userName, _ := event.Data["user_name"].(string)
	isTyping, _ := event.Data["is_typing"].(bool)

	// Update presence to typing
	if isTyping {
		presence := &UserPresence{
			UserID:       userID,
			UserName:     userName,
			Status:       PresenceTyping,
			CanvasID:     canvasID,
			LastActivity: time.Now(),
		}
		h.updateUserPresence(canvasID, userID, presence)
	}

	// Broadcast typing indicator
	return h.broadcastTypingIndicator(canvasID, userID, userName, isTyping, event.Source)
}

// Private methods

func (h *CanvasEventHandler) parseCanvasOperation(data map[string]interface{}) (*CanvasOperation, error) {
	opType, _ := data["type"].(string)
	elementID, _ := data["element_id"].(string)

	operation := &CanvasOperation{
		Type:      CanvasOpType(opType),
		ElementID: elementID,
		Data:      data,
		Timestamp: time.Now(),
	}

	// Parse position if present
	if posData, ok := data["position"].(map[string]interface{}); ok {
		x, _ := posData["x"].(float64)
		y, _ := posData["y"].(float64)
		operation.Position = &Position{X: x, Y: y}
	}

	// Parse transform if present
	if transformData, ok := data["transform"].(map[string]interface{}); ok {
		scale, _ := transformData["scale"].(float64)
		rotation, _ := transformData["rotation"].(float64)
		operation.Transform = &Transform{
			Scale:    scale,
			Rotation: rotation,
		}
	}

	return operation, nil
}

func (h *CanvasEventHandler) checkForConflicts(canvasID string, operation *CanvasOperation) *ConflictInfo {
	h.mutex.RLock()
	defer h.mutex.RUnlock()

	history, exists := h.operationHistory[canvasID]
	if !exists {
		return nil
	}

	// Check for concurrent edits on the same element
	for _, existingOp := range history {
		if existingOp.ElementID == operation.ElementID &&
			existingOp.Type == operation.Type &&
			time.Since(existingOp.Timestamp) < 5*time.Second {
			return &ConflictInfo{
				ConflictType:  ConflictConcurrentEdit,
				ConflictingOp: existingOp,
				Resolution:    "last_write_wins",
			}
		}
	}

	return nil
}

func (h *CanvasEventHandler) handleConflict(ctx context.Context, canvasID string, operation *CanvasOperation, conflict *ConflictInfo) error {
	// Use conflict resolver
	resolution, err := h.conflictResolver.ResolveConflict(canvasID, operation, conflict)
	if err != nil {
		return fmt.Errorf("conflict resolution failed: %w", err)
	}

	// Apply resolved operation
	if resolution.ResolvedOperation != nil {
		h.applyOperation(canvasID, resolution.ResolvedOperation)
		return h.broadcastConflictResolution(canvasID, resolution)
	}

	return nil
}

func (h *CanvasEventHandler) applyOperation(canvasID string, operation *CanvasOperation) {
	h.mutex.Lock()
	defer h.mutex.Unlock()

	if h.operationHistory[canvasID] == nil {
		h.operationHistory[canvasID] = make([]*CanvasOperation, 0)
	}

	h.operationHistory[canvasID] = append(h.operationHistory[canvasID], operation)

	// Keep only last 1000 operations per canvas
	if len(h.operationHistory[canvasID]) > 1000 {
		h.operationHistory[canvasID] = h.operationHistory[canvasID][1:]
	}
}

func (h *CanvasEventHandler) getCanvasState(canvasID string) map[string]interface{} {
	h.mutex.RLock()
	defer h.mutex.RUnlock()

	history := h.operationHistory[canvasID]
	users := h.activeUsers[canvasID]
	cursors := h.cursors[canvasID]

	return map[string]interface{}{
		"canvas_id":         canvasID,
		"operation_count":   len(history),
		"recent_operations": h.getRecentOperations(history, 10),
		"active_users":      users,
		"cursors":           cursors,
		"version":           time.Now().Unix(),
	}
}

func (h *CanvasEventHandler) getRecentOperations(history []*CanvasOperation, count int) []*CanvasOperation {
	if history == nil {
		return []*CanvasOperation{}
	}

	if len(history) <= count {
		return history
	}

	return history[len(history)-count:]
}

func (h *CanvasEventHandler) updateCursorPosition(canvasID, userID string, cursor *CursorPosition) {
	h.mutex.Lock()
	defer h.mutex.Unlock()

	if h.cursors[canvasID] == nil {
		h.cursors[canvasID] = make(map[string]*CursorPosition)
	}

	h.cursors[canvasID][userID] = cursor
}

func (h *CanvasEventHandler) updateUserPresence(canvasID, userID string, presence *UserPresence) {
	h.mutex.Lock()
	defer h.mutex.Unlock()

	if h.activeUsers[canvasID] == nil {
		h.activeUsers[canvasID] = make(map[string]*UserPresence)
	}

	h.activeUsers[canvasID][userID] = presence
}

func (h *CanvasEventHandler) broadcastCanvasOperation(canvasID string, operation *CanvasOperation, excludeClient string) error {
	message := map[string]interface{}{
		"type":      "canvas_operation_broadcast",
		"canvas_id": canvasID,
		"operation": operation,
		"timestamp": time.Now(),
	}

	return h.broadcastToCanvasRoom(canvasID, message, excludeClient)
}

func (h *CanvasEventHandler) broadcastCursorMove(canvasID string, cursor *CursorPosition, excludeClient string) error {
	message := map[string]interface{}{
		"type":      "cursor_move_broadcast",
		"canvas_id": canvasID,
		"cursor":    cursor,
		"timestamp": time.Now(),
	}

	return h.broadcastToCanvasRoom(canvasID, message, excludeClient)
}

func (h *CanvasEventHandler) broadcastPresenceUpdate(canvasID string, presence *UserPresence, excludeClient string) error {
	message := map[string]interface{}{
		"type":      "presence_update_broadcast",
		"canvas_id": canvasID,
		"presence":  presence,
		"timestamp": time.Now(),
	}

	return h.broadcastToCanvasRoom(canvasID, message, excludeClient)
}

func (h *CanvasEventHandler) broadcastTypingIndicator(canvasID, userID, userName string, isTyping bool, excludeClient string) error {
	message := map[string]interface{}{
		"type":      "typing_indicator_broadcast",
		"canvas_id": canvasID,
		"user_id":   userID,
		"user_name": userName,
		"is_typing": isTyping,
		"timestamp": time.Now(),
	}

	return h.broadcastToCanvasRoom(canvasID, message, excludeClient)
}

func (h *CanvasEventHandler) broadcastConflictResolution(canvasID string, resolution *ConflictResolution) error {
	message := map[string]interface{}{
		"type":       "conflict_resolution_broadcast",
		"canvas_id":  canvasID,
		"resolution": resolution,
		"timestamp":  time.Now(),
	}

	return h.broadcastToCanvasRoom(canvasID, message, "")
}

func (h *CanvasEventHandler) sendCanvasState(clientID, canvasID string, state map[string]interface{}) error {
	message := &Message{
		Type:      "canvas_state_sync",
		Sender:    "system",
		Recipient: clientID,
		Data:      state,
		Timestamp: time.Now(),
	}

	data, _ := json.Marshal(message)
	h.hub.SendToClient(clientID, data)
	return nil
}

func (h *CanvasEventHandler) broadcastToCanvasRoom(canvasID string, message map[string]interface{}, excludeClient string) error {
	messageObj := &Message{
		Type:      message["type"].(string),
		Sender:    "system",
		Room:      canvasID,
		Data:      message,
		Timestamp: time.Now(),
	}

	data, _ := json.Marshal(messageObj)
	h.hub.SendToRoom(canvasID, data)
	return nil
}

// ConflictResolver handles operation conflicts
type ConflictResolver struct {
	strategies map[ConflictType]ConflictStrategy
}

// ConflictStrategy defines how to resolve conflicts
type ConflictStrategy interface {
	Resolve(canvasID string, operation *CanvasOperation, conflict *ConflictInfo) (*ConflictResolution, error)
}

// ConflictResolution represents the result of conflict resolution
type ConflictResolution struct {
	Strategy          string                 `json:"strategy"`
	ResolvedOperation *CanvasOperation       `json:"resolved_operation,omitempty"`
	Message           string                 `json:"message"`
	Data              map[string]interface{} `json:"data,omitempty"`
}

// NewConflictResolver creates a new conflict resolver
func NewConflictResolver() *ConflictResolver {
	resolver := &ConflictResolver{
		strategies: make(map[ConflictType]ConflictStrategy),
	}

	// Register default strategies
	resolver.strategies[ConflictConcurrentEdit] = &LastWriteWinsStrategy{}
	resolver.strategies[ConflictVersionMismatch] = &VersionMergeStrategy{}
	resolver.strategies[ConflictElementDeleted] = &ElementRecreateStrategy{}

	return resolver
}

// ResolveConflict resolves a conflict using the appropriate strategy
func (r *ConflictResolver) ResolveConflict(canvasID string, operation *CanvasOperation, conflict *ConflictInfo) (*ConflictResolution, error) {
	strategy, exists := r.strategies[conflict.ConflictType]
	if !exists {
		return nil, fmt.Errorf("no strategy for conflict type: %s", conflict.ConflictType)
	}

	return strategy.Resolve(canvasID, operation, conflict)
}

// Default conflict resolution strategies

type LastWriteWinsStrategy struct{}

func (s *LastWriteWinsStrategy) Resolve(canvasID string, operation *CanvasOperation, conflict *ConflictInfo) (*ConflictResolution, error) {
	return &ConflictResolution{
		Strategy:          "last_write_wins",
		ResolvedOperation: operation,
		Message:           "Operation applied using last-write-wins strategy",
	}, nil
}

type VersionMergeStrategy struct{}

func (s *VersionMergeStrategy) Resolve(canvasID string, operation *CanvasOperation, conflict *ConflictInfo) (*ConflictResolution, error) {
	// Implement version-based merging logic
	return &ConflictResolution{
		Strategy: "version_merge",
		Message:  "Operations merged based on version history",
	}, nil
}

type ElementRecreateStrategy struct{}

func (s *ElementRecreateStrategy) Resolve(canvasID string, operation *CanvasOperation, conflict *ConflictInfo) (*ConflictResolution, error) {
	// Recreate element if it was deleted
	if operation.Type == OpTypeCreate {
		return &ConflictResolution{
			Strategy:          "element_recreate",
			ResolvedOperation: operation,
			Message:           "Element recreated after deletion",
		}, nil
	}

	return &ConflictResolution{
		Strategy: "element_recreate",
		Message:  "Operation rejected - element was deleted",
	}, nil
}
