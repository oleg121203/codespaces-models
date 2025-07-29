package pipeline

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"sort"
	"sync"
	"time"
)

// PipelineVersionManager manages pipeline versions and rollbacks
type PipelineVersionManager struct {
	versions       map[string][]*PipelineVersion
	activeVersions map[string]string // pipeline_id -> version_id
	rollbacks      map[string]*RollbackInfo
	storage        VersionStorage
	mutex          sync.RWMutex
}

// PipelineVersion represents a versioned pipeline
type PipelineVersion struct {
	ID              string           `json:"id"`
	PipelineID      string           `json:"pipeline_id"`
	Version         string           `json:"version"`
	SemanticVersion *SemanticVersion `json:"semantic_version"`
	Hash            string           `json:"hash"`
	Pipeline        *Pipeline        `json:"pipeline"`
	Metadata        *VersionMetadata `json:"metadata"`
	Status          string           `json:"status"` // "draft", "active", "deprecated", "archived"
	CreatedAt       time.Time        `json:"created_at"`
	ActivatedAt     *time.Time       `json:"activated_at,omitempty"`
	DeactivatedAt   *time.Time       `json:"deactivated_at,omitempty"`
	Tags            []string         `json:"tags"`
	Changes         []*ChangeRecord  `json:"changes"`
	Parent          string           `json:"parent,omitempty"`
	Children        []string         `json:"children"`
}

// SemanticVersion represents semantic versioning
type SemanticVersion struct {
	Major int    `json:"major"`
	Minor int    `json:"minor"`
	Patch int    `json:"patch"`
	Pre   string `json:"pre,omitempty"`   // pre-release identifier
	Build string `json:"build,omitempty"` // build metadata
}

// VersionMetadata contains metadata about a pipeline version
type VersionMetadata struct {
	Author      string                 `json:"author"`
	Message     string                 `json:"message"`
	Description string                 `json:"description"`
	ChangeType  string                 `json:"change_type"` // "major", "minor", "patch", "hotfix"
	Environment string                 `json:"environment"` // "dev", "staging", "prod"
	Labels      map[string]string      `json:"labels"`
	Annotations map[string]interface{} `json:"annotations"`
	Reviewers   []string               `json:"reviewers,omitempty"`
	ApprovedBy  []string               `json:"approved_by,omitempty"`
	TestResults *TestResults           `json:"test_results,omitempty"`
}

// TestResults contains test results for a pipeline version
type TestResults struct {
	UnitTests        *TestSuite `json:"unit_tests,omitempty"`
	IntegrationTests *TestSuite `json:"integration_tests,omitempty"`
	PerformanceTests *TestSuite `json:"performance_tests,omitempty"`
	SecurityTests    *TestSuite `json:"security_tests,omitempty"`
	OverallStatus    string     `json:"overall_status"` // "passed", "failed", "pending"
}

// TestSuite represents a test suite result
type TestSuite struct {
	Name      string        `json:"name"`
	Status    string        `json:"status"`
	TestCount int           `json:"test_count"`
	Passed    int           `json:"passed"`
	Failed    int           `json:"failed"`
	Skipped   int           `json:"skipped"`
	Duration  time.Duration `json:"duration"`
	Coverage  float64       `json:"coverage,omitempty"`
	Details   []TestCase    `json:"details,omitempty"`
}

// TestCase represents an individual test case
type TestCase struct {
	Name     string        `json:"name"`
	Status   string        `json:"status"`
	Duration time.Duration `json:"duration"`
	Error    string        `json:"error,omitempty"`
	Message  string        `json:"message,omitempty"`
}

// ChangeRecord represents a change in a pipeline version
type ChangeRecord struct {
	Type        string      `json:"type"`      // "add", "remove", "modify"
	Component   string      `json:"component"` // "step", "configuration", "metadata"
	Path        string      `json:"path"`      // JSON path to the changed element
	OldValue    interface{} `json:"old_value,omitempty"`
	NewValue    interface{} `json:"new_value,omitempty"`
	Description string      `json:"description"`
}

