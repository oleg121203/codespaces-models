package canvas

import (
	"fmt"
	"sort"
	"time"
)

// HistoryManager manages the operation history for a canvas
type HistoryManager struct {
	canvasID   string
	operations []CanvasOperation
	maxHistory int // Maximum number of operations to keep in memory
}

// NewHistoryManager creates a new history manager
func NewHistoryManager(canvasID string, maxHistory int) *HistoryManager {
	if maxHistory <= 0 {
		maxHistory = 1000 // Default to 1000 operations
	}

	return &HistoryManager{
		canvasID:   canvasID,
		operations: make([]CanvasOperation, 0),
		maxHistory: maxHistory,
	}
}

// AddOperation adds a new operation to the history
func (hm *HistoryManager) AddOperation(operation CanvasOperation) {
	// Ensure the operation has the correct canvas ID
	operation.Metadata = map[string]interface{}{
		"canvas_id": hm.canvasID,
	}

	hm.operations = append(hm.operations, operation)

	// Sort operations by timestamp to maintain chronological order
	sort.Slice(hm.operations, func(i, j int) bool {
		return hm.operations[i].Timestamp.Before(hm.operations[j].Timestamp)
	})

	// Trim history if it exceeds maximum size
	if len(hm.operations) > hm.maxHistory {
		// Keep only the most recent operations
		hm.operations = hm.operations[len(hm.operations)-hm.maxHistory:]
	}
}

// GetOperations returns all operations in chronological order
func (hm *HistoryManager) GetOperations() []CanvasOperation {
	return hm.operations
}

// GetOperationsSince returns operations since a specific timestamp
func (hm *HistoryManager) GetOperationsSince(since time.Time) []CanvasOperation {
	var result []CanvasOperation
	for _, op := range hm.operations {
		if op.Timestamp.After(since) {
			result = append(result, op)
		}
	}
	return result
}

// GetOperationsByUser returns operations performed by a specific user
func (hm *HistoryManager) GetOperationsByUser(userID string) []CanvasOperation {
	var result []CanvasOperation
	for _, op := range hm.operations {
		if op.UserID == userID {
			result = append(result, op)
		}
	}
	return result
}

// GetOperationsByElement returns operations that affected a specific element
func (hm *HistoryManager) GetOperationsByElement(elementID string) []CanvasOperation {
	var result []CanvasOperation
	for _, op := range hm.operations {
		if op.Target == elementID {
			result = append(result, op)
		}

		// Also check for operations that might affect this element indirectly
		// (e.g., connection operations where this element is source or target)
		if op.Type == OperationTypeConnect || op.Type == OperationTypeDisconnect {
			if sourceID, ok := op.Data["source_id"].(string); ok && sourceID == elementID {
				result = append(result, op)
			}
			if targetID, ok := op.Data["target_id"].(string); ok && targetID == elementID {
				result = append(result, op)
			}
		}
	}
	return result
}

// GetOperationsByType returns operations of a specific type
func (hm *HistoryManager) GetOperationsByType(opType OperationType) []CanvasOperation {
	var result []CanvasOperation
	for _, op := range hm.operations {
		if op.Type == opType {
			result = append(result, op)
		}
	}
	return result
}

// GetOperationsByDateRange returns operations within a date range
func (hm *HistoryManager) GetOperationsByDateRange(start, end time.Time) []CanvasOperation {
	var result []CanvasOperation
	for _, op := range hm.operations {
		if (op.Timestamp.After(start) || op.Timestamp.Equal(start)) &&
			(op.Timestamp.Before(end) || op.Timestamp.Equal(end)) {
			result = append(result, op)
		}
	}
	return result
}

// GetOperation returns a specific operation by ID
func (hm *HistoryManager) GetOperation(operationID string) (*CanvasOperation, error) {
	for _, op := range hm.operations {
		if op.ID == operationID {
			return &op, nil
		}
	}
	return nil, fmt.Errorf("operation not found: %s", operationID)
}

// GetLastOperation returns the most recent operation
func (hm *HistoryManager) GetLastOperation() (*CanvasOperation, error) {
	if len(hm.operations) == 0 {
		return nil, fmt.Errorf("no operations in history")
	}
	return &hm.operations[len(hm.operations)-1], nil
}

// ReplayOperations replays operations from a specific point to rebuild canvas state
func (hm *HistoryManager) ReplayOperations(canvas *CanvasState, fromTimestamp time.Time, userID string) error {
	processor := NewOperationProcessor(hm.canvasID, userID)

	operations := hm.GetOperationsSince(fromTimestamp)
	for _, operation := range operations {
		if err := processor.ApplyOperation(canvas, &operation); err != nil {
			return fmt.Errorf("failed to replay operation %s: %w", operation.ID, err)
		}
	}

	return nil
}

