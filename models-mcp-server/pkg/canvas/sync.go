package canvas

import (
	"context"
	"encoding/json"
	"fmt"
	"sync"
	"time"
)

// SyncManager manages real-time synchronization of canvas state
type SyncManager struct {
	canvasID      string
	subscribers   map[string]*Subscriber
	operations    chan CanvasOperation
	state         *CanvasState
	history       *HistoryManager
	processor     *OperationProcessor
	resolver      *ConflictResolver
	mutex         sync.RWMutex
	ctx           context.Context
	cancel        context.CancelFunc
	broadcastChan chan WebSocketMessage
}

// Subscriber represents a client subscribed to canvas updates
type Subscriber struct {
	ID       string
	UserID   string
	Channel  chan WebSocketMessage
	LastSeen time.Time
	Active   bool
}

// NewSyncManager creates a new synchronization manager
func NewSyncManager(canvasID string, initialState *CanvasState) *SyncManager {
	ctx, cancel := context.WithCancel(context.Background())

	sm := &SyncManager{
		canvasID:      canvasID,
		subscribers:   make(map[string]*Subscriber),
		operations:    make(chan CanvasOperation, 1000), // Buffer for operations
		state:         initialState,
		history:       NewHistoryManager(canvasID, 1000),
		processor:     NewOperationProcessor(canvasID, "system"),
		resolver:      NewConflictResolver("operational_transform"),
		ctx:           ctx,
		cancel:        cancel,
		broadcastChan: make(chan WebSocketMessage, 1000),
	}

	// Start the synchronization loop
	go sm.syncLoop()
	go sm.broadcastLoop()

	return sm
}

// Subscribe adds a new subscriber to receive canvas updates
func (sm *SyncManager) Subscribe(subscriberID, userID string) *Subscriber {
	sm.mutex.Lock()
	defer sm.mutex.Unlock()

	subscriber := &Subscriber{
		ID:       subscriberID,
		UserID:   userID,
		Channel:  make(chan WebSocketMessage, 100),
		LastSeen: time.Now(),
		Active:   true,
	}

	sm.subscribers[subscriberID] = subscriber

	// Send current state to new subscriber
	stateMessage := WebSocketMessage{
		Type:     "canvas_state",
		CanvasID: sm.canvasID,
		UserID:   "system",
		Data: map[string]interface{}{
			"state": sm.state,
		},
		Timestamp: time.Now(),
	}

	select {
	case subscriber.Channel <- stateMessage:
	default:
		// Channel is full, skip
	}

	return subscriber
}

// Unsubscribe removes a subscriber
func (sm *SyncManager) Unsubscribe(subscriberID string) {
	sm.mutex.Lock()
	defer sm.mutex.Unlock()

	if subscriber, exists := sm.subscribers[subscriberID]; exists {
		subscriber.Active = false
		close(subscriber.Channel)
		delete(sm.subscribers, subscriberID)
	}
}

// ApplyOperation applies an operation and broadcasts it to subscribers
func (sm *SyncManager) ApplyOperation(operation CanvasOperation) error {
	select {
	case sm.operations <- operation:
		return nil
	case <-sm.ctx.Done():
		return fmt.Errorf("sync manager is shutting down")
	default:
		return fmt.Errorf("operation queue is full")
	}
}

// GetState returns the current canvas state (read-only)
func (sm *SyncManager) GetState() *CanvasState {
	sm.mutex.RLock()
	defer sm.mutex.RUnlock()
	return sm.state.Clone()
}

// GetSubscribers returns current subscribers
func (sm *SyncManager) GetSubscribers() map[string]*Subscriber {
	sm.mutex.RLock()
	defer sm.mutex.RUnlock()

	result := make(map[string]*Subscriber)
	for id, sub := range sm.subscribers {
		if sub.Active {
			result[id] = sub
		}
	}
	return result
}