// RollbackInfo tracks rollback operations
type RollbackInfo struct {
	ID              string                 `json:"id"`
	PipelineID      string                 `json:"pipeline_id"`
	FromVersion     string                 `json:"from_version"`
	ToVersion       string                 `json:"to_version"`
	Reason          string                 `json:"reason"`
	InitiatedBy     string                 `json:"initiated_by"`
	InitiatedAt     time.Time              `json:"initiated_at"`
	CompletedAt     *time.Time             `json:"completed_at,omitempty"`
	Status          string                 `json:"status"` // "pending", "in_progress", "completed", "failed"
	ValidationTests []string               `json:"validation_tests"`
	BackupData      map[string]interface{} `json:"backup_data,omitempty"`
	Error           string                 `json:"error,omitempty"`
}

// VersionStorage interface for storing pipeline versions
type VersionStorage interface {
	SaveVersion(version *PipelineVersion) error
	LoadVersion(versionID string) (*PipelineVersion, error)
	LoadVersionsByPipeline(pipelineID string) ([]*PipelineVersion, error)
	DeleteVersion(versionID string) error
	ListVersions(filters map[string]interface{}) ([]*PipelineVersion, error)
}

// VersioningOptions contains options for version creation
type VersioningOptions struct {
	Message       string            `json:"message"`
	Description   string            `json:"description"`
	Author        string            `json:"author"`
	ChangeType    string            `json:"change_type"`
	Tags          []string          `json:"tags"`
	Labels        map[string]string `json:"labels"`
	AutoIncrement bool              `json:"auto_increment"`
	ForceVersion  string            `json:"force_version,omitempty"`
}

// RollbackOptions contains options for rollback operations
type RollbackOptions struct {
	Reason          string   `json:"reason"`
	ValidateAfter   bool     `json:"validate_after"`
	ValidationTests []string `json:"validation_tests"`
	BackupCurrent   bool     `json:"backup_current"`
	DryRun          bool     `json:"dry_run"`
	Force           bool     `json:"force"`
}

// NewPipelineVersionManager creates a new version manager
func NewPipelineVersionManager(storage VersionStorage) *PipelineVersionManager {
	return &PipelineVersionManager{
		versions:       make(map[string][]*PipelineVersion),
		activeVersions: make(map[string]string),
		rollbacks:      make(map[string]*RollbackInfo),
		storage:        storage,
	}
}

// CreateVersion creates a new version of a pipeline
func (pvm *PipelineVersionManager) CreateVersion(pipeline *Pipeline, options *VersioningOptions) (*PipelineVersion, error) {
	pvm.mutex.Lock()
	defer pvm.mutex.Unlock()

	// Calculate pipeline hash
	hash, err := pvm.calculatePipelineHash(pipeline)
	if err != nil {
		return nil, fmt.Errorf("failed to calculate pipeline hash: %w", err)
	}

	// Check if this exact version already exists
	existingVersions := pvm.versions[pipeline.ID]
	for _, v := range existingVersions {
		if v.Hash == hash {
			return v, nil // Return existing version if identical
		}
	}

	// Determine version number
	var version string
	var semanticVersion *SemanticVersion

	if options.ForceVersion != "" {
		version = options.ForceVersion
		semanticVersion = parseSemanticVersion(version)
	} else if options.AutoIncrement {
		semanticVersion = pvm.calculateNextVersion(pipeline.ID, options.ChangeType)
		version = semanticVersion.String()
	} else {
		return nil, fmt.Errorf("version must be specified or auto-increment must be enabled")
	}

	// Get parent version
	var parent string
	if len(existingVersions) > 0 {
		// Find current active version as parent
		for _, v := range existingVersions {
			if v.Status == "active" {
				parent = v.ID
				break
			}
		}
		if parent == "" {
			// If no active version, use the latest
			parent = existingVersions[len(existingVersions)-1].ID
		}
	}

	// Calculate changes from parent
	var changes []*ChangeRecord
	if parent != "" {
		parentVersion, err := pvm.storage.LoadVersion(parent)
		if err == nil {
			changes = pvm.calculateChanges(parentVersion.Pipeline, pipeline)
		}
	}

	// Create version
	pipelineVersion := &PipelineVersion{
		ID:              fmt.Sprintf("%s_v_%s_%d", pipeline.ID, version, time.Now().Unix()),
		PipelineID:      pipeline.ID,
		Version:         version,
		SemanticVersion: semanticVersion,
		Hash:            hash,
		Pipeline:        pipeline,
		Metadata: &VersionMetadata{
			Author:      options.Author,
			Message:     options.Message,
			Description: options.Description,
			ChangeType:  options.ChangeType,
			Environment: "dev", // Default environment
			Labels:      options.Labels,
		},
		Status:    "draft",
		CreatedAt: time.Now(),
		Tags:      options.Tags,
		Changes:   changes,
		Parent:    parent,
		Children:  make([]string, 0),
	}

	// Update parent's children
	if parent != "" {
		parentVersion, err := pvm.storage.LoadVersion(parent)
		if err == nil {
			parentVersion.Children = append(parentVersion.Children, pipelineVersion.ID)
			pvm.storage.SaveVersion(parentVersion)
		}
	}

	// Save version
	if err := pvm.storage.SaveVersion(pipelineVersion); err != nil {
		return nil, fmt.Errorf("failed to save version: %w", err)
	}

	// Add to memory
	if pvm.versions[pipeline.ID] == nil {
		pvm.versions[pipeline.ID] = make([]*PipelineVersion, 0)
	}
	pvm.versions[pipeline.ID] = append(pvm.versions[pipeline.ID], pipelineVersion)

	return pipelineVersion, nil
}

