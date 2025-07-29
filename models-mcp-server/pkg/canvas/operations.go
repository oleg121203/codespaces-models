package canvas

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"time"
)

// OperationProcessor handles canvas operations with CRDT-like behavior
type OperationProcessor struct {
	canvasID string
	userID   string
}

// NewOperationProcessor creates a new operation processor
func NewOperationProcessor(canvasID, userID string) *OperationProcessor {
	return &OperationProcessor{
		canvasID: canvasID,
		userID:   userID,
	}
}

// ApplyOperation applies an operation to the canvas state
func (op *OperationProcessor) ApplyOperation(canvas *CanvasState, operation *CanvasOperation) error {
	switch operation.Type {
	case OperationTypeCreate:
		return op.applyCreateOperation(canvas, operation)
	case OperationTypeUpdate:
		return op.applyUpdateOperation(canvas, operation)
	case OperationTypeDelete:
		return op.applyDeleteOperation(canvas, operation)
	case OperationTypeMove:
		return op.applyMoveOperation(canvas, operation)
	case OperationTypeResize:
		return op.applyResizeOperation(canvas, operation)
	case OperationTypeConnect:
		return op.applyConnectOperation(canvas, operation)
	case OperationTypeDisconnect:
		return op.applyDisconnectOperation(canvas, operation)
	case OperationTypeLock:
		return op.applyLockOperation(canvas, operation)
	case OperationTypeUnlock:
		return op.applyUnlockOperation(canvas, operation)
	default:
		return fmt.Errorf("unknown operation type: %s", operation.Type)
	}
}

// CreateElementOperation creates an operation to add a new element
func (op *OperationProcessor) CreateElementOperation(element CanvasElement) *CanvasOperation {
	return &CanvasOperation{
		ID:        generateOperationID(),
		Type:      OperationTypeCreate,
		Timestamp: time.Now(),
		UserID:    op.userID,
		Target:    element.ID,
		Data: map[string]interface{}{
			"element_type": element.Type,
			"position":     element.Position,
			"size":         element.Size,
			"properties":   element.Properties,
			"config":       element.Config,
			"style":        element.Style,
		},
	}
}

// UpdateElementOperation creates an operation to update an element
func (op *OperationProcessor) UpdateElementOperation(elementID string, updates map[string]interface{}) *CanvasOperation {
	return &CanvasOperation{
		ID:        generateOperationID(),
		Type:      OperationTypeUpdate,
		Timestamp: time.Now(),
		UserID:    op.userID,
		Target:    elementID,
		Data:      updates,
	}
}

// DeleteElementOperation creates an operation to delete an element
func (op *OperationProcessor) DeleteElementOperation(elementID string) *CanvasOperation {
	return &CanvasOperation{
		ID:        generateOperationID(),
		Type:      OperationTypeDelete,
		Timestamp: time.Now(),
		UserID:    op.userID,
		Target:    elementID,
		Data:      map[string]interface{}{},
	}
}

// MoveElementOperation creates an operation to move an element
func (op *OperationProcessor) MoveElementOperation(elementID string, newPosition Position) *CanvasOperation {
	return &CanvasOperation{
		ID:        generateOperationID(),
		Type:      OperationTypeMove,
		Timestamp: time.Now(),
		UserID:    op.userID,
		Target:    elementID,
		Data: map[string]interface{}{
			"position": newPosition,
		},
	}
}

// ResizeElementOperation creates an operation to resize an element
func (op *OperationProcessor) ResizeElementOperation(elementID string, newSize Size) *CanvasOperation {
	return &CanvasOperation{
		ID:        generateOperationID(),
		Type:      OperationTypeResize,
		Timestamp: time.Now(),
		UserID:    op.userID,
		Target:    elementID,
		Data: map[string]interface{}{
			"size": newSize,
		},
	}
}

