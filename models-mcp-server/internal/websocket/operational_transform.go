package websocket

import (
	"fmt"
	"sync"
	"time"
)

// OperationalTransform implements operational transformation for collaborative editing
type OperationalTransform struct {
	transformMatrix map[string]map[string]TransformFunction
	mutex           sync.RWMutex
}

// TransformFunction defines how to transform operations
type TransformFunction func(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error)

// OperationTransformResult represents the result of operation transformation
type OperationTransformResult struct {
	TransformedOperation *CollaborativeOperation `json:"transformed_operation"`
	Conflicts            []*TransformConflict    `json:"conflicts,omitempty"`
	Applied              bool                    `json:"applied"`
	Reason               string                  `json:"reason,omitempty"`
}

// TransformConflict represents a conflict during transformation
type TransformConflict struct {
	Type       ConflictType            `json:"type"`
	Operation1 *CollaborativeOperation `json:"operation1"`
	Operation2 *CollaborativeOperation `json:"operation2"`
	Resolution string                  `json:"resolution"`
	Data       map[string]interface{}  `json:"data,omitempty"`
}

// NewOperationalTransform creates a new operational transform engine
func NewOperationalTransform() *OperationalTransform {
	ot := &OperationalTransform{
		transformMatrix: make(map[string]map[string]TransformFunction),
	}

	// Initialize transformation matrix
	ot.initializeTransformMatrix()

	return ot
}

// Transform applies operational transformation to an operation
func (ot *OperationalTransform) Transform(session *CollaborationSession, operation *CollaborativeOperation) (*CollaborativeOperation, error) {
	ot.mutex.RLock()
	defer ot.mutex.RUnlock()

	// Get concurrent operations that need to be transformed against
	concurrentOps := ot.getConcurrentOperations(session, operation)

	transformedOp := operation
	var err error

	// Transform against each concurrent operation
	for _, concurrentOp := range concurrentOps {
		transformedOp, err = ot.transformPair(transformedOp, concurrentOp)
		if err != nil {
			return nil, fmt.Errorf("failed to transform operation: %w", err)
		}
	}

	return transformedOp, nil
}

// TransformPair transforms one operation against another
func (ot *OperationalTransform) transformPair(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	op1Type := string(op1.Operation.Type)
	op2Type := string(op2.Operation.Type)

	// Get transform function
	transformFunc := ot.getTransformFunction(op1Type, op2Type)
	if transformFunc == nil {
		// No specific transform function, use default
		return ot.defaultTransform(op1, op2)
	}

	return transformFunc(op1, op2)
}

// GetConcurrentOperations returns operations that are concurrent with the given operation
func (ot *OperationalTransform) getConcurrentOperations(session *CollaborationSession, operation *CollaborativeOperation) []*CollaborativeOperation {
	var concurrent []*CollaborativeOperation

	// Find operations that happened after the operation's version
	for _, op := range session.OperationQueue {
		if op.Version >= operation.Version && op.ID != operation.ID {
			concurrent = append(concurrent, op)
		}
	}

	return concurrent
}

// Private methods

func (ot *OperationalTransform) initializeTransformMatrix() {
	// Initialize the transformation matrix with specific transformation functions

	// Create operation transformations
	ot.setTransformFunction(string(OpTypeCreate), string(OpTypeCreate), ot.transformCreateCreate)
	ot.setTransformFunction(string(OpTypeCreate), string(OpTypeUpdate), ot.transformCreateUpdate)
	ot.setTransformFunction(string(OpTypeCreate), string(OpTypeDelete), ot.transformCreateDelete)

	// Update operation transformations
	ot.setTransformFunction(string(OpTypeUpdate), string(OpTypeCreate), ot.transformUpdateCreate)
	ot.setTransformFunction(string(OpTypeUpdate), string(OpTypeUpdate), ot.transformUpdateUpdate)
	ot.setTransformFunction(string(OpTypeUpdate), string(OpTypeDelete), ot.transformUpdateDelete)

	// Delete operation transformations
	ot.setTransformFunction(string(OpTypeDelete), string(OpTypeCreate), ot.transformDeleteCreate)
	ot.setTransformFunction(string(OpTypeDelete), string(OpTypeUpdate), ot.transformDeleteUpdate)
	ot.setTransformFunction(string(OpTypeDelete), string(OpTypeDelete), ot.transformDeleteDelete)

	// Move operation transformations
	ot.setTransformFunction(string(OpTypeMove), string(OpTypeMove), ot.transformMoveMove)
	ot.setTransformFunction(string(OpTypeMove), string(OpTypeUpdate), ot.transformMoveUpdate)
	ot.setTransformFunction(string(OpTypeMove), string(OpTypeDelete), ot.transformMoveDelete)

	// Style operation transformations
	ot.setTransformFunction(string(OpTypeStyle), string(OpTypeStyle), ot.transformStyleStyle)
	ot.setTransformFunction(string(OpTypeStyle), string(OpTypeDelete), ot.transformStyleDelete)
}