// ActivateVersion activates a specific version of a pipeline
func (pvm *PipelineVersionManager) ActivateVersion(versionID string) error {
	pvm.mutex.Lock()
	defer pvm.mutex.Unlock()

	version, err := pvm.storage.LoadVersion(versionID)
	if err != nil {
		return fmt.Errorf("failed to load version: %w", err)
	}

	// Deactivate current active version
	if currentActive, exists := pvm.activeVersions[version.PipelineID]; exists {
		currentVersion, err := pvm.storage.LoadVersion(currentActive)
		if err == nil {
			currentVersion.Status = "deprecated"
			now := time.Now()
			currentVersion.DeactivatedAt = &now
			pvm.storage.SaveVersion(currentVersion)
		}
	}

	// Activate new version
	version.Status = "active"
	now := time.Now()
	version.ActivatedAt = &now

	if err := pvm.storage.SaveVersion(version); err != nil {
		return fmt.Errorf("failed to save activated version: %w", err)
	}

	pvm.activeVersions[version.PipelineID] = versionID

	return nil
}

// RollbackToPreviousVersion rolls back to the previous version
func (pvm *PipelineVersionManager) RollbackToPreviousVersion(pipelineID, reason, initiatedBy string, options *RollbackOptions) (*RollbackInfo, error) {
	pvm.mutex.Lock()
	defer pvm.mutex.Unlock()

	// Get current active version
	currentVersionID, exists := pvm.activeVersions[pipelineID]
	if !exists {
		return nil, fmt.Errorf("no active version found for pipeline: %s", pipelineID)
	}

	currentVersion, err := pvm.storage.LoadVersion(currentVersionID)
	if err != nil {
		return nil, fmt.Errorf("failed to load current version: %w", err)
	}

	// Find parent version to rollback to
	if currentVersion.Parent == "" {
		return nil, fmt.Errorf("no parent version available for rollback")
	}

	return pvm.RollbackToVersion(pipelineID, currentVersion.Parent, reason, initiatedBy, options)
}

// RollbackToVersion rolls back to a specific version
func (pvm *PipelineVersionManager) RollbackToVersion(pipelineID, targetVersionID, reason, initiatedBy string, options *RollbackOptions) (*RollbackInfo, error) {
	pvm.mutex.Lock()
	defer pvm.mutex.Unlock()

	// Validate target version exists
	targetVersion, err := pvm.storage.LoadVersion(targetVersionID)
	if err != nil {
		return nil, fmt.Errorf("failed to load target version: %w", err)
	}

	if targetVersion.PipelineID != pipelineID {
		return nil, fmt.Errorf("target version does not belong to pipeline: %s", pipelineID)
	}

	currentVersionID := pvm.activeVersions[pipelineID]

	// Create rollback info
	rollback := &RollbackInfo{
		ID:              fmt.Sprintf("rollback_%s_%d", pipelineID, time.Now().Unix()),
		PipelineID:      pipelineID,
		FromVersion:     currentVersionID,
		ToVersion:       targetVersionID,
		Reason:          reason,
		InitiatedBy:     initiatedBy,
		InitiatedAt:     time.Now(),
		Status:          "pending",
		ValidationTests: options.ValidationTests,
	}

	if options.DryRun {
		rollback.Status = "dry_run_completed"
		return rollback, nil
	}

	// Backup current version if requested
	if options.BackupCurrent && currentVersionID != "" {
		currentVersion, err := pvm.storage.LoadVersion(currentVersionID)
		if err == nil {
			rollback.BackupData = map[string]interface{}{
				"version":   currentVersion,
				"timestamp": time.Now(),
			}
		}
	}

	// Perform rollback
	rollback.Status = "in_progress"
	pvm.rollbacks[rollback.ID] = rollback

	err = pvm.ActivateVersion(targetVersionID)
	if err != nil {
		rollback.Status = "failed"
		rollback.Error = err.Error()
		return rollback, fmt.Errorf("rollback failed: %w", err)
	}

	// Validate after rollback if requested
	if options.ValidateAfter {
		// Placeholder for validation logic
		// In a real implementation, this would run the specified tests
	}

	rollback.Status = "completed"
	now := time.Now()
	rollback.CompletedAt = &now

	return rollback, nil
}

