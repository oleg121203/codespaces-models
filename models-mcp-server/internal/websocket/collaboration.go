package websocket

import (
	"context"
	"encoding/json"
	"fmt"
	"sync"
	"time"
)

// CollaborationManager manages real-time collaboration features
type CollaborationManager struct {
	hub                  *Hub
	eventBus             *EventBus
	sessions             map[string]*CollaborationSession // sessionID -> session
	userSessions         map[string]map[string]bool       // userID -> sessionIDs
	sessionsByCanvas     map[string]map[string]bool       // canvasID -> sessionIDs
	operationalTransform *OperationalTransform
	mutex                sync.RWMutex
	config               *CollaborationConfig
}

// CollaborationSession represents a collaborative editing session
type CollaborationSession struct {
	ID             string                    `json:"id"`
	CanvasID       string                    `json:"canvas_id"`
	Name           string                    `json:"name"`
	Description    string                    `json:"description"`
	Owner          string                    `json:"owner"`
	Participants   map[string]*Participant   `json:"participants"`
	Permissions    *SessionPermissions       `json:"permissions"`
	CreatedAt      time.Time                 `json:"created_at"`
	LastActivity   time.Time                 `json:"last_activity"`
	Status         SessionStatus             `json:"status"`
	Settings       *SessionSettings          `json:"settings"`
	OperationQueue []*CollaborativeOperation `json:"operation_queue"`
	Version        int64                     `json:"version"`
	mutex          sync.RWMutex
}

// Participant represents a collaboration participant
type Participant struct {
	UserID       string                 `json:"user_id"`
	UserName     string                 `json:"user_name"`
	UserEmail    string                 `json:"user_email"`
	Role         ParticipantRole        `json:"role"`
	Status       ParticipantStatus      `json:"status"`
	JoinedAt     time.Time              `json:"joined_at"`
	LastActivity time.Time              `json:"last_activity"`
	Cursor       *CursorPosition        `json:"cursor,omitempty"`
	Selection    *SelectionData         `json:"selection,omitempty"`
	Permissions  []string               `json:"permissions"`
	Color        string                 `json:"color"`
	Metadata     map[string]interface{} `json:"metadata,omitempty"`
}

// SessionPermissions defines session-level permissions
type SessionPermissions struct {
	AllowGuests     bool     `json:"allow_guests"`
	RequireApproval bool     `json:"require_approval"`
	AllowedDomains  []string `json:"allowed_domains,omitempty"`
	MaxParticipants int      `json:"max_participants"`
	ReadOnly        bool     `json:"read_only"`
}

// SessionSettings contains session configuration
type SessionSettings struct {
	AutoSave         bool          `json:"auto_save"`
	AutoSaveInterval time.Duration `json:"auto_save_interval"`
	ShowCursors      bool          `json:"show_cursors"`
	ShowSelections   bool          `json:"show_selections"`
	ShowTyping       bool          `json:"show_typing"`
	ConflictStrategy string        `json:"conflict_strategy"`
	EnableHistory    bool          `json:"enable_history"`
	MaxHistorySize   int           `json:"max_history_size"`
}

// CollaborativeOperation represents an operation in a collaborative context
type CollaborativeOperation struct {
	ID           string                 `json:"id"`
	SessionID    string                 `json:"session_id"`
	UserID       string                 `json:"user_id"`
	Operation    *CanvasOperation       `json:"operation"`
	Version      int64                  `json:"version"`
	Dependencies []string               `json:"dependencies,omitempty"`
	Timestamp    time.Time              `json:"timestamp"`
	Applied      bool                   `json:"applied"`
	Transformed  bool                   `json:"transformed"`
	Metadata     map[string]interface{} `json:"metadata,omitempty"`
}

// SelectionData represents a user's selection
type SelectionData struct {
	ElementIDs []string  `json:"element_ids"`
	StartPos   *Position `json:"start_pos,omitempty"`
	EndPos     *Position `json:"end_pos,omitempty"`
	Type       string    `json:"type"` // "elements", "region", "text"
}

// Enums
type SessionStatus string
type ParticipantRole string
type ParticipantStatus string