// Close shuts down the sync manager
func (sm *SyncManager) Close() {
	sm.cancel()

	sm.mutex.Lock()
	defer sm.mutex.Unlock()

	// Close all subscriber channels
	for _, subscriber := range sm.subscribers {
		if subscriber.Active {
			subscriber.Active = false
			close(subscriber.Channel)
		}
	}

	close(sm.operations)
	close(sm.broadcastChan)
}

// syncLoop processes operations and maintains canvas state
func (sm *SyncManager) syncLoop() {
	pendingOperations := make([]CanvasOperation, 0)
	ticker := time.NewTicker(100 * time.Millisecond) // Batch operations every 100ms
	defer ticker.Stop()

	for {
		select {
		case <-sm.ctx.Done():
			return

		case operation := <-sm.operations:
			pendingOperations = append(pendingOperations, operation)

		case <-ticker.C:
			if len(pendingOperations) > 0 {
				sm.processBatchOperations(pendingOperations)
				pendingOperations = pendingOperations[:0] // Clear slice
			}
		}
	}
}

// processBatchOperations processes a batch of operations
func (sm *SyncManager) processBatchOperations(operations []CanvasOperation) {
	sm.mutex.Lock()
	defer sm.mutex.Unlock()

	// Resolve conflicts between concurrent operations
	resolvedOperations := sm.resolveConflicts(operations)

	// Apply operations to state
	for _, operation := range resolvedOperations {
		if err := ValidateOperation(sm.state, &operation); err != nil {
			sm.broadcastError(operation, err)
			continue
		}

		if err := sm.processor.ApplyOperation(sm.state, &operation); err != nil {
			sm.broadcastError(operation, err)
			continue
		}

		// Add to history
		sm.history.AddOperation(operation)

		// Broadcast to subscribers
		sm.broadcastOperation(operation)
	}
}

// resolveConflicts resolves conflicts between concurrent operations
func (sm *SyncManager) resolveConflicts(operations []CanvasOperation) []CanvasOperation {
	if len(operations) <= 1 {
		return operations
	}

	// Group operations by target (element/connection ID)
	targetGroups := make(map[string][]CanvasOperation)
	for _, op := range operations {
		targetGroups[op.Target] = append(targetGroups[op.Target], op)
	}

	var resolved []CanvasOperation

	for _, ops := range targetGroups {
		if len(ops) == 1 {
			resolved = append(resolved, ops[0])
			continue
		}

		// Sort operations by timestamp
		for i := 0; i < len(ops); i++ {
			for j := i + 1; j < len(ops); j++ {
				if ops[j].Timestamp.Before(ops[i].Timestamp) {
					ops[i], ops[j] = ops[j], ops[i]
				}
			}
		}

		// Apply conflict resolution
		currentOp := ops[0]
		for i := 1; i < len(ops); i++ {
			resolvedOp, err := sm.resolver.ResolveConflict(&currentOp, &ops[i])
			if err != nil {
				// If resolution fails, use last writer wins
				resolvedOp = &ops[i]
			}
			currentOp = *resolvedOp
		}

		resolved = append(resolved, currentOp)
	}

	return resolved
}

// broadcastOperation broadcasts an operation to all subscribers
func (sm *SyncManager) broadcastOperation(operation CanvasOperation) {
	message := WebSocketMessage{
		Type:      "canvas_operation",
		CanvasID:  sm.canvasID,
		UserID:    operation.UserID,
		Operation: &operation,
		Data: map[string]interface{}{
			"operation": operation,
		},
		Timestamp: time.Now(),
	}

	select {
	case sm.broadcastChan <- message:
	default:
		// Broadcast channel is full, skip
	}
}

// broadcastError broadcasts an error to subscribers
func (sm *SyncManager) broadcastError(operation CanvasOperation, err error) {
	message := WebSocketMessage{
		Type:     "canvas_error",
		CanvasID: sm.canvasID,
		UserID:   operation.UserID,
		Data: map[string]interface{}{
			"operation": operation,
			"error":     err.Error(),
		},
		Timestamp: time.Now(),
	}

	select {
	case sm.broadcastChan <- message:
	default:
		// Broadcast channel is full, skip
	}
}