// CreateConnectionOperation creates an operation to connect two elements
func (op *OperationProcessor) CreateConnectionOperation(connection CanvasConnection) *CanvasOperation {
	return &CanvasOperation{
		ID:        generateOperationID(),
		Type:      OperationTypeConnect,
		Timestamp: time.Now(),
		UserID:    op.userID,
		Target:    connection.ID,
		Data: map[string]interface{}{
			"source_id": connection.SourceID,
			"target_id": connection.TargetID,
			"type":      connection.Type,
			"style":     connection.Style,
			"config":    connection.Config,
		},
	}
}

// DeleteConnectionOperation creates an operation to disconnect elements
func (op *OperationProcessor) DeleteConnectionOperation(connectionID string) *CanvasOperation {
	return &CanvasOperation{
		ID:        generateOperationID(),
		Type:      OperationTypeDisconnect,
		Timestamp: time.Now(),
		UserID:    op.userID,
		Target:    connectionID,
		Data:      map[string]interface{}{},
	}
}

// LockElementOperation creates an operation to lock an element
func (op *OperationProcessor) LockElementOperation(elementID string) *CanvasOperation {
	return &CanvasOperation{
		ID:        generateOperationID(),
		Type:      OperationTypeLock,
		Timestamp: time.Now(),
		UserID:    op.userID,
		Target:    elementID,
		Data: map[string]interface{}{
			"locked_by": op.userID,
		},
	}
}

// UnlockElementOperation creates an operation to unlock an element
func (op *OperationProcessor) UnlockElementOperation(elementID string) *CanvasOperation {
	return &CanvasOperation{
		ID:        generateOperationID(),
		Type:      OperationTypeUnlock,
		Timestamp: time.Now(),
		UserID:    op.userID,
		Target:    elementID,
		Data:      map[string]interface{}{},
	}
}

// Private methods for applying operations

func (op *OperationProcessor) applyCreateOperation(canvas *CanvasState, operation *CanvasOperation) error {
	// Check if element already exists (idempotency)
	if canvas.GetElement(operation.Target) != nil {
		return nil // Element already exists, operation is idempotent
	}

	// Extract element data from operation
	elementType, ok := operation.Data["element_type"].(ElementType)
	if !ok {
		return fmt.Errorf("invalid element_type in create operation")
	}

	position, ok := operation.Data["position"].(Position)
	if !ok {
		return fmt.Errorf("invalid position in create operation")
	}

	size, ok := operation.Data["size"].(Size)
	if !ok {
		return fmt.Errorf("invalid size in create operation")
	}

	// Create new element
	element := CanvasElement{
		ID:       operation.Target,
		Type:     elementType,
		Position: position,
		Size:     size,
		Locked:   false,
	}

	// Set optional properties
	if properties, ok := operation.Data["properties"].(map[string]interface{}); ok {
		element.Properties = properties
	}
	if config, ok := operation.Data["config"].(ElementConfig); ok {
		element.Config = config
	}
	if style, ok := operation.Data["style"].(ElementStyle); ok {
		element.Style = style
	}

	canvas.AddElement(element)
	return nil
}

func (op *OperationProcessor) applyUpdateOperation(canvas *CanvasState, operation *CanvasOperation) error {
	element := canvas.GetElement(operation.Target)
	if element == nil {
		return fmt.Errorf("element not found: %s", operation.Target)
	}

	// Check if element is locked by another user
	if element.Locked && element.LockedBy != operation.UserID {
		return fmt.Errorf("element is locked by another user: %s", element.LockedBy)
	}

	// Apply updates
	for key, value := range operation.Data {
		switch key {
		case "properties":
			if properties, ok := value.(map[string]interface{}); ok {
				if element.Properties == nil {
					element.Properties = make(map[string]interface{})
				}
				for k, v := range properties {
					element.Properties[k] = v
				}
			}
		case "config":
			if config, ok := value.(ElementConfig); ok {
				element.Config = config
			}
		case "style":
			if style, ok := value.(ElementStyle); ok {
				element.Style = style
			}
		}
	}

	canvas.Version++
	canvas.UpdatedAt = time.Now()
	return nil
}