const (
	SessionActive   SessionStatus = "active"
	SessionPaused   SessionStatus = "paused"
	SessionEnded    SessionStatus = "ended"
	SessionArchived SessionStatus = "archived"

	RoleOwner       ParticipantRole = "owner"
	RoleEditor      ParticipantRole = "editor"
	RoleViewer      ParticipantRole = "viewer"
	RoleCommentator ParticipantRole = "commentator"

	StatusOnline  ParticipantStatus = "online"
	StatusAway    ParticipantStatus = "away"
	StatusBusy    ParticipantStatus = "busy"
	StatusOffline ParticipantStatus = "offline"
)

// CollaborationConfig contains configuration for collaboration features
type CollaborationConfig struct {
	MaxSessions         int           `json:"max_sessions"`
	MaxParticipants     int           `json:"max_participants"`
	SessionTimeout      time.Duration `json:"session_timeout"`
	IdleTimeout         time.Duration `json:"idle_timeout"`
	OperationBufferSize int           `json:"operation_buffer_size"`
	EnableOT            bool          `json:"enable_ot"`   // Operational Transform
	EnableCRDT          bool          `json:"enable_crdt"` // Conflict-free Replicated Data Types
}

// DefaultCollaborationConfig returns default configuration
func DefaultCollaborationConfig() *CollaborationConfig {
	return &CollaborationConfig{
		MaxSessions:         1000,
		MaxParticipants:     50,
		SessionTimeout:      24 * time.Hour,
		IdleTimeout:         30 * time.Minute,
		OperationBufferSize: 1000,
		EnableOT:            true,
		EnableCRDT:          false,
	}
}

// NewCollaborationManager creates a new collaboration manager
func NewCollaborationManager(hub *Hub, eventBus *EventBus, config *CollaborationConfig) *CollaborationManager {
	if config == nil {
		config = DefaultCollaborationConfig()
	}

	manager := &CollaborationManager{
		hub:                  hub,
		eventBus:             eventBus,
		sessions:             make(map[string]*CollaborationSession),
		userSessions:         make(map[string]map[string]bool),
		sessionsByCanvas:     make(map[string]map[string]bool),
		operationalTransform: NewOperationalTransform(),
		config:               config,
	}

	// Register event handlers
	eventBus.RegisterHandler(manager)

	// Start cleanup routine
	go manager.cleanupRoutine()

	return manager
}

// CreateSession creates a new collaboration session
func (cm *CollaborationManager) CreateSession(canvasID, userID, name, description string) (*CollaborationSession, error) {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	if len(cm.sessions) >= cm.config.MaxSessions {
		return nil, fmt.Errorf("maximum number of sessions reached")
	}

	sessionID := fmt.Sprintf("session-%d", time.Now().UnixNano())

	session := &CollaborationSession{
		ID:           sessionID,
		CanvasID:     canvasID,
		Name:         name,
		Description:  description,
		Owner:        userID,
		Participants: make(map[string]*Participant),
		Permissions: &SessionPermissions{
			AllowGuests:     true,
			RequireApproval: false,
			MaxParticipants: cm.config.MaxParticipants,
			ReadOnly:        false,
		},
		CreatedAt:    time.Now(),
		LastActivity: time.Now(),
		Status:       SessionActive,
		Settings: &SessionSettings{
			AutoSave:         true,
			AutoSaveInterval: 30 * time.Second,
			ShowCursors:      true,
			ShowSelections:   true,
			ShowTyping:       true,
			ConflictStrategy: "operational_transform",
			EnableHistory:    true,
			MaxHistorySize:   1000,
		},
		OperationQueue: make([]*CollaborativeOperation, 0),
		Version:        1,
	}

	cm.sessions[sessionID] = session

	// Update indexes
	if cm.sessionsByCanvas[canvasID] == nil {
		cm.sessionsByCanvas[canvasID] = make(map[string]bool)
	}
	cm.sessionsByCanvas[canvasID][sessionID] = true

	return session, nil
}