// broadcastLoop handles broadcasting messages to subscribers
func (sm *SyncManager) broadcastLoop() {
	for {
		select {
		case <-sm.ctx.Done():
			return

		case message := <-sm.broadcastChan:
			sm.mutex.RLock()
			for _, subscriber := range sm.subscribers {
				if subscriber.Active {
					select {
					case subscriber.Channel <- message:
						subscriber.LastSeen = time.Now()
					default:
						// Subscriber channel is full, mark as inactive
						subscriber.Active = false
					}
				}
			}
			sm.mutex.RUnlock()
		}
	}
}

// SyncStatus represents the synchronization status
type SyncStatus struct {
	CanvasID          string    `json:"canvas_id"`
	LastSyncTime      time.Time `json:"last_sync_time"`
	ActiveSubscribers int       `json:"active_subscribers"`
	PendingOperations int       `json:"pending_operations"`
	TotalOperations   int       `json:"total_operations"`
	SyncHealth        string    `json:"sync_health"` // "healthy", "degraded", "unhealthy"
}

// GetSyncStatus returns the current synchronization status
func (sm *SyncManager) GetSyncStatus() SyncStatus {
	sm.mutex.RLock()
	defer sm.mutex.RUnlock()

	activeSubscribers := 0
	for _, sub := range sm.subscribers {
		if sub.Active {
			activeSubscribers++
		}
	}

	pendingOps := len(sm.operations)
	health := "healthy"

	if pendingOps > 100 {
		health = "degraded"
	}
	if pendingOps > 500 {
		health = "unhealthy"
	}

	return SyncStatus{
		CanvasID:          sm.canvasID,
		LastSyncTime:      time.Now(),
		ActiveSubscribers: activeSubscribers,
		PendingOperations: pendingOps,
		TotalOperations:   len(sm.history.GetOperations()),
		SyncHealth:        health,
	}
}

// PresenceManager manages user presence in canvas collaboration
type PresenceManager struct {
	canvasID    string
	presences   map[string]*UserPresence
	mutex       sync.RWMutex
	timeout     time.Duration
	syncManager *SyncManager
}

// UserPresence represents a user's presence information
type UserPresence struct {
	UserID       string                 `json:"user_id"`
	UserName     string                 `json:"user_name"`
	LastActivity time.Time              `json:"last_activity"`
	CursorPos    *Position              `json:"cursor_pos,omitempty"`
	Selection    []string               `json:"selection,omitempty"`
	Color        string                 `json:"color"`
	Online       bool                   `json:"online"`
	Metadata     map[string]interface{} `json:"metadata,omitempty"`
}

// NewPresenceManager creates a new presence manager
func NewPresenceManager(canvasID string, syncManager *SyncManager, timeout time.Duration) *PresenceManager {
	pm := &PresenceManager{
		canvasID:    canvasID,
		presences:   make(map[string]*UserPresence),
		timeout:     timeout,
		syncManager: syncManager,
	}

	// Start cleanup routine
	go pm.cleanupRoutine()

	return pm
}

// UpdatePresence updates a user's presence information
func (pm *PresenceManager) UpdatePresence(userID, userName string, cursorPos *Position, selection []string, metadata map[string]interface{}) {
	pm.mutex.Lock()
	defer pm.mutex.Unlock()

	presence, exists := pm.presences[userID]
	if !exists {
		presence = &UserPresence{
			UserID:   userID,
			UserName: userName,
			Color:    pm.generateUserColor(userID),
			Online:   true,
		}
		pm.presences[userID] = presence
	}

	presence.LastActivity = time.Now()
	presence.CursorPos = cursorPos
	presence.Selection = selection
	presence.Online = true
	if metadata != nil {
		presence.Metadata = metadata
	}

	// Broadcast presence update
	pm.broadcastPresenceUpdate(presence)
}

