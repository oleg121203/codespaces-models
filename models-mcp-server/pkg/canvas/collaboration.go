package canvas

import (
	"context"
	"fmt"
	"sync"
	"time"
)

// CollaborationManager manages collaborative editing sessions for canvases
type CollaborationManager struct {
	sessions   map[string]*CollaborationSession
	canvasSync map[string]*SyncManager
	presence   map[string]*PresenceManager
	locks      map[string]*LockManager
	mutex      sync.RWMutex
	ctx        context.Context
	cancel     context.CancelFunc
}

// NewCollaborationManager creates a new collaboration manager
func NewCollaborationManager() *CollaborationManager {
	ctx, cancel := context.WithCancel(context.Background())

	cm := &CollaborationManager{
		sessions:   make(map[string]*CollaborationSession),
		canvasSync: make(map[string]*SyncManager),
		presence:   make(map[string]*PresenceManager),
		locks:      make(map[string]*LockManager),
		ctx:        ctx,
		cancel:     cancel,
	}

	// Start cleanup routine
	go cm.cleanupRoutine()

	return cm
}

// CreateSession creates a new collaboration session for a canvas
func (cm *CollaborationManager) CreateSession(canvasID string, canvas *CanvasState, settings CollaborationSettings) (*CollaborationSession, error) {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	// Check if session already exists
	if session, exists := cm.sessions[canvasID]; exists {
		return session, nil
	}

	// Create new session
	session := &CollaborationSession{
		ID:           generateOperationID(),
		CanvasID:     canvasID,
		Participants: make([]CollaborationParticipant, 0),
		CreatedAt:    time.Now(),
		LastActivity: time.Now(),
		Settings:     settings,
	}

	// Create sync manager for this canvas
	syncManager := NewSyncManager(canvasID, canvas)
	cm.canvasSync[canvasID] = syncManager

	// Create presence manager
	presenceManager := NewPresenceManager(canvasID, syncManager, 5*time.Minute)
	cm.presence[canvasID] = presenceManager

	// Create lock manager
	lockManager := NewLockManager(syncManager, time.Duration(settings.LockTimeout)*time.Second)
	cm.locks[canvasID] = lockManager

	cm.sessions[canvasID] = session

	return session, nil
}

// JoinSession allows a user to join a collaboration session
func (cm *CollaborationManager) JoinSession(canvasID, userID, userName string) (*CollaborationParticipant, error) {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	session, exists := cm.sessions[canvasID]
	if !exists {
		return nil, fmt.Errorf("collaboration session not found for canvas: %s", canvasID)
	}

	// Check if user is already in the session
	for i, participant := range session.Participants {
		if participant.UserID == userID {
			session.Participants[i].LastSeen = time.Now()
			session.Participants[i].Online = true
			session.LastActivity = time.Now()
			return &session.Participants[i], nil
		}
	}

	// Check maximum participants limit
	if session.Settings.MaxParticipants > 0 && len(session.Participants) >= session.Settings.MaxParticipants {
		return nil, fmt.Errorf("session has reached maximum participants limit: %d", session.Settings.MaxParticipants)
	}

	// Create new participant
	participant := CollaborationParticipant{
		UserID:   userID,
		UserName: userName,
		Role:     "editor", // Default role
		JoinedAt: time.Now(),
		LastSeen: time.Now(),
		Online:   true,
		Color:    cm.generateUserColor(userID),
	}

	session.Participants = append(session.Participants, participant)
	session.LastActivity = time.Now()

	// Update presence
	if presenceManager, exists := cm.presence[canvasID]; exists {
		presenceManager.UpdatePresence(userID, userName, nil, nil, nil)
	}

	return &participant, nil
}