// JoinSession adds a participant to a session
func (cm *CollaborationManager) JoinSession(sessionID, userID, userName, userEmail string) (*Participant, error) {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	session, exists := cm.sessions[sessionID]
	if !exists {
		return nil, fmt.Errorf("session not found")
	}

	session.mutex.Lock()
	defer session.mutex.Unlock()

	// Check if user is already in session
	if existing, exists := session.Participants[userID]; exists {
		existing.Status = StatusOnline
		existing.LastActivity = time.Now()
		return existing, nil
	}

	// Check session limits
	if len(session.Participants) >= session.Permissions.MaxParticipants {
		return nil, fmt.Errorf("session is full")
	}

	// Determine role
	role := RoleEditor
	if userID == session.Owner {
		role = RoleOwner
	}

	participant := &Participant{
		UserID:       userID,
		UserName:     userName,
		UserEmail:    userEmail,
		Role:         role,
		Status:       StatusOnline,
		JoinedAt:     time.Now(),
		LastActivity: time.Now(),
		Permissions:  cm.getRolePermissions(role),
		Color:        cm.generateUserColor(userID),
	}

	session.Participants[userID] = participant
	session.LastActivity = time.Now()

	// Update user sessions index
	if cm.userSessions[userID] == nil {
		cm.userSessions[userID] = make(map[string]bool)
	}
	cm.userSessions[userID][sessionID] = true

	// Publish join event
	cm.publishParticipantEvent(EventTypeClientJoinedRoom, session, participant)

	return participant, nil
}

// LeaveSession removes a participant from a session
func (cm *CollaborationManager) LeaveSession(sessionID, userID string) error {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	session, exists := cm.sessions[sessionID]
	if !exists {
		return fmt.Errorf("session not found")
	}

	session.mutex.Lock()
	defer session.mutex.Unlock()

	participant, exists := session.Participants[userID]
	if !exists {
		return fmt.Errorf("participant not found")
	}

	// Remove participant
	delete(session.Participants, userID)
	session.LastActivity = time.Now()

	// Update user sessions index
	if sessions := cm.userSessions[userID]; sessions != nil {
		delete(sessions, sessionID)
		if len(sessions) == 0 {
			delete(cm.userSessions, userID)
		}
	}

	// Publish leave event
	cm.publishParticipantEvent(EventTypeClientLeftRoom, session, participant)

	// End session if no participants left
	if len(session.Participants) == 0 {
		session.Status = SessionEnded
	}

	return nil
}

// ProcessOperation processes a collaborative operation
func (cm *CollaborationManager) ProcessOperation(sessionID, userID string, operation *CanvasOperation) error {
	cm.mutex.RLock()
	session, exists := cm.sessions[sessionID]
	cm.mutex.RUnlock()

	if !exists {
		return fmt.Errorf("session not found")
	}

	session.mutex.Lock()
	defer session.mutex.Unlock()

	participant, exists := session.Participants[userID]
	if !exists {
		return fmt.Errorf("participant not found")
	}

	// Check permissions
	if !cm.hasOperationPermission(participant, operation) {
		return fmt.Errorf("insufficient permissions")
	}

	// Create collaborative operation
	colabOp := &CollaborativeOperation{
		ID:        fmt.Sprintf("op-%d", time.Now().UnixNano()),
		SessionID: sessionID,
		UserID:    userID,
		Operation: operation,
		Version:   session.Version,
		Timestamp: time.Now(),
		Applied:   false,
	}

	// Apply operational transform if enabled
	if cm.config.EnableOT {
		transformedOp, err := cm.operationalTransform.Transform(session, colabOp)
		if err != nil {
			return fmt.Errorf("operational transform failed: %w", err)
		}
		colabOp = transformedOp
		colabOp.Transformed = true
	}

	// Add to operation queue
	session.OperationQueue = append(session.OperationQueue, colabOp)
	session.Version++
	session.LastActivity = time.Now()
	participant.LastActivity = time.Now()

	// Apply operation
	colabOp.Applied = true

	// Broadcast to other participants
	return cm.broadcastOperation(session, colabOp, userID)
}

