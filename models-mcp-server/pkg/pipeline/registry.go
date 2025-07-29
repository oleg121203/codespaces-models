package pipeline

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"sync"
	"time"
)

// PipelineRegistry manages pipeline templates and instances
type PipelineRegistry struct {
	templates      map[string]*PipelineTemplate
	executions     map[string]*PipelineExecution
	storage        RegistryStorage
	mutex          sync.RWMutex
	eventBus       *EventBus
	indexer        *PipelineIndexer
	versionManager *VersionManager
}

// PipelineTemplate represents a reusable pipeline template
type PipelineTemplate struct {
	ID          string                 `json:"id"`
	Name        string                 `json:"name"`
	Description string                 `json:"description"`
	Version     string                 `json:"version"`
	Author      string                 `json:"author"`
	Tags        []string               `json:"tags"`
	Category    string                 `json:"category"`
	CreatedAt   time.Time              `json:"created_at"`
	UpdatedAt   time.Time              `json:"updated_at"`
	Pipeline    *Pipeline              `json:"pipeline"`
	Parameters  []TemplateParameter    `json:"parameters"`
	Examples    []TemplateExample      `json:"examples"`
	Metadata    map[string]interface{} `json:"metadata"`
	Published   bool                   `json:"published"`
	Downloads   int64                  `json:"downloads"`
	Rating      float64                `json:"rating"`
}

// TemplateParameter defines a configurable parameter in a template
type TemplateParameter struct {
	Name        string      `json:"name"`
	Type        string      `json:"type"`
	Description string      `json:"description"`
	Default     interface{} `json:"default,omitempty"`
	Required    bool        `json:"required"`
	Validation  *Validation `json:"validation,omitempty"`
	EnumValues  []string    `json:"enum_values,omitempty"`
	MinValue    *float64    `json:"min_value,omitempty"`
	MaxValue    *float64    `json:"max_value,omitempty"`
	Pattern     string      `json:"pattern,omitempty"`
}

// TemplateExample provides usage examples for templates
type TemplateExample struct {
	Name        string                 `json:"name"`
	Description string                 `json:"description"`
	Parameters  map[string]interface{} `json:"parameters"`
	Expected    map[string]interface{} `json:"expected,omitempty"`
}

// Validation defines validation rules for parameters
type Validation struct {
	Rules []ValidationRule `json:"rules"`
}

// RegistryStorage interface for pipeline registry storage
type RegistryStorage interface {
	SaveTemplate(template *PipelineTemplate) error
	LoadTemplate(id string) (*PipelineTemplate, error)
	DeleteTemplate(id string) error
	ListTemplates() ([]*PipelineTemplate, error)
	SaveExecution(execution *PipelineExecution) error
	LoadExecution(id string) (*PipelineExecution, error)
	DeleteExecution(id string) error
	ListExecutions() ([]*PipelineExecution, error)
}

// FileRegistryStorage implements file-based storage for registry
type FileRegistryStorage struct {
	basePath string
}

// PipelineIndexer provides search and indexing capabilities
type PipelineIndexer struct {
	index map[string][]*PipelineTemplate
	mutex sync.RWMutex
}

// VersionManager manages template versions
type VersionManager struct {
	versions map[string][]*PipelineTemplate
	mutex    sync.RWMutex
}

// SearchQuery represents a search query for pipelines
type SearchQuery struct {
	Query     string            `json:"query"`
	Tags      []string          `json:"tags,omitempty"`
	Category  string            `json:"category,omitempty"`
	Author    string            `json:"author,omitempty"`
	MinRating float64           `json:"min_rating,omitempty"`
	Limit     int               `json:"limit,omitempty"`
	Offset    int               `json:"offset,omitempty"`
	SortBy    string            `json:"sort_by,omitempty"`    // "name", "created_at", "rating", "downloads"
	SortOrder string            `json:"sort_order,omitempty"` // "asc", "desc"
	Filters   map[string]string `json:"filters,omitempty"`
}

// SearchResult represents search results
type SearchResult struct {
	Templates     []*PipelineTemplate `json:"templates"`
	Total         int                 `json:"total"`
	Query         *SearchQuery        `json:"query"`
	ExecutionTime time.Duration       `json:"execution_time"`
}