// LeaveSession allows a user to leave a collaboration session
func (cm *CollaborationManager) LeaveSession(canvasID, userID string) error {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	session, exists := cm.sessions[canvasID]
	if !exists {
		return fmt.Errorf("collaboration session not found for canvas: %s", canvasID)
	}

	// Find and remove participant
	for i, participant := range session.Participants {
		if participant.UserID == userID {
			session.Participants[i].Online = false
			session.LastActivity = time.Now()

			// Remove presence
			if presenceManager, exists := cm.presence[canvasID]; exists {
				presenceManager.RemovePresence(userID)
			}

			// Release all locks held by this user
			if lockManager, exists := cm.locks[canvasID]; exists {
				userLocks := lockManager.GetUserLocks(userID)
				for _, lock := range userLocks {
					lockManager.ReleaseLock(lock.ElementID, userID)
				}
			}

			break
		}
	}

	return nil
}

// GetSession returns a collaboration session
func (cm *CollaborationManager) GetSession(canvasID string) (*CollaborationSession, error) {
	cm.mutex.RLock()
	defer cm.mutex.RUnlock()

	session, exists := cm.sessions[canvasID]
	if !exists {
		return nil, fmt.Errorf("collaboration session not found for canvas: %s", canvasID)
	}

	return session, nil
}

// GetSyncManager returns the sync manager for a canvas
func (cm *CollaborationManager) GetSyncManager(canvasID string) (*SyncManager, error) {
	cm.mutex.RLock()
	defer cm.mutex.RUnlock()

	syncManager, exists := cm.canvasSync[canvasID]
	if !exists {
		return nil, fmt.Errorf("sync manager not found for canvas: %s", canvasID)
	}

	return syncManager, nil
}

// GetPresenceManager returns the presence manager for a canvas
func (cm *CollaborationManager) GetPresenceManager(canvasID string) (*PresenceManager, error) {
	cm.mutex.RLock()
	defer cm.mutex.RUnlock()

	presenceManager, exists := cm.presence[canvasID]
	if !exists {
		return nil, fmt.Errorf("presence manager not found for canvas: %s", canvasID)
	}

	return presenceManager, nil
}

// GetLockManager returns the lock manager for a canvas
func (cm *CollaborationManager) GetLockManager(canvasID string) (*LockManager, error) {
	cm.mutex.RLock()
	defer cm.mutex.RUnlock()

	lockManager, exists := cm.locks[canvasID]
	if !exists {
		return nil, fmt.Errorf("lock manager not found for canvas: %s", canvasID)
	}

	return lockManager, nil
}

// UpdateParticipantRole updates a participant's role
func (cm *CollaborationManager) UpdateParticipantRole(canvasID, userID, newRole string) error {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	session, exists := cm.sessions[canvasID]
	if !exists {
		return fmt.Errorf("collaboration session not found for canvas: %s", canvasID)
	}

	for i, participant := range session.Participants {
		if participant.UserID == userID {
			session.Participants[i].Role = newRole
			session.LastActivity = time.Now()
			return nil
		}
	}

	return fmt.Errorf("participant not found: %s", userID)
}

// GetActiveParticipants returns currently active participants
func (cm *CollaborationManager) GetActiveParticipants(canvasID string) ([]CollaborationParticipant, error) {
	cm.mutex.RLock()
	defer cm.mutex.RUnlock()

	session, exists := cm.sessions[canvasID]
	if !exists {
		return nil, fmt.Errorf("collaboration session not found for canvas: %s", canvasID)
	}

	var activeParticipants []CollaborationParticipant
	for _, participant := range session.Participants {
		if participant.Online {
			activeParticipants = append(activeParticipants, participant)
		}
	}

	return activeParticipants, nil
}

// CloseSession closes a collaboration session
func (cm *CollaborationManager) CloseSession(canvasID string) error {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	// Close sync manager
	if syncManager, exists := cm.canvasSync[canvasID]; exists {
		syncManager.Close()
		delete(cm.canvasSync, canvasID)
	}

	// Remove presence manager
	delete(cm.presence, canvasID)

	// Remove lock manager
	delete(cm.locks, canvasID)

	// Remove session
	delete(cm.sessions, canvasID)

	return nil
}

// cleanupRoutine removes inactive sessions
func (cm *CollaborationManager) cleanupRoutine() {
	ticker := time.NewTicker(10 * time.Minute)
	defer ticker.Stop()

	for {
		select {
		case <-cm.ctx.Done():
			return
		case <-ticker.C:
			cm.cleanupInactiveSessions()
		}
	}
}