// UpdateCursor updates a participant's cursor position
func (cm *CollaborationManager) UpdateCursor(sessionID, userID string, position *Position) error {
	cm.mutex.RLock()
	session, exists := cm.sessions[sessionID]
	cm.mutex.RUnlock()

	if !exists {
		return fmt.Errorf("session not found")
	}

	session.mutex.Lock()
	defer session.mutex.Unlock()

	participant, exists := session.Participants[userID]
	if !exists {
		return fmt.Errorf("participant not found")
	}

	// Update cursor
	participant.Cursor = &CursorPosition{
		UserID:    userID,
		UserName:  participant.UserName,
		CanvasID:  session.CanvasID,
		Position:  *position,
		Timestamp: time.Now(),
		Color:     participant.Color,
	}
	participant.LastActivity = time.Now()

	// Broadcast cursor update
	return cm.broadcastCursor(session, participant, userID)
}

// UpdateSelection updates a participant's selection
func (cm *CollaborationManager) UpdateSelection(sessionID, userID string, selection *SelectionData) error {
	cm.mutex.RLock()
	session, exists := cm.sessions[sessionID]
	cm.mutex.RUnlock()

	if !exists {
		return fmt.Errorf("session not found")
	}

	session.mutex.Lock()
	defer session.mutex.Unlock()

	participant, exists := session.Participants[userID]
	if !exists {
		return fmt.Errorf("participant not found")
	}

	// Update selection
	participant.Selection = selection
	participant.LastActivity = time.Now()

	// Broadcast selection update
	return cm.broadcastSelection(session, participant, userID)
}

// GetSession returns a session by ID
func (cm *CollaborationManager) GetSession(sessionID string) (*CollaborationSession, error) {
	cm.mutex.RLock()
	defer cm.mutex.RUnlock()

	session, exists := cm.sessions[sessionID]
	if !exists {
		return nil, fmt.Errorf("session not found")
	}

	return session, nil
}

// GetSessionsByCanvas returns all sessions for a canvas
func (cm *CollaborationManager) GetSessionsByCanvas(canvasID string) []*CollaborationSession {
	cm.mutex.RLock()
	defer cm.mutex.RUnlock()

	sessionIDs := cm.sessionsByCanvas[canvasID]
	sessions := make([]*CollaborationSession, 0, len(sessionIDs))

	for sessionID := range sessionIDs {
		if session := cm.sessions[sessionID]; session != nil {
			sessions = append(sessions, session)
		}
	}

	return sessions
}

// GetUserSessions returns all sessions for a user
func (cm *CollaborationManager) GetUserSessions(userID string) []*CollaborationSession {
	cm.mutex.RLock()
	defer cm.mutex.RUnlock()

	sessionIDs := cm.userSessions[userID]
	sessions := make([]*CollaborationSession, 0, len(sessionIDs))

	for sessionID := range sessionIDs {
		if session := cm.sessions[sessionID]; session != nil {
			sessions = append(sessions, session)
		}
	}

	return sessions
}

// Event handling implementation
func (cm *CollaborationManager) HandleEvent(ctx context.Context, event *Event) error {
	switch event.Type {
	case EventTypeLiveEdit:
		return cm.handleLiveEdit(ctx, event)
	case EventTypeCursorMove:
		return cm.handleCursorMove(ctx, event)
	case EventTypeUserPresence:
		return cm.handleUserPresence(ctx, event)
	}
	return nil
}

func (cm *CollaborationManager) GetEventTypes() []EventType {
	return []EventType{
		EventTypeLiveEdit,
		EventTypeCursorMove,
		EventTypeUserPresence,
	}
}

func (cm *CollaborationManager) GetPriority() EventPriority {
	return PriorityHigh
}

// Private methods

func (cm *CollaborationManager) cleanupRoutine() {
	ticker := time.NewTicker(5 * time.Minute)
	defer ticker.Stop()

	for range ticker.C {
		cm.cleanupIdleSessions()
	}
}