func (op *OperationProcessor) applyDeleteOperation(canvas *CanvasState, operation *CanvasOperation) error {
	element := canvas.GetElement(operation.Target)
	if element == nil {
		return nil // Element doesn't exist, operation is idempotent
	}

	// Check if element is locked by another user
	if element.Locked && element.LockedBy != operation.UserID {
		return fmt.Errorf("element is locked by another user: %s", element.LockedBy)
	}

	// Remove all connections involving this element
	var connectionsToRemove []string
	for _, conn := range canvas.Connections {
		if conn.SourceID == operation.Target || conn.TargetID == operation.Target {
			connectionsToRemove = append(connectionsToRemove, conn.ID)
		}
	}

	for _, connID := range connectionsToRemove {
		canvas.RemoveConnection(connID)
	}

	// Remove the element
	canvas.RemoveElement(operation.Target)
	return nil
}

func (op *OperationProcessor) applyMoveOperation(canvas *CanvasState, operation *CanvasOperation) error {
	element := canvas.GetElement(operation.Target)
	if element == nil {
		return fmt.Errorf("element not found: %s", operation.Target)
	}

	// Check if element is locked by another user
	if element.Locked && element.LockedBy != operation.UserID {
		return fmt.Errorf("element is locked by another user: %s", element.LockedBy)
	}

	if position, ok := operation.Data["position"].(Position); ok {
		element.Position = position
		canvas.Version++
		canvas.UpdatedAt = time.Now()
	}

	return nil
}

func (op *OperationProcessor) applyResizeOperation(canvas *CanvasState, operation *CanvasOperation) error {
	element := canvas.GetElement(operation.Target)
	if element == nil {
		return fmt.Errorf("element not found: %s", operation.Target)
	}

	// Check if element is locked by another user
	if element.Locked && element.LockedBy != operation.UserID {
		return fmt.Errorf("element is locked by another user: %s", element.LockedBy)
	}

	if size, ok := operation.Data["size"].(Size); ok {
		element.Size = size
		canvas.Version++
		canvas.UpdatedAt = time.Now()
	}

	return nil
}

func (op *OperationProcessor) applyConnectOperation(canvas *CanvasState, operation *CanvasOperation) error {
	// Check if connection already exists
	if canvas.GetConnection(operation.Target) != nil {
		return nil // Connection already exists, operation is idempotent
	}

	sourceID, ok := operation.Data["source_id"].(string)
	if !ok {
		return fmt.Errorf("invalid source_id in connect operation")
	}

	targetID, ok := operation.Data["target_id"].(string)
	if !ok {
		return fmt.Errorf("invalid target_id in connect operation")
	}

	// Verify source and target elements exist
	if canvas.GetElement(sourceID) == nil {
		return fmt.Errorf("source element not found: %s", sourceID)
	}
	if canvas.GetElement(targetID) == nil {
		return fmt.Errorf("target element not found: %s", targetID)
	}

	connection := CanvasConnection{
		ID:       operation.Target,
		SourceID: sourceID,
		TargetID: targetID,
	}

	// Set optional properties
	if connType, ok := operation.Data["type"].(ConnectionType); ok {
		connection.Type = connType
	}
	if style, ok := operation.Data["style"].(ConnectionStyle); ok {
		connection.Style = style
	}
	if config, ok := operation.Data["config"].(ConnectionConfig); ok {
		connection.Config = config
	}

	canvas.AddConnection(connection)
	return nil
}

func (op *OperationProcessor) applyDisconnectOperation(canvas *CanvasState, operation *CanvasOperation) error {
	connection := canvas.GetConnection(operation.Target)
	if connection == nil {
		return nil // Connection doesn't exist, operation is idempotent
	}

	canvas.RemoveConnection(operation.Target)
	return nil
}