func (ot *OperationalTransform) setTransformFunction(op1Type, op2Type string, fn TransformFunction) {
	if ot.transformMatrix[op1Type] == nil {
		ot.transformMatrix[op1Type] = make(map[string]TransformFunction)
	}
	ot.transformMatrix[op1Type][op2Type] = fn
}

func (ot *OperationalTransform) getTransformFunction(op1Type, op2Type string) TransformFunction {
	if matrix := ot.transformMatrix[op1Type]; matrix != nil {
		return matrix[op2Type]
	}
	return nil
}

func (ot *OperationalTransform) defaultTransform(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Default transformation: preserve op1 as-is
	transformed := *op1
	transformed.Version = op2.Version + 1
	transformed.Dependencies = append(transformed.Dependencies, op2.ID)
	return &transformed, nil
}

// Specific transformation functions

func (ot *OperationalTransform) transformCreateCreate(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Two create operations
	if op1.Operation.ElementID == op2.Operation.ElementID {
		// Creating the same element - conflict
		// Resolve by giving priority to the first operation (by timestamp)
		if op1.Timestamp.Before(op2.Timestamp) {
			return op1, nil
		} else {
			// Generate new ID for op1
			transformed := *op1
			transformed.Operation.ElementID = fmt.Sprintf("%s-dup-%d", op1.Operation.ElementID, time.Now().UnixNano())
			return &transformed, nil
		}
	}

	// Different elements, no transformation needed
	return op1, nil
}

func (ot *OperationalTransform) transformCreateUpdate(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Create vs Update
	if op1.Operation.ElementID == op2.Operation.ElementID {
		// Updating an element that's being created
		// The create operation takes precedence
		return op1, nil
	}

	return op1, nil
}

func (ot *OperationalTransform) transformCreateDelete(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Create vs Delete
	if op1.Operation.ElementID == op2.Operation.ElementID {
		// Deleting an element that's being created
		// The create operation wins (element will be created)
		return op1, nil
	}

	return op1, nil
}

func (ot *OperationalTransform) transformUpdateCreate(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Update vs Create
	if op1.Operation.ElementID == op2.Operation.ElementID {
		// Updating an element that's being created
		// Transform the update to apply to the newly created element
		return op1, nil
	}

	return op1, nil
}

func (ot *OperationalTransform) transformUpdateUpdate(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Two update operations on the same element
	if op1.Operation.ElementID == op2.Operation.ElementID {
		// Merge the updates
		transformed := *op1

		// Merge properties
		if op1.Operation.Properties == nil {
			transformed.Operation.Properties = make(map[string]interface{})
		}

		for key, value := range op1.Operation.Properties {
			transformed.Operation.Properties[key] = value
		}

		// Add dependency
		transformed.Dependencies = append(transformed.Dependencies, op2.ID)

		return &transformed, nil
	}

	return op1, nil
}

func (ot *OperationalTransform) transformUpdateDelete(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Update vs Delete
	if op1.Operation.ElementID == op2.Operation.ElementID {
		// Updating a deleted element - operation should be dropped
		return nil, fmt.Errorf("cannot update deleted element")
	}

	return op1, nil
}

func (ot *OperationalTransform) transformDeleteCreate(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Delete vs Create
	if op1.Operation.ElementID == op2.Operation.ElementID {
		// Deleting an element that's being created
		// The delete operation wins
		return op1, nil
	}

	return op1, nil
}

func (ot *OperationalTransform) transformDeleteUpdate(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Delete vs Update
	if op1.Operation.ElementID == op2.Operation.ElementID {
		// Deleting an element that's being updated
		// The delete operation wins
		return op1, nil
	}

	return op1, nil
}

func (ot *OperationalTransform) transformDeleteDelete(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Two delete operations
	if op1.Operation.ElementID == op2.Operation.ElementID {
		// Deleting the same element - first one wins
		if op1.Timestamp.Before(op2.Timestamp) {
			return op1, nil
		} else {
			// Second operation is redundant
			return nil, fmt.Errorf("element already deleted")
		}
	}

	return op1, nil
}