// cleanupInactiveSessions removes sessions with no active participants
func (cm *CollaborationManager) cleanupInactiveSessions() {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	inactiveThreshold := time.Now().Add(-30 * time.Minute) // 30 minutes of inactivity

	for canvasID, session := range cm.sessions {
		// Check if session has any active participants
		hasActiveParticipants := false
		for _, participant := range session.Participants {
			if participant.Online && participant.LastSeen.After(inactiveThreshold) {
				hasActiveParticipants = true
				break
			}
		}

		// If no active participants and last activity was long ago, close session
		if !hasActiveParticipants && session.LastActivity.Before(inactiveThreshold) {
			cm.closeSessionUnsafe(canvasID)
		}
	}
}

// closeSessionUnsafe closes a session without locking (internal use)
func (cm *CollaborationManager) closeSessionUnsafe(canvasID string) {
	// Close sync manager
	if syncManager, exists := cm.canvasSync[canvasID]; exists {
		syncManager.Close()
		delete(cm.canvasSync, canvasID)
	}

	// Remove managers
	delete(cm.presence, canvasID)
	delete(cm.locks, canvasID)
	delete(cm.sessions, canvasID)
}

// generateUserColor generates a consistent color for a user
func (cm *CollaborationManager) generateUserColor(userID string) string {
	colors := []string{
		"#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7",
		"#DDA0DD", "#98D8C8", "#F7DC6F", "#BB8FCE", "#85C1E9",
		"#F8D7DA", "#D4EDDA", "#D1ECF1", "#FFF3CD", "#F5C6CB",
	}

	// Use a simple hash to assign consistent colors
	hash := 0
	for _, char := range userID {
		hash = hash*31 + int(char)
	}

	return colors[hash%len(colors)]
}

// Close shuts down the collaboration manager
func (cm *CollaborationManager) Close() {
	cm.cancel()

	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	// Close all sessions
	for canvasID := range cm.sessions {
		cm.closeSessionUnsafe(canvasID)
	}
}

// CollaborationMetrics provides metrics about collaboration activity
type CollaborationMetrics struct {
	ActiveSessions      int            `json:"active_sessions"`
	TotalParticipants   int            `json:"total_participants"`
	AverageParticipants float64        `json:"average_participants"`
	SessionsByCanvas    map[string]int `json:"sessions_by_canvas"`
	ParticipantsByRole  map[string]int `json:"participants_by_role"`
	ActivityLevel       string         `json:"activity_level"` // "low", "medium", "high"
}

// GetMetrics returns collaboration metrics
func (cm *CollaborationManager) GetMetrics() CollaborationMetrics {
	cm.mutex.RLock()
	defer cm.mutex.RUnlock()

	metrics := CollaborationMetrics{
		ActiveSessions:     len(cm.sessions),
		SessionsByCanvas:   make(map[string]int),
		ParticipantsByRole: make(map[string]int),
	}

	totalParticipants := 0

	for canvasID, session := range cm.sessions {
		activeParticipants := 0
		for _, participant := range session.Participants {
			if participant.Online {
				activeParticipants++
				totalParticipants++
				metrics.ParticipantsByRole[participant.Role]++
			}
		}

		if activeParticipants > 0 {
			metrics.SessionsByCanvas[canvasID] = activeParticipants
		}
	}

	metrics.TotalParticipants = totalParticipants

	if metrics.ActiveSessions > 0 {
		metrics.AverageParticipants = float64(totalParticipants) / float64(metrics.ActiveSessions)
	}

	// Determine activity level
	if metrics.ActiveSessions == 0 {
		metrics.ActivityLevel = "low"
	} else if metrics.AverageParticipants < 2 {
		metrics.ActivityLevel = "low"
	} else if metrics.AverageParticipants < 5 {
		metrics.ActivityLevel = "medium"
	} else {
		metrics.ActivityLevel = "high"
	}

	return metrics
}