func (op *OperationProcessor) applyLockOperation(canvas *CanvasState, operation *CanvasOperation) error {
	element := canvas.GetElement(operation.Target)
	if element == nil {
		return fmt.Errorf("element not found: %s", operation.Target)
	}

	// Check if already locked by the same user
	if element.Locked && element.LockedBy == operation.UserID {
		return nil // Already locked by this user
	}

	// Check if locked by another user
	if element.Locked && element.LockedBy != operation.UserID {
		return fmt.Errorf("element is already locked by another user: %s", element.LockedBy)
	}

	element.Locked = true
	element.LockedBy = operation.UserID
	canvas.Version++
	canvas.UpdatedAt = time.Now()
	return nil
}

func (op *OperationProcessor) applyUnlockOperation(canvas *CanvasState, operation *CanvasOperation) error {
	element := canvas.GetElement(operation.Target)
	if element == nil {
		return fmt.Errorf("element not found: %s", operation.Target)
	}

	// Only the user who locked it or an admin can unlock
	if element.Locked && element.LockedBy != operation.UserID {
		// TODO: Check if user is admin
		return fmt.Errorf("element can only be unlocked by the user who locked it: %s", element.LockedBy)
	}

	element.Locked = false
	element.LockedBy = ""
	canvas.Version++
	canvas.UpdatedAt = time.Now()
	return nil
}

// ConflictResolver handles conflicts between concurrent operations
type ConflictResolver struct {
	strategy string // "last_writer_wins", "operational_transform"
}

// NewConflictResolver creates a new conflict resolver
func NewConflictResolver(strategy string) *ConflictResolver {
	return &ConflictResolver{strategy: strategy}
}

// ResolveConflict resolves conflicts between two operations
func (cr *ConflictResolver) ResolveConflict(op1, op2 *CanvasOperation) (*CanvasOperation, error) {
	switch cr.strategy {
	case "last_writer_wins":
		return cr.lastWriterWins(op1, op2), nil
	case "operational_transform":
		return cr.operationalTransform(op1, op2)
	default:
		return cr.lastWriterWins(op1, op2), nil
	}
}

func (cr *ConflictResolver) lastWriterWins(op1, op2 *CanvasOperation) *CanvasOperation {
	if op2.Timestamp.After(op1.Timestamp) {
		return op2
	}
	return op1
}

func (cr *ConflictResolver) operationalTransform(op1, op2 *CanvasOperation) (*CanvasOperation, error) {
	// Simple operational transform implementation
	// For move operations, we can merge the positions
	if op1.Type == OperationTypeMove && op2.Type == OperationTypeMove && op1.Target == op2.Target {
		// Average the positions for concurrent moves
		pos1, ok1 := op1.Data["position"].(Position)
		pos2, ok2 := op2.Data["position"].(Position)

		if ok1 && ok2 {
			mergedPos := Position{
				X: (pos1.X + pos2.X) / 2,
				Y: (pos1.Y + pos2.Y) / 2,
			}

			// Create a new operation with merged position
			merged := *op2 // Use the later operation as base
			merged.Data = map[string]interface{}{
				"position": mergedPos,
			}
			merged.Metadata = map[string]interface{}{
				"conflict_resolved": true,
				"resolution_method": "operational_transform",
				"merged_operations": []string{op1.ID, op2.ID},
			}

			return &merged, nil
		}
	}

	// For other conflicts, fall back to last writer wins
	return cr.lastWriterWins(op1, op2), nil
}

// Utility functions

func generateOperationID() string {
	bytes := make([]byte, 8)
	rand.Read(bytes)
	return hex.EncodeToString(bytes)
}

// ValidateOperation validates an operation before applying it
func ValidateOperation(canvas *CanvasState, operation *CanvasOperation) error {
	switch operation.Type {
	case OperationTypeCreate:
		return validateCreateOperation(canvas, operation)
	case OperationTypeUpdate:
		return validateUpdateOperation(canvas, operation)
	case OperationTypeDelete:
		return validateDeleteOperation(canvas, operation)
	case OperationTypeMove:
		return validateMoveOperation(canvas, operation)
	case OperationTypeResize:
		return validateResizeOperation(canvas, operation)
	case OperationTypeConnect:
		return validateConnectOperation(canvas, operation)
	case OperationTypeDisconnect:
		return validateDisconnectOperation(canvas, operation)
	case OperationTypeLock:
		return validateLockOperation(canvas, operation)
	case OperationTypeUnlock:
		return validateUnlockOperation(canvas, operation)
	default:
		return fmt.Errorf("unknown operation type: %s", operation.Type)
	}
}