func (ot *OperationalTransform) transformMoveMove(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Two move operations
	if op1.Operation.ElementID == op2.Operation.ElementID {
		// Moving the same element - use the latest position
		transformed := *op1
		transformed.Dependencies = append(transformed.Dependencies, op2.ID)
		return &transformed, nil
	}

	return op1, nil
}

func (ot *OperationalTransform) transformMoveUpdate(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Move vs Update - both can be applied
	if op1.Operation.ElementID == op2.Operation.ElementID {
		transformed := *op1
		transformed.Dependencies = append(transformed.Dependencies, op2.ID)
		return &transformed, nil
	}

	return op1, nil
}

func (ot *OperationalTransform) transformMoveDelete(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Move vs Delete
	if op1.Operation.ElementID == op2.Operation.ElementID {
		// Moving a deleted element - operation should be dropped
		return nil, fmt.Errorf("cannot move deleted element")
	}

	return op1, nil
}

func (ot *OperationalTransform) transformStyleStyle(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Two style operations
	if op1.Operation.ElementID == op2.Operation.ElementID {
		// Styling the same element - merge styles
		transformed := *op1

		// Merge style properties
		if transformed.Operation.Properties == nil {
			transformed.Operation.Properties = make(map[string]interface{})
		}

		for key, value := range op1.Operation.Properties {
			transformed.Operation.Properties[key] = value
		}

		transformed.Dependencies = append(transformed.Dependencies, op2.ID)
		return &transformed, nil
	}

	return op1, nil
}

func (ot *OperationalTransform) transformStyleDelete(op1, op2 *CollaborativeOperation) (*CollaborativeOperation, error) {
	// Style vs Delete
	if op1.Operation.ElementID == op2.Operation.ElementID {
		// Styling a deleted element - operation should be dropped
		return nil, fmt.Errorf("cannot style deleted element")
	}

	return op1, nil
}

// Utility functions for operational transformation

// ComputeOperationPriority determines the priority of operations for conflict resolution
func (ot *OperationalTransform) ComputeOperationPriority(op *CollaborativeOperation) int {
	switch op.Operation.Type {
	case OpTypeDelete:
		return 100 // Highest priority
	case OpTypeCreate:
		return 90
	case OpTypeMove:
		return 80
	case OpTypeStyle:
		return 70
	case OpTypeUpdate:
		return 60
	default:
		return 50
	}
}

// ValidateTransformation validates that a transformation is valid
func (ot *OperationalTransform) ValidateTransformation(original, transformed *CollaborativeOperation) error {
	// Basic validation
	if transformed == nil {
		return fmt.Errorf("transformed operation is nil")
	}

	if transformed.SessionID != original.SessionID {
		return fmt.Errorf("session ID mismatch")
	}

	if transformed.UserID != original.UserID {
		return fmt.Errorf("user ID mismatch")
	}

	return nil
}

// ApplyTransformation applies a transformation to a canvas state
func (ot *OperationalTransform) ApplyTransformation(state map[string]interface{}, operation *CollaborativeOperation) (map[string]interface{}, error) {
	// This would integrate with the actual canvas state management
	// For now, return the state unchanged
	return state, nil
}

// RevertTransformation reverts a transformation from a canvas state
func (ot *OperationalTransform) RevertTransformation(state map[string]interface{}, operation *CollaborativeOperation) (map[string]interface{}, error) {
	// This would integrate with the actual canvas state management
	// For now, return the state unchanged
	return state, nil
}

// GenerateInverseOperation generates the inverse of an operation for undo functionality
func (ot *OperationalTransform) GenerateInverseOperation(operation *CollaborativeOperation) (*CollaborativeOperation, error) {
	inverse := &CollaborativeOperation{
		ID:        fmt.Sprintf("inv-%s", operation.ID),
		SessionID: operation.SessionID,
		UserID:    operation.UserID,
		Version:   operation.Version,
		Timestamp: time.Now(),
		Applied:   false,
		Operation: &CanvasOperation{
			ElementID: operation.Operation.ElementID,
			Data:      make(map[string]interface{}),
			Timestamp: time.Now(),
		},
	}

	// Generate inverse based on operation type
	switch operation.Operation.Type {
	case OpTypeCreate:
		inverse.Operation.Type = OpTypeDelete
	case OpTypeDelete:
		inverse.Operation.Type = OpTypeCreate
		// Would need to restore original data
	case OpTypeUpdate:
		inverse.Operation.Type = OpTypeUpdate
		// Would need to restore previous values
	case OpTypeMove:
		inverse.Operation.Type = OpTypeMove
		// Would need to restore previous position
	default:
		return nil, fmt.Errorf("cannot generate inverse for operation type: %s", operation.Operation.Type)
	}

	return inverse, nil
}