// NewPipelineRegistry creates a new pipeline registry
func NewPipelineRegistry(storage RegistryStorage, eventBus *EventBus) *PipelineRegistry {
	registry := &PipelineRegistry{
		templates:      make(map[string]*PipelineTemplate),
		executions:     make(map[string]*PipelineExecution),
		storage:        storage,
		eventBus:       eventBus,
		indexer:        NewPipelineIndexer(),
		versionManager: NewVersionManager(),
	}

	// Load existing templates
	registry.loadTemplates()

	return registry
}

// NewFileRegistryStorage creates a new file-based registry storage
func NewFileRegistryStorage(basePath string) *FileRegistryStorage {
	return &FileRegistryStorage{
		basePath: basePath,
	}
}

// NewPipelineIndexer creates a new pipeline indexer
func NewPipelineIndexer() *PipelineIndexer {
	return &PipelineIndexer{
		index: make(map[string][]*PipelineTemplate),
	}
}

// NewVersionManager creates a new version manager
func NewVersionManager() *VersionManager {
	return &VersionManager{
		versions: make(map[string][]*PipelineTemplate),
	}
}

// RegisterTemplate registers a new pipeline template
func (r *PipelineRegistry) RegisterTemplate(template *PipelineTemplate) error {
	r.mutex.Lock()
	defer r.mutex.Unlock()

	// Validate template
	if err := r.validateTemplate(template); err != nil {
		return fmt.Errorf("template validation failed: %w", err)
	}

	// Set timestamps
	now := time.Now()
	if template.CreatedAt.IsZero() {
		template.CreatedAt = now
	}
	template.UpdatedAt = now

	// Generate ID if not provided
	if template.ID == "" {
		template.ID = r.generateTemplateID(template.Name)
	}

	// Store template
	r.templates[template.ID] = template

	// Update indexer
	r.indexer.IndexTemplate(template)

	// Update version manager
	r.versionManager.AddVersion(template)

	// Save to storage
	if err := r.storage.SaveTemplate(template); err != nil {
		return fmt.Errorf("failed to save template: %w", err)
	}

	// Emit event
	if r.eventBus != nil {
		event := PipelineEvent{
			Type:       "template.registered",
			PipelineID: template.ID,
			Timestamp:  time.Now(),
			Data: map[string]interface{}{
				"template_id": template.ID,
				"name":        template.Name,
				"version":     template.Version,
			},
		}
		r.eventBus.Publish(event)
	}

	return nil
}

// GetTemplate retrieves a template by ID
func (r *PipelineRegistry) GetTemplate(id string) (*PipelineTemplate, error) {
	r.mutex.RLock()
	defer r.mutex.RUnlock()

	template, exists := r.templates[id]
	if !exists {
		return nil, fmt.Errorf("template not found: %s", id)
	}

	return template, nil
}

// ListTemplates lists all registered templates
func (r *PipelineRegistry) ListTemplates() []*PipelineTemplate {
	r.mutex.RLock()
	defer r.mutex.RUnlock()

	templates := make([]*PipelineTemplate, 0, len(r.templates))
	for _, template := range r.templates {
		templates = append(templates, template)
	}

	return templates
}

// SearchTemplates searches for templates based on query
func (r *PipelineRegistry) SearchTemplates(query *SearchQuery) (*SearchResult, error) {
	startTime := time.Now()

	templates := r.indexer.Search(query)

	// Apply additional filters
	filtered := r.applyFilters(templates, query)

	// Sort results
	r.sortTemplates(filtered, query.SortBy, query.SortOrder)

	// Apply pagination
	total := len(filtered)
	offset := query.Offset
	limit := query.Limit

	if offset > len(filtered) {
		offset = len(filtered)
	}

	end := offset + limit
	if end > len(filtered) {
		end = len(filtered)
	}

	if limit > 0 {
		filtered = filtered[offset:end]
	}

	result := &SearchResult{
		Templates:     filtered,
		Total:         total,
		Query:         query,
		ExecutionTime: time.Since(startTime),
	}

	return result, nil
}