// CreateSnapshot creates a snapshot of the current canvas state with operation history
type Snapshot struct {
	ID         string                 `json:"id"`
	CanvasID   string                 `json:"canvas_id"`
	State      CanvasState            `json:"state"`
	Timestamp  time.Time              `json:"timestamp"`
	Operations []CanvasOperation      `json:"operations_since_last_snapshot"`
	Metadata   map[string]interface{} `json:"metadata"`
}

// SnapshotManager manages snapshots of canvas state
type SnapshotManager struct {
	canvasID     string
	snapshots    []Snapshot
	maxSnapshots int
}

// NewSnapshotManager creates a new snapshot manager
func NewSnapshotManager(canvasID string, maxSnapshots int) *SnapshotManager {
	if maxSnapshots <= 0 {
		maxSnapshots = 100 // Default to 100 snapshots
	}

	return &SnapshotManager{
		canvasID:     canvasID,
		snapshots:    make([]Snapshot, 0),
		maxSnapshots: maxSnapshots,
	}
}

// CreateSnapshot creates a new snapshot of the canvas state
func (sm *SnapshotManager) CreateSnapshot(canvas *CanvasState, operationsSinceLastSnapshot []CanvasOperation) Snapshot {
	snapshot := Snapshot{
		ID:         generateOperationID(), // Reuse the operation ID generator
		CanvasID:   sm.canvasID,
		State:      *canvas.Clone(),
		Timestamp:  time.Now(),
		Operations: operationsSinceLastSnapshot,
		Metadata: map[string]interface{}{
			"version":          canvas.Version,
			"element_count":    len(canvas.Elements),
			"connection_count": len(canvas.Connections),
		},
	}

	sm.snapshots = append(sm.snapshots, snapshot)

	// Sort snapshots by timestamp
	sort.Slice(sm.snapshots, func(i, j int) bool {
		return sm.snapshots[i].Timestamp.Before(sm.snapshots[j].Timestamp)
	})

	// Trim snapshots if exceeding maximum
	if len(sm.snapshots) > sm.maxSnapshots {
		sm.snapshots = sm.snapshots[len(sm.snapshots)-sm.maxSnapshots:]
	}

	return snapshot
}

// GetSnapshot returns a specific snapshot by ID
func (sm *SnapshotManager) GetSnapshot(snapshotID string) (*Snapshot, error) {
	for _, snapshot := range sm.snapshots {
		if snapshot.ID == snapshotID {
			return &snapshot, nil
		}
	}
	return nil, fmt.Errorf("snapshot not found: %s", snapshotID)
}

// GetLatestSnapshot returns the most recent snapshot
func (sm *SnapshotManager) GetLatestSnapshot() (*Snapshot, error) {
	if len(sm.snapshots) == 0 {
		return nil, fmt.Errorf("no snapshots available")
	}
	return &sm.snapshots[len(sm.snapshots)-1], nil
}

// GetSnapshotsBefore returns snapshots created before a specific timestamp
func (sm *SnapshotManager) GetSnapshotsBefore(timestamp time.Time) []Snapshot {
	var result []Snapshot
	for _, snapshot := range sm.snapshots {
		if snapshot.Timestamp.Before(timestamp) {
			result = append(result, snapshot)
		}
	}
	return result
}

// RestoreFromSnapshot restores canvas state from a snapshot
func (sm *SnapshotManager) RestoreFromSnapshot(snapshotID string) (*CanvasState, error) {
	snapshot, err := sm.GetSnapshot(snapshotID)
	if err != nil {
		return nil, err
	}

	return snapshot.State.Clone(), nil
}

// HistoryStatistics provides statistics about operation history
type HistoryStatistics struct {
	TotalOperations     int                   `json:"total_operations"`
	OperationsByType    map[OperationType]int `json:"operations_by_type"`
	OperationsByUser    map[string]int        `json:"operations_by_user"`
	MostActiveUser      string                `json:"most_active_user"`
	FirstOperation      *time.Time            `json:"first_operation"`
	LastOperation       *time.Time            `json:"last_operation"`
	AverageOpsPerDay    float64               `json:"average_ops_per_day"`
	MostCommonOperation OperationType         `json:"most_common_operation"`
}