// GetVersion retrieves a specific version
func (pvm *PipelineVersionManager) GetVersion(versionID string) (*PipelineVersion, error) {
	return pvm.storage.LoadVersion(versionID)
}

// GetActiveVersion returns the currently active version of a pipeline
func (pvm *PipelineVersionManager) GetActiveVersion(pipelineID string) (*PipelineVersion, error) {
	pvm.mutex.RLock()
	defer pvm.mutex.RUnlock()

	activeVersionID, exists := pvm.activeVersions[pipelineID]
	if !exists {
		return nil, fmt.Errorf("no active version for pipeline: %s", pipelineID)
	}

	return pvm.storage.LoadVersion(activeVersionID)
}

// ListVersions lists all versions of a pipeline
func (pvm *PipelineVersionManager) ListVersions(pipelineID string) ([]*PipelineVersion, error) {
	versions, err := pvm.storage.LoadVersionsByPipeline(pipelineID)
	if err != nil {
		return nil, err
	}

	// Sort by creation time (newest first)
	sort.Slice(versions, func(i, j int) bool {
		return versions[i].CreatedAt.After(versions[j].CreatedAt)
	})

	return versions, nil
}

// CompareVersions compares two versions and returns the differences
func (pvm *PipelineVersionManager) CompareVersions(version1ID, version2ID string) ([]*ChangeRecord, error) {
	v1, err := pvm.storage.LoadVersion(version1ID)
	if err != nil {
		return nil, fmt.Errorf("failed to load version 1: %w", err)
	}

	v2, err := pvm.storage.LoadVersion(version2ID)
	if err != nil {
		return nil, fmt.Errorf("failed to load version 2: %w", err)
	}

	return pvm.calculateChanges(v1.Pipeline, v2.Pipeline), nil
}

// GetVersionHistory returns the version history for a pipeline
func (pvm *PipelineVersionManager) GetVersionHistory(pipelineID string) (*VersionHistory, error) {
	versions, err := pvm.ListVersions(pipelineID)
	if err != nil {
		return nil, err
	}

	history := &VersionHistory{
		PipelineID: pipelineID,
		Versions:   versions,
		Timeline:   make([]*VersionEvent, 0),
	}

	// Build timeline
	for _, version := range versions {
		event := &VersionEvent{
			Type:      "version_created",
			VersionID: version.ID,
			Timestamp: version.CreatedAt,
			Author:    version.Metadata.Author,
			Message:   version.Metadata.Message,
		}
		history.Timeline = append(history.Timeline, event)

		if version.ActivatedAt != nil {
			activationEvent := &VersionEvent{
				Type:      "version_activated",
				VersionID: version.ID,
				Timestamp: *version.ActivatedAt,
			}
			history.Timeline = append(history.Timeline, activationEvent)
		}
	}

	// Sort timeline by timestamp
	sort.Slice(history.Timeline, func(i, j int) bool {
		return history.Timeline[i].Timestamp.After(history.Timeline[j].Timestamp)
	})

	return history, nil
}

// VersionHistory represents the version history of a pipeline
type VersionHistory struct {
	PipelineID string             `json:"pipeline_id"`
	Versions   []*PipelineVersion `json:"versions"`
	Timeline   []*VersionEvent    `json:"timeline"`
}