// InstantiateTemplate creates a pipeline from a template
func (r *PipelineRegistry) InstantiateTemplate(templateID string, parameters map[string]interface{}) (*Pipeline, error) {
	template, err := r.GetTemplate(templateID)
	if err != nil {
		return nil, err
	}

	// Validate parameters
	if err := r.validateParameters(template, parameters); err != nil {
		return nil, fmt.Errorf("parameter validation failed: %w", err)
	}

	// Create pipeline from template
	pipeline := r.clonePipeline(template.Pipeline)

	// Apply parameters
	if err := r.applyParameters(pipeline, template.Parameters, parameters); err != nil {
		return nil, fmt.Errorf("failed to apply parameters: %w", err)
	}

	// Update download count
	r.mutex.Lock()
	template.Downloads++
	r.mutex.Unlock()

	// Emit event
	if r.eventBus != nil {
		event := PipelineEvent{
			Type:       "template.instantiated",
			PipelineID: pipeline.ID,
			Timestamp:  time.Now(),
			Data: map[string]interface{}{
				"template_id": templateID,
				"pipeline_id": pipeline.ID,
			},
		}
		r.eventBus.Publish(event)
	}

	return pipeline, nil
}

// DeleteTemplate removes a template from the registry
func (r *PipelineRegistry) DeleteTemplate(id string) error {
	r.mutex.Lock()
	defer r.mutex.Unlock()

	template, exists := r.templates[id]
	if !exists {
		return fmt.Errorf("template not found: %s", id)
	}

	// Remove from storage
	if err := r.storage.DeleteTemplate(id); err != nil {
		return fmt.Errorf("failed to delete template: %w", err)
	}

	// Remove from memory
	delete(r.templates, id)

	// Update indexer
	r.indexer.RemoveTemplate(template)

	// Update version manager
	r.versionManager.RemoveVersion(template)

	// Emit event
	if r.eventBus != nil {
		event := PipelineEvent{
			Type:       "template.deleted",
			PipelineID: id,
			Timestamp:  time.Now(),
			Data: map[string]interface{}{
				"template_id": id,
			},
		}
		r.eventBus.Publish(event)
	}

	return nil
}

// RegisterExecution registers a pipeline execution
func (r *PipelineRegistry) RegisterExecution(execution *PipelineExecution) error {
	r.mutex.Lock()
	defer r.mutex.Unlock()

	r.executions[execution.ID] = execution

	// Save to storage
	if err := r.storage.SaveExecution(execution); err != nil {
		return fmt.Errorf("failed to save execution: %w", err)
	}

	return nil
}

// GetExecution retrieves an execution by ID
func (r *PipelineRegistry) GetExecution(id string) (*PipelineExecution, error) {
	r.mutex.RLock()
	defer r.mutex.RUnlock()

	execution, exists := r.executions[id]
	if !exists {
		return nil, fmt.Errorf("execution not found: %s", id)
	}

	return execution, nil
}

// ListExecutions lists all executions
func (r *PipelineRegistry) ListExecutions() []*PipelineExecution {
	r.mutex.RLock()
	defer r.mutex.RUnlock()

	executions := make([]*PipelineExecution, 0, len(r.executions))
	for _, execution := range r.executions {
		executions = append(executions, execution)
	}

	return executions
}

// validateTemplate validates a pipeline template
func (r *PipelineRegistry) validateTemplate(template *PipelineTemplate) error {
	if template.Name == "" {
		return fmt.Errorf("template name is required")
	}

	if template.Pipeline == nil {
		return fmt.Errorf("template pipeline is required")
	}

	// Validate pipeline
	validator := NewValidator()
	result := validator.ValidatePipeline(template.Pipeline)
	if !result.Valid {
		return fmt.Errorf("pipeline validation failed: %v", result.Errors)
	}

	// Validate parameters
	for _, param := range template.Parameters {
		if param.Name == "" {
			return fmt.Errorf("parameter name is required")
		}
		if param.Type == "" {
			return fmt.Errorf("parameter type is required")
		}
	}

	return nil
}