func (cm *CollaborationManager) cleanupIdleSessions() {
	cm.mutex.Lock()
	defer cm.mutex.Unlock()

	now := time.Now()

	for sessionID, session := range cm.sessions {
		session.mutex.Lock()

		// Remove idle participants
		for _, participant := range session.Participants {
			if now.Sub(participant.LastActivity) > cm.config.IdleTimeout {
				participant.Status = StatusOffline
			}
		}

		// End inactive sessions
		if now.Sub(session.LastActivity) > cm.config.SessionTimeout {
			session.Status = SessionEnded
		}

		// Clean up ended sessions
		if session.Status == SessionEnded && now.Sub(session.LastActivity) > time.Hour {
			delete(cm.sessions, sessionID)

			// Clean up indexes
			if canvasSessions := cm.sessionsByCanvas[session.CanvasID]; canvasSessions != nil {
				delete(canvasSessions, sessionID)
			}

			for userID := range session.Participants {
				if userSessions := cm.userSessions[userID]; userSessions != nil {
					delete(userSessions, sessionID)
				}
			}
		}

		session.mutex.Unlock()
	}
}

func (cm *CollaborationManager) getRolePermissions(role ParticipantRole) []string {
	switch role {
	case RoleOwner:
		return []string{"read", "write", "delete", "invite", "admin"}
	case RoleEditor:
		return []string{"read", "write"}
	case RoleCommentator:
		return []string{"read", "comment"}
	case RoleViewer:
		return []string{"read"}
	default:
		return []string{"read"}
	}
}

func (cm *CollaborationManager) generateUserColor(userID string) string {
	// Simple color generation based on user ID hash
	colors := []string{"#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7", "#DDA0DD", "#98D8C8"}
	hash := 0
	for _, c := range userID {
		hash = hash*31 + int(c)
	}
	return colors[hash%len(colors)]
}

func (cm *CollaborationManager) hasOperationPermission(participant *Participant, operation *CanvasOperation) bool {
	for _, permission := range participant.Permissions {
		if permission == "write" || permission == "*" {
			return true
		}
	}
	return false
}

func (cm *CollaborationManager) broadcastOperation(session *CollaborationSession, operation *CollaborativeOperation, excludeUserID string) error {
	message := map[string]interface{}{
		"type":       "collaborative_operation",
		"session_id": session.ID,
		"operation":  operation,
		"timestamp":  time.Now(),
	}

	return cm.broadcastToSession(session, message, excludeUserID)
}

func (cm *CollaborationManager) broadcastCursor(session *CollaborationSession, participant *Participant, excludeUserID string) error {
	message := map[string]interface{}{
		"type":        "cursor_update",
		"session_id":  session.ID,
		"participant": participant,
		"cursor":      participant.Cursor,
		"timestamp":   time.Now(),
	}

	return cm.broadcastToSession(session, message, excludeUserID)
}

func (cm *CollaborationManager) broadcastSelection(session *CollaborationSession, participant *Participant, excludeUserID string) error {
	message := map[string]interface{}{
		"type":        "selection_update",
		"session_id":  session.ID,
		"participant": participant,
		"selection":   participant.Selection,
		"timestamp":   time.Now(),
	}

	return cm.broadcastToSession(session, message, excludeUserID)
}

func (cm *CollaborationManager) broadcastToSession(session *CollaborationSession, message map[string]interface{}, excludeUserID string) error {
	messageObj := &Message{
		Type:      message["type"].(string),
		Sender:    "system",
		Room:      session.CanvasID,
		Data:      message,
		Timestamp: time.Now(),
	}

	data, _ := json.Marshal(messageObj)
	cm.hub.SendToRoom(session.CanvasID, data)
	return nil
}

func (cm *CollaborationManager) publishParticipantEvent(eventType EventType, session *CollaborationSession, participant *Participant) {
	event := &Event{
		Type:   eventType,
		Source: "collaboration_manager",
		Room:   session.CanvasID,
		Data: map[string]interface{}{
			"session_id":  session.ID,
			"participant": participant,
		},
		Priority: PriorityNormal,
	}

	cm.eventBus.Publish(event)
}

func (cm *CollaborationManager) handleLiveEdit(ctx context.Context, event *Event) error {
	// Handle live editing events
	return nil
}

func (cm *CollaborationManager) handleCursorMove(ctx context.Context, event *Event) error {
	// Handle cursor movement events
	return nil
}

func (cm *CollaborationManager) handleUserPresence(ctx context.Context, event *Event) error {
	// Handle user presence events
	return nil
}