// VersionEvent represents an event in the version timeline
type VersionEvent struct {
	Type      string                 `json:"type"`
	VersionID string                 `json:"version_id"`
	Timestamp time.Time              `json:"timestamp"`
	Author    string                 `json:"author,omitempty"`
	Message   string                 `json:"message,omitempty"`
	Details   map[string]interface{} `json:"details,omitempty"`
}

// Helper methods

func (pvm *PipelineVersionManager) calculatePipelineHash(pipeline *Pipeline) (string, error) {
	// Create a normalized representation for hashing
	normalized := struct {
		Name          string                `json:"name"`
		Description   string                `json:"description"`
		Steps         []PipelineStep        `json:"steps"`
		Configuration PipelineConfiguration `json:"configuration"`
	}{
		Name:          pipeline.Name,
		Description:   pipeline.Description,
		Steps:         pipeline.Steps,
		Configuration: pipeline.Configuration,
	}

	data, err := json.Marshal(normalized)
	if err != nil {
		return "", err
	}

	hash := sha256.Sum256(data)
	return hex.EncodeToString(hash[:]), nil
}

func (pvm *PipelineVersionManager) calculateNextVersion(pipelineID, changeType string) *SemanticVersion {
	versions := pvm.versions[pipelineID]
	if len(versions) == 0 {
		return &SemanticVersion{Major: 1, Minor: 0, Patch: 0}
	}

	// Find latest semantic version
	var latest *SemanticVersion
	for _, v := range versions {
		if v.SemanticVersion != nil {
			if latest == nil || v.SemanticVersion.Compare(latest) > 0 {
				latest = v.SemanticVersion
			}
		}
	}

	if latest == nil {
		return &SemanticVersion{Major: 1, Minor: 0, Patch: 0}
	}

	// Increment based on change type
	next := &SemanticVersion{
		Major: latest.Major,
		Minor: latest.Minor,
		Patch: latest.Patch,
	}

	switch changeType {
	case "major":
		next.Major++
		next.Minor = 0
		next.Patch = 0
	case "minor":
		next.Minor++
		next.Patch = 0
	case "patch", "hotfix":
		next.Patch++
	default:
		next.Patch++
	}

	return next
}

func (pvm *PipelineVersionManager) calculateChanges(oldPipeline, newPipeline *Pipeline) []*ChangeRecord {
	changes := make([]*ChangeRecord, 0)

	// Compare basic properties
	if oldPipeline.Name != newPipeline.Name {
		changes = append(changes, &ChangeRecord{
			Type:        "modify",
			Component:   "metadata",
			Path:        "name",
			OldValue:    oldPipeline.Name,
			NewValue:    newPipeline.Name,
			Description: "Pipeline name changed",
		})
	}

	if oldPipeline.Description != newPipeline.Description {
		changes = append(changes, &ChangeRecord{
			Type:        "modify",
			Component:   "metadata",
			Path:        "description",
			OldValue:    oldPipeline.Description,
			NewValue:    newPipeline.Description,
			Description: "Pipeline description changed",
		})
	}

	// Compare steps (simplified comparison)
	if len(oldPipeline.Steps) != len(newPipeline.Steps) {
		changes = append(changes, &ChangeRecord{
			Type:        "modify",
			Component:   "steps",
			Path:        "steps.length",
			OldValue:    len(oldPipeline.Steps),
			NewValue:    len(newPipeline.Steps),
			Description: "Number of steps changed",
		})
	}

	// Additional detailed comparisons would be implemented here
	// This is a simplified version

	return changes
}

// SemanticVersion methods

func (sv *SemanticVersion) String() string {
	version := fmt.Sprintf("%d.%d.%d", sv.Major, sv.Minor, sv.Patch)
	if sv.Pre != "" {
		version += "-" + sv.Pre
	}
	if sv.Build != "" {
		version += "+" + sv.Build
	}
	return version
}

func (sv *SemanticVersion) Compare(other *SemanticVersion) int {
	if sv.Major != other.Major {
		return sv.Major - other.Major
	}
	if sv.Minor != other.Minor {
		return sv.Minor - other.Minor
	}
	if sv.Patch != other.Patch {
		return sv.Patch - other.Patch
	}
	return 0
}

func parseSemanticVersion(version string) *SemanticVersion {
	// Simplified parser - would be more robust in reality
	// This is a placeholder implementation
	return &SemanticVersion{Major: 1, Minor: 0, Patch: 0}
}