// validateParameters validates template parameters
func (r *PipelineRegistry) validateParameters(template *PipelineTemplate, parameters map[string]interface{}) error {
	// Check required parameters
	for _, param := range template.Parameters {
		value, exists := parameters[param.Name]

		if param.Required && !exists {
			return fmt.Errorf("required parameter missing: %s", param.Name)
		}

		if exists {
			// Validate parameter type and constraints
			if err := r.validateParameterValue(param, value); err != nil {
				return fmt.Errorf("parameter %s: %w", param.Name, err)
			}
		}
	}

	return nil
}

// validateParameterValue validates a single parameter value
func (r *PipelineRegistry) validateParameterValue(param TemplateParameter, value interface{}) error {
	// Type validation
	if !r.isValidParameterType(param.Type, value) {
		return fmt.Errorf("expected type %s, got %T", param.Type, value)
	}

	// Enum validation
	if len(param.EnumValues) > 0 {
		strValue := fmt.Sprintf("%v", value)
		valid := false
		for _, enumValue := range param.EnumValues {
			if enumValue == strValue {
				valid = true
				break
			}
		}
		if !valid {
			return fmt.Errorf("value must be one of: %v", param.EnumValues)
		}
	}

	// Range validation for numeric types
	if param.MinValue != nil || param.MaxValue != nil {
		numValue, ok := r.toFloat64(value)
		if !ok {
			return fmt.Errorf("cannot validate range for non-numeric value")
		}

		if param.MinValue != nil && numValue < *param.MinValue {
			return fmt.Errorf("value %f is less than minimum %f", numValue, *param.MinValue)
		}

		if param.MaxValue != nil && numValue > *param.MaxValue {
			return fmt.Errorf("value %f is greater than maximum %f", numValue, *param.MaxValue)
		}
	}

	return nil
}

// clonePipeline creates a deep copy of a pipeline
func (r *PipelineRegistry) clonePipeline(original *Pipeline) *Pipeline {
	// Simple JSON-based cloning for now
	data, _ := json.Marshal(original)
	var clone Pipeline
	json.Unmarshal(data, &clone)
	return &clone
}

// applyParameters applies template parameters to a pipeline
func (r *PipelineRegistry) applyParameters(pipeline *Pipeline, templateParams []TemplateParameter, parameters map[string]interface{}) error {
	// Create parameter map with defaults
	paramMap := make(map[string]interface{})

	for _, param := range templateParams {
		if value, exists := parameters[param.Name]; exists {
			paramMap[param.Name] = value
		} else if param.Default != nil {
			paramMap[param.Name] = param.Default
		}
	}

	// Apply parameters to pipeline (simplified implementation)
	// In a real implementation, this would parse and replace template variables
	// throughout the pipeline configuration

	return nil
}

// Helper methods

func (r *PipelineRegistry) generateTemplateID(name string) string {
	return fmt.Sprintf("template-%d", time.Now().UnixNano())
}

func (r *PipelineRegistry) isValidParameterType(expectedType string, value interface{}) bool {
	switch expectedType {
	case "string":
		_, ok := value.(string)
		return ok
	case "int":
		_, ok := value.(int)
		if !ok {
			_, ok = value.(float64) // JSON numbers are float64
		}
		return ok
	case "float":
		_, ok := value.(float64)
		return ok
	case "bool":
		_, ok := value.(bool)
		return ok
	case "array":
		_, ok := value.([]interface{})
		return ok
	case "object":
		_, ok := value.(map[string]interface{})
		return ok
	default:
		return false
	}
}

func (r *PipelineRegistry) toFloat64(value interface{}) (float64, bool) {
	switch v := value.(type) {
	case float64:
		return v, true
	case int:
		return float64(v), true
	case int64:
		return float64(v), true
	default:
		return 0, false
	}
}

func (r *PipelineRegistry) loadTemplates() {
	templates, err := r.storage.ListTemplates()
	if err != nil {
		return // Ignore errors during initialization
	}

	for _, template := range templates {
		r.templates[template.ID] = template
		r.indexer.IndexTemplate(template)
		r.versionManager.AddVersion(template)
	}
}

func (r *PipelineRegistry) applyFilters(templates []*PipelineTemplate, query *SearchQuery) []*PipelineTemplate {
	var filtered []*PipelineTemplate

	for _, template := range templates {
		if r.matchesFilters(template, query) {
			filtered = append(filtered, template)
		}
	}

	return filtered
}