// RemovePresence removes a user's presence
func (pm *PresenceManager) RemovePresence(userID string) {
	pm.mutex.Lock()
	defer pm.mutex.Unlock()

	if presence, exists := pm.presences[userID]; exists {
		presence.Online = false
		pm.broadcastPresenceUpdate(presence)
		delete(pm.presences, userID)
	}
}

// GetPresences returns all active user presences
func (pm *PresenceManager) GetPresences() map[string]*UserPresence {
	pm.mutex.RLock()
	defer pm.mutex.RUnlock()

	result := make(map[string]*UserPresence)
	for userID, presence := range pm.presences {
		if presence.Online {
			result[userID] = presence
		}
	}
	return result
}

// GetPresence returns a specific user's presence
func (pm *PresenceManager) GetPresence(userID string) (*UserPresence, bool) {
	pm.mutex.RLock()
	defer pm.mutex.RUnlock()

	presence, exists := pm.presences[userID]
	return presence, exists && presence.Online
}

// cleanupRoutine removes inactive presences
func (pm *PresenceManager) cleanupRoutine() {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	for range ticker.C {
		pm.mutex.Lock()
		now := time.Now()

		for userID, presence := range pm.presences {
			if now.Sub(presence.LastActivity) > pm.timeout {
				presence.Online = false
				pm.broadcastPresenceUpdate(presence)
				delete(pm.presences, userID)
			}
		}

		pm.mutex.Unlock()
	}
}

// broadcastPresenceUpdate broadcasts a presence update
func (pm *PresenceManager) broadcastPresenceUpdate(presence *UserPresence) {
	if pm.syncManager != nil {
		message := WebSocketMessage{
			Type:     "presence_update",
			CanvasID: pm.canvasID,
			UserID:   presence.UserID,
			Data: map[string]interface{}{
				"presence": presence,
			},
			Timestamp: time.Now(),
		}

		// Send to sync manager's broadcast channel
		select {
		case pm.syncManager.broadcastChan <- message:
		default:
			// Channel is full, skip
		}
	}
}

// generateUserColor generates a consistent color for a user
func (pm *PresenceManager) generateUserColor(userID string) string {
	colors := []string{
		"#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7",
		"#DDA0DD", "#98D8C8", "#F7DC6F", "#BB8FCE", "#85C1E9",
	}

	// Use a simple hash to assign consistent colors
	hash := 0
	for _, char := range userID {
		hash = hash*31 + int(char)
	}

	return colors[hash%len(colors)]
}

// LockManager manages element locking for collaborative editing
type LockManager struct {
	locks       map[string]*ElementLock
	mutex       sync.RWMutex
	timeout     time.Duration
	syncManager *SyncManager
}

// ElementLock represents a lock on a canvas element
type ElementLock struct {
	ElementID string    `json:"element_id"`
	UserID    string    `json:"user_id"`
	LockedAt  time.Time `json:"locked_at"`
	ExpiresAt time.Time `json:"expires_at"`
	LockType  string    `json:"lock_type"` // "exclusive", "shared"
}

// NewLockManager creates a new lock manager
func NewLockManager(syncManager *SyncManager, timeout time.Duration) *LockManager {
	lm := &LockManager{
		locks:       make(map[string]*ElementLock),
		timeout:     timeout,
		syncManager: syncManager,
	}

	// Start cleanup routine
	go lm.cleanupRoutine()

	return lm
}