// SessionHealth represents the health status of a collaboration session
type SessionHealth struct {
	CanvasID           string    `json:"canvas_id"`
	Status             string    `json:"status"` // "healthy", "degraded", "unhealthy"
	ActiveParticipants int       `json:"active_participants"`
	LastActivity       time.Time `json:"last_activity"`
	SyncHealth         string    `json:"sync_health"`
	Issues             []string  `json:"issues,omitempty"`
}

// GetSessionHealth returns the health status of a session
func (cm *CollaborationManager) GetSessionHealth(canvasID string) (*SessionHealth, error) {
	cm.mutex.RLock()
	defer cm.mutex.RUnlock()

	session, exists := cm.sessions[canvasID]
	if !exists {
		return nil, fmt.Errorf("collaboration session not found for canvas: %s", canvasID)
	}

	health := &SessionHealth{
		CanvasID:     canvasID,
		Status:       "healthy",
		LastActivity: session.LastActivity,
		Issues:       make([]string, 0),
	}

	// Count active participants
	now := time.Now()
	activeThreshold := now.Add(-5 * time.Minute)

	for _, participant := range session.Participants {
		if participant.Online && participant.LastSeen.After(activeThreshold) {
			health.ActiveParticipants++
		}
	}

	// Check sync manager health
	if syncManager, exists := cm.canvasSync[canvasID]; exists {
		syncStatus := syncManager.GetSyncStatus()
		health.SyncHealth = syncStatus.SyncHealth

		if syncStatus.SyncHealth != "healthy" {
			health.Status = "degraded"
			health.Issues = append(health.Issues, fmt.Sprintf("sync degraded: %d pending operations", syncStatus.PendingOperations))
		}
	} else {
		health.Status = "unhealthy"
		health.Issues = append(health.Issues, "sync manager not found")
	}

	// Check if session is stale
	if session.LastActivity.Before(now.Add(-30 * time.Minute)) {
		health.Status = "degraded"
		health.Issues = append(health.Issues, "session inactive for >30 minutes")
	}

	// Check if no active participants
	if health.ActiveParticipants == 0 {
		health.Status = "unhealthy"
		health.Issues = append(health.Issues, "no active participants")
	}

	return health, nil
}

// GetAllSessionsHealth returns health status for all sessions
func (cm *CollaborationManager) GetAllSessionsHealth() map[string]*SessionHealth {
	cm.mutex.RLock()
	defer cm.mutex.RUnlock()

	result := make(map[string]*SessionHealth)

	for canvasID := range cm.sessions {
		if health, err := cm.GetSessionHealth(canvasID); err == nil {
			result[canvasID] = health
		}
	}

	return result
}

// BroadcastMessage broadcasts a message to all participants in a session
func (cm *CollaborationManager) BroadcastMessage(canvasID, messageType string, data map[string]interface{}) error {
	syncManager, err := cm.GetSyncManager(canvasID)
	if err != nil {
		return err
	}

	message := WebSocketMessage{
		Type:      messageType,
		CanvasID:  canvasID,
		UserID:    "system",
		Data:      data,
		Timestamp: time.Now(),
	}

	// Send through sync manager's broadcast channel
	select {
	case syncManager.broadcastChan <- message:
		return nil
	default:
		return fmt.Errorf("broadcast channel is full")
	}
}

// HandleCursorUpdate handles cursor position updates from participants
func (cm *CollaborationManager) HandleCursorUpdate(canvasID, userID, userName string, position Position) error {
	presenceManager, err := cm.GetPresenceManager(canvasID)
	if err != nil {
		return err
	}

	presenceManager.UpdatePresence(userID, userName, &position, nil, map[string]interface{}{
		"cursor_update": true,
	})

	return nil
}

// HandleSelectionUpdate handles selection updates from participants
func (cm *CollaborationManager) HandleSelectionUpdate(canvasID, userID, userName string, selection []string) error {
	presenceManager, err := cm.GetPresenceManager(canvasID)
	if err != nil {
		return err
	}

	presenceManager.UpdatePresence(userID, userName, nil, selection, map[string]interface{}{
		"selection_update": true,
	})

	return nil
}