func (r *PipelineRegistry) matchesFilters(template *PipelineTemplate, query *SearchQuery) bool {
	// Category filter
	if query.Category != "" && template.Category != query.Category {
		return false
	}

	// Author filter
	if query.Author != "" && template.Author != query.Author {
		return false
	}

	// Rating filter
	if query.MinRating > 0 && template.Rating < query.MinRating {
		return false
	}

	// Tag filter
	if len(query.Tags) > 0 {
		hasAllTags := true
		for _, requiredTag := range query.Tags {
			found := false
			for _, templateTag := range template.Tags {
				if templateTag == requiredTag {
					found = true
					break
				}
			}
			if !found {
				hasAllTags = false
				break
			}
		}
		if !hasAllTags {
			return false
		}
	}

	return true
}

func (r *PipelineRegistry) sortTemplates(templates []*PipelineTemplate, sortBy, sortOrder string) {
	if sortBy == "" {
		sortBy = "name"
	}
	if sortOrder == "" {
		sortOrder = "asc"
	}

	sort.Slice(templates, func(i, j int) bool {
		var less bool

		switch sortBy {
		case "name":
			less = templates[i].Name < templates[j].Name
		case "created_at":
			less = templates[i].CreatedAt.Before(templates[j].CreatedAt)
		case "rating":
			less = templates[i].Rating < templates[j].Rating
		case "downloads":
			less = templates[i].Downloads < templates[j].Downloads
		default:
			less = templates[i].Name < templates[j].Name
		}

		if sortOrder == "desc" {
			less = !less
		}

		return less
	})
}

// PipelineIndexer implementation

func (pi *PipelineIndexer) IndexTemplate(template *PipelineTemplate) {
	pi.mutex.Lock()
	defer pi.mutex.Unlock()

	// Index by name
	nameKey := fmt.Sprintf("name:%s", template.Name)
	pi.index[nameKey] = append(pi.index[nameKey], template)

	// Index by tags
	for _, tag := range template.Tags {
		tagKey := fmt.Sprintf("tag:%s", tag)
		pi.index[tagKey] = append(pi.index[tagKey], template)
	}

	// Index by category
	if template.Category != "" {
		categoryKey := fmt.Sprintf("category:%s", template.Category)
		pi.index[categoryKey] = append(pi.index[categoryKey], template)
	}
}

func (pi *PipelineIndexer) RemoveTemplate(template *PipelineTemplate) {
	pi.mutex.Lock()
	defer pi.mutex.Unlock()

	// Remove from all indices
	for key, templates := range pi.index {
		var filtered []*PipelineTemplate
		for _, t := range templates {
			if t.ID != template.ID {
				filtered = append(filtered, t)
			}
		}
		pi.index[key] = filtered
	}
}

func (pi *PipelineIndexer) Search(query *SearchQuery) []*PipelineTemplate {
	pi.mutex.RLock()
	defer pi.mutex.RUnlock()

	var results []*PipelineTemplate
	seen := make(map[string]bool)

	// Search by query string (simplified - would use full-text search in production)
	if query.Query != "" {
		for key, templates := range pi.index {
			if contains(key, query.Query) {
				for _, template := range templates {
					if !seen[template.ID] {
						results = append(results, template)
						seen[template.ID] = true
					}
				}
			}
		}
	} else {
		// Return all templates if no query
		for _, templates := range pi.index {
			for _, template := range templates {
				if !seen[template.ID] {
					results = append(results, template)
					seen[template.ID] = true
				}
			}
		}
	}

	return results
}

// VersionManager implementation

func (vm *VersionManager) AddVersion(template *PipelineTemplate) {
	vm.mutex.Lock()
	defer vm.mutex.Unlock()

	baseID := template.ID // In a real implementation, would extract base ID
	vm.versions[baseID] = append(vm.versions[baseID], template)

	// Sort by version
	sort.Slice(vm.versions[baseID], func(i, j int) bool {
		return vm.versions[baseID][i].Version < vm.versions[baseID][j].Version
	})
}