// AcquireLock attempts to acquire a lock on an element
func (lm *LockManager) AcquireLock(elementID, userID, lockType string) (*ElementLock, error) {
	lm.mutex.Lock()
	defer lm.mutex.Unlock()

	// Check if element is already locked
	if existingLock, exists := lm.locks[elementID]; exists {
		if existingLock.UserID == userID {
			// User already has the lock, refresh it
			existingLock.ExpiresAt = time.Now().Add(lm.timeout)
			return existingLock, nil
		}

		if existingLock.LockType == "exclusive" || lockType == "exclusive" {
			return nil, fmt.Errorf("element is locked by another user: %s", existingLock.UserID)
		}

		// For shared locks, allow multiple users
		if existingLock.LockType == "shared" && lockType == "shared" {
			// Create a new shared lock for this user
			lock := &ElementLock{
				ElementID: elementID,
				UserID:    userID,
				LockedAt:  time.Now(),
				ExpiresAt: time.Now().Add(lm.timeout),
				LockType:  lockType,
			}

			// Store with composite key for shared locks
			lm.locks[fmt.Sprintf("%s:%s", elementID, userID)] = lock
			lm.broadcastLockUpdate(lock, "acquired")
			return lock, nil
		}
	}

	// Create new lock
	lock := &ElementLock{
		ElementID: elementID,
		UserID:    userID,
		LockedAt:  time.Now(),
		ExpiresAt: time.Now().Add(lm.timeout),
		LockType:  lockType,
	}

	if lockType == "exclusive" {
		lm.locks[elementID] = lock
	} else {
		lm.locks[fmt.Sprintf("%s:%s", elementID, userID)] = lock
	}

	lm.broadcastLockUpdate(lock, "acquired")
	return lock, nil
}

// ReleaseLock releases a lock on an element
func (lm *LockManager) ReleaseLock(elementID, userID string) error {
	lm.mutex.Lock()
	defer lm.mutex.Unlock()

	// Check for exclusive lock
	if lock, exists := lm.locks[elementID]; exists && lock.UserID == userID {
		delete(lm.locks, elementID)
		lm.broadcastLockUpdate(lock, "released")
		return nil
	}

	// Check for shared lock
	sharedKey := fmt.Sprintf("%s:%s", elementID, userID)
	if lock, exists := lm.locks[sharedKey]; exists {
		delete(lm.locks, sharedKey)
		lm.broadcastLockUpdate(lock, "released")
		return nil
	}

	return fmt.Errorf("no lock found for element %s by user %s", elementID, userID)
}

// GetLock returns the lock information for an element
func (lm *LockManager) GetLock(elementID string) (*ElementLock, bool) {
	lm.mutex.RLock()
	defer lm.mutex.RUnlock()

	lock, exists := lm.locks[elementID]
	return lock, exists
}

// GetUserLocks returns all locks held by a user
func (lm *LockManager) GetUserLocks(userID string) []*ElementLock {
	lm.mutex.RLock()
	defer lm.mutex.RUnlock()

	var locks []*ElementLock
	for _, lock := range lm.locks {
		if lock.UserID == userID {
			locks = append(locks, lock)
		}
	}
	return locks
}

// cleanupRoutine removes expired locks
func (lm *LockManager) cleanupRoutine() {
	ticker := time.NewTicker(10 * time.Second)
	defer ticker.Stop()

	for range ticker.C {
		lm.mutex.Lock()
		now := time.Now()

		for key, lock := range lm.locks {
			if now.After(lock.ExpiresAt) {
				delete(lm.locks, key)
				lm.broadcastLockUpdate(lock, "expired")
			}
		}

		lm.mutex.Unlock()
	}
}

// broadcastLockUpdate broadcasts a lock update
func (lm *LockManager) broadcastLockUpdate(lock *ElementLock, action string) {
	if lm.syncManager != nil {
		message := WebSocketMessage{
			Type:     "lock_update",
			CanvasID: lm.syncManager.canvasID,
			UserID:   lock.UserID,
			Data: map[string]interface{}{
				"lock":   lock,
				"action": action,
			},
			Timestamp: time.Now(),
		}

		select {
		case lm.syncManager.broadcastChan <- message:
		default:
			// Channel is full, skip
		}
	}
}

// Utility functions for JSON serialization

// MarshalWebSocketMessage converts a WebSocket message to JSON
func MarshalWebSocketMessage(message WebSocketMessage) ([]byte, error) {
	return json.Marshal(message)
}

// UnmarshalWebSocketMessage converts JSON to a WebSocket message
func UnmarshalWebSocketMessage(data []byte) (*WebSocketMessage, error) {
	var message WebSocketMessage
	err := json.Unmarshal(data, &message)
	return &message, err
}