// GetStatistics returns statistics about the operation history
func (hm *HistoryManager) GetStatistics() HistoryStatistics {
	stats := HistoryStatistics{
		TotalOperations:  len(hm.operations),
		OperationsByType: make(map[OperationType]int),
		OperationsByUser: make(map[string]int),
	}

	if len(hm.operations) == 0 {
		return stats
	}

	// Set first and last operation times
	stats.FirstOperation = &hm.operations[0].Timestamp
	stats.LastOperation = &hm.operations[len(hm.operations)-1].Timestamp

	// Count operations by type and user
	var maxOpsForUser int
	var maxOpsForType int
	for _, op := range hm.operations {
		// Count by type
		stats.OperationsByType[op.Type]++
		if stats.OperationsByType[op.Type] > maxOpsForType {
			maxOpsForType = stats.OperationsByType[op.Type]
			stats.MostCommonOperation = op.Type
		}

		// Count by user
		stats.OperationsByUser[op.UserID]++
		if stats.OperationsByUser[op.UserID] > maxOpsForUser {
			maxOpsForUser = stats.OperationsByUser[op.UserID]
			stats.MostActiveUser = op.UserID
		}
	}

	// Calculate average operations per day
	if stats.FirstOperation != nil && stats.LastOperation != nil {
		duration := stats.LastOperation.Sub(*stats.FirstOperation)
		days := duration.Hours() / 24
		if days > 0 {
			stats.AverageOpsPerDay = float64(stats.TotalOperations) / days
		}
	}

	return stats
}

// CompactHistory removes redundant operations to reduce storage size
func (hm *HistoryManager) CompactHistory() {
	// Simple compaction: remove duplicate operations on the same element
	// that would result in the same final state

	compactedOps := make([]CanvasOperation, 0)
	elementLastOp := make(map[string]int) // element ID -> index of last operation

	for i, op := range hm.operations {
		switch op.Type {
		case OperationTypeMove, OperationTypeResize, OperationTypeUpdate:
			// For these operations, we only need the last one per element
			if lastIdx, exists := elementLastOp[op.Target]; exists {
				// Replace the previous operation
				compactedOps[lastIdx] = op
			} else {
				// First operation for this element
				elementLastOp[op.Target] = len(compactedOps)
				compactedOps = append(compactedOps, op)
			}
		default:
			// For create, delete, connect, disconnect operations, keep all
			compactedOps = append(compactedOps, op)
			elementLastOp[op.Target] = i
		}
	}

	hm.operations = compactedOps
}

// ExportHistory exports the complete history in a portable format
func (hm *HistoryManager) ExportHistory() HistoryExport {
	return HistoryExport{
		CanvasID:   hm.canvasID,
		ExportedAt: time.Now(),
		Operations: hm.operations,
		Statistics: hm.GetStatistics(),
	}
}

// HistoryExport represents an exported history
type HistoryExport struct {
	CanvasID   string            `json:"canvas_id"`
	ExportedAt time.Time         `json:"exported_at"`
	Operations []CanvasOperation `json:"operations"`
	Statistics HistoryStatistics `json:"statistics"`
}

// ImportHistory imports operations from an exported history
func (hm *HistoryManager) ImportHistory(export HistoryExport) error {
	if export.CanvasID != hm.canvasID {
		return fmt.Errorf("canvas ID mismatch: expected %s, got %s", hm.canvasID, export.CanvasID)
	}

	// Add all operations from the export
	for _, op := range export.Operations {
		hm.AddOperation(op)
	}

	return nil
}

// HistoryFilter represents filters for querying history
type HistoryFilter struct {
	UserIDs    []string        `json:"user_ids,omitempty"`
	ElementIDs []string        `json:"element_ids,omitempty"`
	Types      []OperationType `json:"types,omitempty"`
	StartTime  *time.Time      `json:"start_time,omitempty"`
	EndTime    *time.Time      `json:"end_time,omitempty"`
	Limit      int             `json:"limit,omitempty"`
	Offset     int             `json:"offset,omitempty"`
}

// GetFilteredOperations returns operations matching the given filter
func (hm *HistoryManager) GetFilteredOperations(filter HistoryFilter) []CanvasOperation {
	var result []CanvasOperation

	for _, op := range hm.operations {
		// Check user filter
		if len(filter.UserIDs) > 0 {
			found := false
			for _, userID := range filter.UserIDs {
				if op.UserID == userID {
					found = true
					break
				}
			}
			if !found {
				continue
			}
		}

		// Check element filter
		if len(filter.ElementIDs) > 0 {
			found := false
			for _, elementID := range filter.ElementIDs {
				if op.Target == elementID {
					found = true
					break
				}
			}
			if !found {
				continue
			}
		}

		// Check type filter
		if len(filter.Types) > 0 {
			found := false
			for _, opType := range filter.Types {
				if op.Type == opType {
					found = true
					break
				}
			}
			if !found {
				continue
			}
		}

		// Check time range filter
		if filter.StartTime != nil && op.Timestamp.Before(*filter.StartTime) {
			continue
		}
		if filter.EndTime != nil && op.Timestamp.After(*filter.EndTime) {
			continue
		}

		result = append(result, op)
	}

	// Apply pagination
	if filter.Offset > 0 && filter.Offset < len(result) {
		result = result[filter.Offset:]
	}
	if filter.Limit > 0 && filter.Limit < len(result) {
		result = result[:filter.Limit]
	}

	return result
}