func (vm *VersionManager) RemoveVersion(template *PipelineTemplate) {
	vm.mutex.Lock()
	defer vm.mutex.Unlock()

	baseID := template.ID
	versions := vm.versions[baseID]

	var filtered []*PipelineTemplate
	for _, v := range versions {
		if v.ID != template.ID {
			filtered = append(filtered, v)
		}
	}

	if len(filtered) == 0 {
		delete(vm.versions, baseID)
	} else {
		vm.versions[baseID] = filtered
	}
}

// FileRegistryStorage implementation

func (fs *FileRegistryStorage) SaveTemplate(template *PipelineTemplate) error {
	templatePath := filepath.Join(fs.basePath, "templates", template.ID+".json")

	// Ensure directory exists
	if err := os.MkdirAll(filepath.Dir(templatePath), 0755); err != nil {
		return err
	}

	data, err := json.MarshalIndent(template, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(templatePath, data, 0644)
}

func (fs *FileRegistryStorage) LoadTemplate(id string) (*PipelineTemplate, error) {
	templatePath := filepath.Join(fs.basePath, "templates", id+".json")

	data, err := os.ReadFile(templatePath)
	if err != nil {
		return nil, err
	}

	var template PipelineTemplate
	if err := json.Unmarshal(data, &template); err != nil {
		return nil, err
	}

	return &template, nil
}

func (fs *FileRegistryStorage) DeleteTemplate(id string) error {
	templatePath := filepath.Join(fs.basePath, "templates", id+".json")
	return os.Remove(templatePath)
}

func (fs *FileRegistryStorage) ListTemplates() ([]*PipelineTemplate, error) {
	templatesDir := filepath.Join(fs.basePath, "templates")

	entries, err := os.ReadDir(templatesDir)
	if err != nil {
		if os.IsNotExist(err) {
			return []*PipelineTemplate{}, nil
		}
		return nil, err
	}

	var templates []*PipelineTemplate
	for _, entry := range entries {
		if filepath.Ext(entry.Name()) == ".json" {
			id := entry.Name()[:len(entry.Name())-5] // Remove .json extension
			template, err := fs.LoadTemplate(id)
			if err != nil {
				continue // Skip invalid templates
			}
			templates = append(templates, template)
		}
	}

	return templates, nil
}

func (fs *FileRegistryStorage) SaveExecution(execution *PipelineExecution) error {
	executionPath := filepath.Join(fs.basePath, "executions", execution.ID+".json")

	// Ensure directory exists
	if err := os.MkdirAll(filepath.Dir(executionPath), 0755); err != nil {
		return err
	}

	data, err := json.MarshalIndent(execution, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(executionPath, data, 0644)
}

func (fs *FileRegistryStorage) LoadExecution(id string) (*PipelineExecution, error) {
	executionPath := filepath.Join(fs.basePath, "executions", id+".json")

	data, err := os.ReadFile(executionPath)
	if err != nil {
		return nil, err
	}

	var execution PipelineExecution
	if err := json.Unmarshal(data, &execution); err != nil {
		return nil, err
	}

	return &execution, nil
}

func (fs *FileRegistryStorage) DeleteExecution(id string) error {
	executionPath := filepath.Join(fs.basePath, "executions", id+".json")
	return os.Remove(executionPath)
}

func (fs *FileRegistryStorage) ListExecutions() ([]*PipelineExecution, error) {
	executionsDir := filepath.Join(fs.basePath, "executions")

	entries, err := os.ReadDir(executionsDir)
	if err != nil {
		if os.IsNotExist(err) {
			return []*PipelineExecution{}, nil
		}
		return nil, err
	}

	var executions []*PipelineExecution
	for _, entry := range entries {
		if filepath.Ext(entry.Name()) == ".json" {
			id := entry.Name()[:len(entry.Name())-5] // Remove .json extension
			execution, err := fs.LoadExecution(id)
			if err != nil {
				continue // Skip invalid executions
			}
			executions = append(executions, execution)
		}
	}

	return executions, nil
}

// Helper function
func contains(s, substr string) bool {
	return len(s) > 0 && len(substr) > 0 // Simplified implementation
}