func validateCreateOperation(canvas *CanvasState, operation *CanvasOperation) error {
	if operation.Target == "" {
		return fmt.Errorf("create operation requires target element ID")
	}

	if canvas.GetElement(operation.Target) != nil {
		return fmt.Errorf("element already exists: %s", operation.Target)
	}

	if _, ok := operation.Data["element_type"]; !ok {
		return fmt.Errorf("create operation requires element_type")
	}

	return nil
}

func validateUpdateOperation(canvas *CanvasState, operation *CanvasOperation) error {
	if operation.Target == "" {
		return fmt.Errorf("update operation requires target element ID")
	}

	if canvas.GetElement(operation.Target) == nil {
		return fmt.Errorf("element not found: %s", operation.Target)
	}

	return nil
}

func validateDeleteOperation(canvas *CanvasState, operation *CanvasOperation) error {
	if operation.Target == "" {
		return fmt.Errorf("delete operation requires target element ID")
	}

	return nil
}

func validateMoveOperation(canvas *CanvasState, operation *CanvasOperation) error {
	if operation.Target == "" {
		return fmt.Errorf("move operation requires target element ID")
	}

	if canvas.GetElement(operation.Target) == nil {
		return fmt.Errorf("element not found: %s", operation.Target)
	}

	if _, ok := operation.Data["position"]; !ok {
		return fmt.Errorf("move operation requires position")
	}

	return nil
}

func validateResizeOperation(canvas *CanvasState, operation *CanvasOperation) error {
	if operation.Target == "" {
		return fmt.Errorf("resize operation requires target element ID")
	}

	if canvas.GetElement(operation.Target) == nil {
		return fmt.Errorf("element not found: %s", operation.Target)
	}

	if _, ok := operation.Data["size"]; !ok {
		return fmt.Errorf("resize operation requires size")
	}

	return nil
}

func validateConnectOperation(canvas *CanvasState, operation *CanvasOperation) error {
	if operation.Target == "" {
		return fmt.Errorf("connect operation requires target connection ID")
	}

	sourceID, ok := operation.Data["source_id"].(string)
	if !ok || sourceID == "" {
		return fmt.Errorf("connect operation requires source_id")
	}

	targetID, ok := operation.Data["target_id"].(string)
	if !ok || targetID == "" {
		return fmt.Errorf("connect operation requires target_id")
	}

	if canvas.GetElement(sourceID) == nil {
		return fmt.Errorf("source element not found: %s", sourceID)
	}

	if canvas.GetElement(targetID) == nil {
		return fmt.Errorf("target element not found: %s", targetID)
	}

	return nil
}

func validateDisconnectOperation(canvas *CanvasState, operation *CanvasOperation) error {
	if operation.Target == "" {
		return fmt.Errorf("disconnect operation requires target connection ID")
	}

	return nil
}

func validateLockOperation(canvas *CanvasState, operation *CanvasOperation) error {
	if operation.Target == "" {
		return fmt.Errorf("lock operation requires target element ID")
	}

	if canvas.GetElement(operation.Target) == nil {
		return fmt.Errorf("element not found: %s", operation.Target)
	}

	return nil
}

func validateUnlockOperation(canvas *CanvasState, operation *CanvasOperation) error {
	if operation.Target == "" {
		return fmt.Errorf("unlock operation requires target element ID")
	}

	if canvas.GetElement(operation.Target) == nil {
		return fmt.Errorf("element not found: %s", operation.Target)
	}

	return nil
}
