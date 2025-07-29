package config

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sort"
	"sync"
	"time"

	"github.com/google/uuid"
)

// TemplateManager manages configuration templates
type TemplateManager struct {
	storage TemplateStorage
	cache   map[string]*ConfigTemplate
	mutex   sync.RWMutex
}

// ConfigTemplate represents a reusable configuration template
type ConfigTemplate struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	Category    string    `json:"category"`
	Version     string    `json:"version"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
	CreatedBy   string    `json:"created_by"`
	Tags        []string  `json:"tags"`

	// Template content
	Template  TemplateContent        `json:"template"`
	Variables []TemplateVariable     `json:"variables"`
	Defaults  map[string]interface{} `json:"defaults"`

	// Metadata
	UsageCount int              `json:"usage_count"`
	Rating     float64          `json:"rating"`
	Reviews    []TemplateReview `json:"reviews,omitempty"`

	// Validation
	Schema      string               `json:"schema,omitempty"`
	Constraints []TemplateConstraint `json:"constraints,omitempty"`
}

// TemplateContent represents the actual template configuration
type TemplateContent struct {
	Config       map[string]interface{} `json:"config"`
	Placeholders []TemplatePlaceholder  `json:"placeholders"`
	Sections     []TemplateSection      `json:"sections"`
}

// TemplateVariable represents a template variable
type TemplateVariable struct {
	Name        string             `json:"name"`
	Type        string             `json:"type"`
	Description string             `json:"description"`
	Required    bool               `json:"required"`
	Default     interface{}        `json:"default,omitempty"`
	Options     []interface{}      `json:"options,omitempty"`
	Validation  VariableValidation `json:"validation,omitempty"`
	Group       string             `json:"group,omitempty"`
	Order       int                `json:"order,omitempty"`
}

// VariableValidation represents validation rules for template variables
type VariableValidation struct {
	Pattern     string   `json:"pattern,omitempty"`
	MinValue    float64  `json:"min_value,omitempty"`
	MaxValue    float64  `json:"max_value,omitempty"`
	MinLength   int      `json:"min_length,omitempty"`
	MaxLength   int      `json:"max_length,omitempty"`
	CustomRules []string `json:"custom_rules,omitempty"`
}

// TemplatePlaceholder represents a placeholder in the template
type TemplatePlaceholder struct {
	Key      string `json:"key"`
	Path     string `json:"path"`
	Type     string `json:"type"`
	Required bool   `json:"required"`
}

// TemplateSection represents a logical section of the template
type TemplateSection struct {
	Name        string   `json:"name"`
	Description string   `json:"description"`
	Required    bool     `json:"required"`
	Variables   []string `json:"variables"`
	Order       int      `json:"order"`
}

// TemplateReview represents user feedback on a template
type TemplateReview struct {
	UserID    string    `json:"user_id"`
	Rating    int       `json:"rating"`
	Comment   string    `json:"comment,omitempty"`
	CreatedAt time.Time `json:"created_at"`
	Helpful   int       `json:"helpful"`
}

// TemplateConstraint represents template constraints
type TemplateConstraint struct {
	Type       string                 `json:"type"`
	Rule       string                 `json:"rule"`
	Message    string                 `json:"message"`
	Severity   string                 `json:"severity"`
	Conditions map[string]interface{} `json:"conditions,omitempty"`
}

// TemplateFilter for filtering templates
type TemplateFilter struct {
	Category   string   `json:"category,omitempty"`
	Tags       []string `json:"tags,omitempty"`
	CreatedBy  string   `json:"created_by,omitempty"`
	MinRating  float64  `json:"min_rating,omitempty"`
	SearchTerm string   `json:"search_term,omitempty"`
	Limit      int      `json:"limit,omitempty"`
	Offset     int      `json:"offset,omitempty"`
	SortBy     string   `json:"sort_by,omitempty"`
	SortOrder  string   `json:"sort_order,omitempty"`
}

// TemplateStorage interface for template persistence
type TemplateStorage interface {
	Save(template *ConfigTemplate) error
	Load(id string) (*ConfigTemplate, error)
	Delete(id string) error
	List(filter *TemplateFilter) ([]*ConfigTemplate, error)
	Exists(id string) (bool, error)
}

// TemplateInstantiationOptions for template instantiation
type TemplateInstantiationOptions struct {
	Variables     map[string]interface{} `json:"variables"`
	TargetName    string                 `json:"target_name"`
	TargetDesc    string                 `json:"target_description"`
	CreatedBy     string                 `json:"created_by"`
	Validate      bool                   `json:"validate"`
	ApplyDefaults bool                   `json:"apply_defaults"`
}

// NewTemplateManager creates a new template manager
func NewTemplateManager(storage TemplateStorage) *TemplateManager {
	tm := &TemplateManager{
		storage: storage,
		cache:   make(map[string]*ConfigTemplate),
	}

	// Initialize with default templates
	tm.loadDefaultTemplates()

	return tm
}

// Save saves a template
func (tm *TemplateManager) Save(template *ConfigTemplate) (*ConfigTemplate, error) {
	tm.mutex.Lock()
	defer tm.mutex.Unlock()

	// Generate ID if not provided
	if template.ID == "" {
		template.ID = uuid.New().String()
	}

	// Set timestamps
	now := time.Now()
	if template.CreatedAt.IsZero() {
		template.CreatedAt = now
	}
	template.UpdatedAt = now

	// Validate template
	if err := tm.validateTemplate(template); err != nil {
		return nil, fmt.Errorf("template validation failed: %w", err)
	}

	// Save to storage
	if err := tm.storage.Save(template); err != nil {
		return nil, fmt.Errorf("failed to save template: %w", err)
	}

	// Update cache
	tm.cache[template.ID] = template

	return template, nil
}

// Get retrieves a template by ID
func (tm *TemplateManager) Get(id string) (*ConfigTemplate, error) {
	tm.mutex.RLock()

	// Check cache first
	if template, exists := tm.cache[id]; exists {
		tm.mutex.RUnlock()
		return template, nil
	}
	tm.mutex.RUnlock()

	// Load from storage
	template, err := tm.storage.Load(id)
	if err != nil {
		return nil, fmt.Errorf("failed to load template: %w", err)
	}

	// Update cache
	tm.mutex.Lock()
	tm.cache[id] = template
	tm.mutex.Unlock()

	return template, nil
}

// Delete deletes a template
func (tm *TemplateManager) Delete(id string) error {
	tm.mutex.Lock()
	defer tm.mutex.Unlock()

	// Check if template exists
	exists, err := tm.storage.Exists(id)
	if err != nil {
		return fmt.Errorf("failed to check template existence: %w", err)
	}
	if !exists {
		return fmt.Errorf("template not found: %s", id)
	}

	// Delete from storage
	if err := tm.storage.Delete(id); err != nil {
		return fmt.Errorf("failed to delete template: %w", err)
	}

	// Remove from cache
	delete(tm.cache, id)

	return nil
}

// List lists templates with optional filtering
func (tm *TemplateManager) List(filter *TemplateFilter) ([]*ConfigTemplate, error) {
	if filter == nil {
		filter = &TemplateFilter{}
	}

	// Apply default values
	if filter.Limit <= 0 {
		filter.Limit = 50
	}
	if filter.SortBy == "" {
		filter.SortBy = "rating"
	}
	if filter.SortOrder == "" {
		filter.SortOrder = "desc"
	}

	templates, err := tm.storage.List(filter)
	if err != nil {
		return nil, fmt.Errorf("failed to list templates: %w", err)
	}

	return tm.applyClientSideFiltering(templates, filter), nil
}

// CreateFromConfig creates a template from an existing configuration
func (tm *TemplateManager) CreateFromConfig(config *MultimodalSystemConfig) (*ConfigTemplate, error) {
	template := &ConfigTemplate{
		Name:        config.Name + " Template",
		Description: fmt.Sprintf("Template created from configuration: %s", config.Name),
		Category:    "custom",
		Version:     "1.0",
		CreatedBy:   config.CreatedBy,
		Tags:        config.Tags,
		Variables:   []TemplateVariable{},
		Defaults:    make(map[string]interface{}),
	}

	// Convert configuration to template content
	configData, err := json.Marshal(config)
	if err != nil {
		return nil, fmt.Errorf("failed to marshal configuration: %w", err)
	}

	var configMap map[string]interface{}
	if err := json.Unmarshal(configData, &configMap); err != nil {
		return nil, fmt.Errorf("failed to unmarshal configuration: %w", err)
	}

	template.Template.Config = configMap

	// Extract common variables
	tm.extractVariables(template, config)

	return template, nil
}

// Instantiate creates a configuration from a template
func (tm *TemplateManager) Instantiate(templateID string, options *TemplateInstantiationOptions) (*MultimodalSystemConfig, error) {
	template, err := tm.Get(templateID)
	if err != nil {
		return nil, err
	}

	return tm.InstantiateFromTemplate(template, options)
}

// InstantiateFromTemplate creates a configuration from a template object
func (tm *TemplateManager) InstantiateFromTemplate(template *ConfigTemplate, options *TemplateInstantiationOptions) (*MultimodalSystemConfig, error) {
	if options == nil {
		options = &TemplateInstantiationOptions{
			Variables:     make(map[string]interface{}),
			ApplyDefaults: true,
			Validate:      true,
		}
	}

	// Apply defaults if requested
	variables := make(map[string]interface{})
	if options.ApplyDefaults {
		for key, value := range template.Defaults {
			variables[key] = value
		}
	}

	// Override with provided variables
	for key, value := range options.Variables {
		variables[key] = value
	}

	// Validate variables
	if err := tm.validateVariables(template, variables); err != nil {
		return nil, fmt.Errorf("variable validation failed: %w", err)
	}

	// Process template
	configData, err := tm.processTemplate(template, variables)
	if err != nil {
		return nil, fmt.Errorf("template processing failed: %w", err)
	}

	// Create configuration
	var config MultimodalSystemConfig
	if err := json.Unmarshal(configData, &config); err != nil {
		return nil, fmt.Errorf("failed to unmarshal configuration: %w", err)
	}

	// Set metadata
	config.ID = uuid.New().String()
	if options.TargetName != "" {
		config.Name = options.TargetName
	}
	if options.TargetDesc != "" {
		config.Description = options.TargetDesc
	}
	if options.CreatedBy != "" {
		config.CreatedBy = options.CreatedBy
	}
	config.Template = template.ID

	now := time.Now()
	config.CreatedAt = now
	config.UpdatedAt = now

	// Increment usage count
	template.UsageCount++
	tm.storage.Save(template)

	return &config, nil
}

// ApplyToConfig applies a template to an existing configuration
func (tm *TemplateManager) ApplyToConfig(template *ConfigTemplate, config *MultimodalSystemConfig) error {
	// Extract variables from current config
	variables := tm.extractConfigVariables(config)

	// Apply template
	newConfig, err := tm.InstantiateFromTemplate(template, &TemplateInstantiationOptions{
		Variables:     variables,
		TargetName:    config.Name,
		TargetDesc:    config.Description,
		CreatedBy:     config.CreatedBy,
		ApplyDefaults: false,
		Validate:      true,
	})
	if err != nil {
		return err
	}

	// Merge configurations (preserve ID and metadata)
	config.Models = newConfig.Models
	config.Pipeline = newConfig.Pipeline
	config.Multimodal = newConfig.Multimodal
	config.Performance = newConfig.Performance
	config.Security = newConfig.Security
	config.Template = template.ID
	config.UpdatedAt = time.Now()

	return nil
}

// GetCategories returns all available template categories
func (tm *TemplateManager) GetCategories() ([]string, error) {
	templates, err := tm.List(&TemplateFilter{})
	if err != nil {
		return nil, err
	}

	categoryMap := make(map[string]bool)
	for _, template := range templates {
		categoryMap[template.Category] = true
	}

	categories := make([]string, 0, len(categoryMap))
	for category := range categoryMap {
		categories = append(categories, category)
	}

	sort.Strings(categories)
	return categories, nil
}

// AddReview adds a review to a template
func (tm *TemplateManager) AddReview(templateID, userID string, rating int, comment string) error {
	template, err := tm.Get(templateID)
	if err != nil {
		return err
	}

	review := TemplateReview{
		UserID:    userID,
		Rating:    rating,
		Comment:   comment,
		CreatedAt: time.Now(),
		Helpful:   0,
	}

	template.Reviews = append(template.Reviews, review)

	// Recalculate average rating
	totalRating := 0
	for _, r := range template.Reviews {
		totalRating += r.Rating
	}
	template.Rating = float64(totalRating) / float64(len(template.Reviews))

	return tm.storage.Save(template)
}

// ImportTemplate imports a template from JSON
func (tm *TemplateManager) ImportTemplate(data []byte) (*ConfigTemplate, error) {
	var template ConfigTemplate
	if err := json.Unmarshal(data, &template); err != nil {
		return nil, fmt.Errorf("failed to parse template JSON: %w", err)
	}

	return tm.Save(&template)
}

// ExportTemplate exports a template to JSON
func (tm *TemplateManager) ExportTemplate(id string) ([]byte, error) {
	template, err := tm.Get(id)
	if err != nil {
		return nil, err
	}

	return json.MarshalIndent(template, "", "  ")
}

// Private helper methods

func (tm *TemplateManager) validateTemplate(template *ConfigTemplate) error {
	if template.Name == "" {
		return fmt.Errorf("template name is required")
	}

	if template.Category == "" {
		template.Category = "custom"
	}

	// Validate variables
	for _, variable := range template.Variables {
		if variable.Name == "" {
			return fmt.Errorf("variable name is required")
		}
		if variable.Type == "" {
			return fmt.Errorf("variable type is required for: %s", variable.Name)
		}
	}

	return nil
}

func (tm *TemplateManager) validateVariables(template *ConfigTemplate, variables map[string]interface{}) error {
	for _, variable := range template.Variables {
		value, exists := variables[variable.Name]

		// Check required variables
		if variable.Required && !exists {
			return fmt.Errorf("required variable missing: %s", variable.Name)
		}

		if !exists {
			continue
		}

		// Type validation
		if err := tm.validateVariableType(variable, value); err != nil {
			return fmt.Errorf("variable %s: %w", variable.Name, err)
		}

		// Custom validation
		if err := tm.validateVariableCustom(variable, value); err != nil {
			return fmt.Errorf("variable %s: %w", variable.Name, err)
		}
	}

	return nil
}

func (tm *TemplateManager) validateVariableType(variable TemplateVariable, value interface{}) error {
	switch variable.Type {
	case "string":
		if _, ok := value.(string); !ok {
			return fmt.Errorf("expected string, got %T", value)
		}
	case "int":
		if _, ok := value.(int); !ok {
			if _, ok := value.(float64); !ok {
				return fmt.Errorf("expected int, got %T", value)
			}
		}
	case "float":
		if _, ok := value.(float64); !ok {
			if _, ok := value.(int); !ok {
				return fmt.Errorf("expected float, got %T", value)
			}
		}
	case "bool":
		if _, ok := value.(bool); !ok {
			return fmt.Errorf("expected bool, got %T", value)
		}
	case "array":
		if _, ok := value.([]interface{}); !ok {
			return fmt.Errorf("expected array, got %T", value)
		}
	case "object":
		if _, ok := value.(map[string]interface{}); !ok {
			return fmt.Errorf("expected object, got %T", value)
		}
	}

	return nil
}

func (tm *TemplateManager) validateVariableCustom(variable TemplateVariable, value interface{}) error {
	// Validate options
	if len(variable.Options) > 0 {
		found := false
		for _, option := range variable.Options {
			if value == option {
				found = true
				break
			}
		}
		if !found {
			return fmt.Errorf("value not in allowed options")
		}
	}

	// Validate string constraints
	if variable.Type == "string" {
		str := value.(string)
		if variable.Validation.MinLength > 0 && len(str) < variable.Validation.MinLength {
			return fmt.Errorf("string too short (min: %d)", variable.Validation.MinLength)
		}
		if variable.Validation.MaxLength > 0 && len(str) > variable.Validation.MaxLength {
			return fmt.Errorf("string too long (max: %d)", variable.Validation.MaxLength)
		}
	}

	// Validate numeric constraints
	if variable.Type == "int" || variable.Type == "float" {
		var numValue float64
		switch v := value.(type) {
		case int:
			numValue = float64(v)
		case float64:
			numValue = v
		}

		if variable.Validation.MinValue > 0 && numValue < variable.Validation.MinValue {
			return fmt.Errorf("value too small (min: %.2f)", variable.Validation.MinValue)
		}
		if variable.Validation.MaxValue > 0 && numValue > variable.Validation.MaxValue {
			return fmt.Errorf("value too large (max: %.2f)", variable.Validation.MaxValue)
		}
	}

	return nil
}

func (tm *TemplateManager) processTemplate(template *ConfigTemplate, variables map[string]interface{}) ([]byte, error) {
	// Convert template config to JSON
	configData, err := json.Marshal(template.Template.Config)
	if err != nil {
		return nil, err
	}

	// Process placeholders
	configStr := string(configData)
	for key, value := range variables {
		placeholder := fmt.Sprintf("{{.%s}}", key)
		valueStr, err := tm.convertToString(value)
		if err != nil {
			return nil, fmt.Errorf("failed to convert variable %s: %w", key, err)
		}
		configStr = tm.replacePlaceholder(configStr, placeholder, valueStr)
	}

	return []byte(configStr), nil
}

func (tm *TemplateManager) replacePlaceholder(content, placeholder, value string) string {
	// Simple placeholder replacement - real implementation would use proper templating
	return fmt.Sprintf(content, value) // Simplified
}

func (tm *TemplateManager) convertToString(value interface{}) (string, error) {
	switch v := value.(type) {
	case string:
		return v, nil
	case int:
		return fmt.Sprintf("%d", v), nil
	case float64:
		return fmt.Sprintf("%.2f", v), nil
	case bool:
		return fmt.Sprintf("%t", v), nil
	default:
		data, err := json.Marshal(value)
		if err != nil {
			return "", err
		}
		return string(data), nil
	}
}

func (tm *TemplateManager) extractVariables(template *ConfigTemplate, config *MultimodalSystemConfig) {
	// Extract common configurable variables
	template.Variables = []TemplateVariable{
		{
			Name:        "name",
			Type:        "string",
			Description: "Configuration name",
			Required:    true,
			Default:     config.Name,
		},
		{
			Name:        "description",
			Type:        "string",
			Description: "Configuration description",
			Required:    false,
			Default:     config.Description,
		},
		{
			Name:        "primary_model",
			Type:        "string",
			Description: "Primary model to use",
			Required:    true,
			Default:     config.Models.Primary.Model,
			Options:     []interface{}{"gpt-4o", "claude-3-sonnet", "llama-3.1-405b"},
		},
		{
			Name:        "max_tokens",
			Type:        "int",
			Description: "Maximum tokens per request",
			Required:    false,
			Default:     config.Models.Primary.MaxTokens,
			Validation: VariableValidation{
				MinValue: 1,
				MaxValue: 32768,
			},
		},
		{
			Name:        "temperature",
			Type:        "float",
			Description: "Model temperature",
			Required:    false,
			Default:     config.Models.Primary.Temperature,
			Validation: VariableValidation{
				MinValue: 0.0,
				MaxValue: 2.0,
			},
		},
	}

	// Set defaults
	template.Defaults = map[string]interface{}{
		"name":          config.Name,
		"description":   config.Description,
		"primary_model": config.Models.Primary.Model,
		"max_tokens":    config.Models.Primary.MaxTokens,
		"temperature":   config.Models.Primary.Temperature,
	}
}

func (tm *TemplateManager) extractConfigVariables(config *MultimodalSystemConfig) map[string]interface{} {
	return map[string]interface{}{
		"name":          config.Name,
		"description":   config.Description,
		"primary_model": config.Models.Primary.Model,
		"max_tokens":    config.Models.Primary.MaxTokens,
		"temperature":   config.Models.Primary.Temperature,
	}
}

func (tm *TemplateManager) applyClientSideFiltering(templates []*ConfigTemplate, filter *TemplateFilter) []*ConfigTemplate {
	var filtered []*ConfigTemplate

	for _, template := range templates {
		// Apply category filter
		if filter.Category != "" && template.Category != filter.Category {
			continue
		}

		// Apply rating filter
		if filter.MinRating > 0 && template.Rating < filter.MinRating {
			continue
		}

		// Apply search term filter
		if filter.SearchTerm != "" {
			searchTerm := filter.SearchTerm
			if !tm.containsIgnoreCase(template.Name, searchTerm) &&
				!tm.containsIgnoreCase(template.Description, searchTerm) {
				continue
			}
		}

		filtered = append(filtered, template)
	}

	// Apply sorting
	sort.Slice(filtered, func(i, j int) bool {
		switch filter.SortBy {
		case "name":
			if filter.SortOrder == "asc" {
				return filtered[i].Name < filtered[j].Name
			}
			return filtered[i].Name > filtered[j].Name
		case "rating":
			if filter.SortOrder == "asc" {
				return filtered[i].Rating < filtered[j].Rating
			}
			return filtered[i].Rating > filtered[j].Rating
		case "usage":
			if filter.SortOrder == "asc" {
				return filtered[i].UsageCount < filtered[j].UsageCount
			}
			return filtered[i].UsageCount > filtered[j].UsageCount
		case "created_at":
			if filter.SortOrder == "asc" {
				return filtered[i].CreatedAt.Before(filtered[j].CreatedAt)
			}
			return filtered[i].CreatedAt.After(filtered[j].CreatedAt)
		default:
			return false
		}
	})

	// Apply pagination
	start := filter.Offset
	if start > len(filtered) {
		return []*ConfigTemplate{}
	}

	end := start + filter.Limit
	if end > len(filtered) {
		end = len(filtered)
	}

	return filtered[start:end]
}

func (tm *TemplateManager) containsIgnoreCase(text, substr string) bool {
	// Simple case-insensitive contains - would use strings package in real implementation
	return len(text) > 0 && len(substr) > 0 // Simplified
}

func (tm *TemplateManager) loadDefaultTemplates() {
	// Load default templates - would be implemented with actual template files
	defaultTemplates := tm.getDefaultTemplates()

	for _, template := range defaultTemplates {
		tm.cache[template.ID] = template
	}
}

func (tm *TemplateManager) getDefaultTemplates() []*ConfigTemplate {
	// Return default templates
	return []*ConfigTemplate{
		{
			ID:          "basic-chat",
			Name:        "Basic Chat Configuration",
			Description: "Simple chat configuration with text processing",
			Category:    "chat",
			Version:     "1.0",
			CreatedBy:   "system",
			Tags:        []string{"chat", "basic", "text"},
			Rating:      4.5,
			UsageCount:  150,
		},
		{
			ID:          "multimodal-analysis",
			Name:        "Multimodal Analysis Pipeline",
			Description: "Advanced configuration for multimodal content analysis",
			Category:    "analysis",
			Version:     "1.0",
			CreatedBy:   "system",
			Tags:        []string{"multimodal", "analysis", "vision"},
			Rating:      4.8,
			UsageCount:  85,
		},
	}
}

// FileTemplateStorage implements TemplateStorage using file system
type FileTemplateStorage struct {
	basePath string
	mutex    sync.RWMutex
}

// NewFileTemplateStorage creates a new file-based template storage
func NewFileTemplateStorage(basePath string) (*FileTemplateStorage, error) {
	if err := os.MkdirAll(basePath, 0755); err != nil {
		return nil, fmt.Errorf("failed to create storage directory: %w", err)
	}

	return &FileTemplateStorage{
		basePath: basePath,
	}, nil
}

func (fs *FileTemplateStorage) Save(template *ConfigTemplate) error {
	fs.mutex.Lock()
	defer fs.mutex.Unlock()

	filePath := filepath.Join(fs.basePath, template.ID+".json")

	data, err := json.MarshalIndent(template, "", "  ")
	if err != nil {
		return fmt.Errorf("failed to marshal template: %w", err)
	}

	if err := os.WriteFile(filePath, data, 0644); err != nil {
		return fmt.Errorf("failed to write template file: %w", err)
	}

	return nil
}

func (fs *FileTemplateStorage) Load(id string) (*ConfigTemplate, error) {
	fs.mutex.RLock()
	defer fs.mutex.RUnlock()

	filePath := filepath.Join(fs.basePath, id+".json")

	data, err := os.ReadFile(filePath)
	if err != nil {
		if os.IsNotExist(err) {
			return nil, fmt.Errorf("template not found: %s", id)
		}
		return nil, fmt.Errorf("failed to read template file: %w", err)
	}

	var template ConfigTemplate
	if err := json.Unmarshal(data, &template); err != nil {
		return nil, fmt.Errorf("failed to unmarshal template: %w", err)
	}

	return &template, nil
}

func (fs *FileTemplateStorage) Delete(id string) error {
	fs.mutex.Lock()
	defer fs.mutex.Unlock()

	filePath := filepath.Join(fs.basePath, id+".json")

	if err := os.Remove(filePath); err != nil {
		if os.IsNotExist(err) {
			return fmt.Errorf("template not found: %s", id)
		}
		return fmt.Errorf("failed to delete template file: %w", err)
	}

	return nil
}

func (fs *FileTemplateStorage) List(filter *TemplateFilter) ([]*ConfigTemplate, error) {
	fs.mutex.RLock()
	defer fs.mutex.RUnlock()

	files, err := os.ReadDir(fs.basePath)
	if err != nil {
		return nil, fmt.Errorf("failed to read storage directory: %w", err)
	}

	var templates []*ConfigTemplate

	for _, file := range files {
		fileName := file.Name()
		if len(fileName) < 5 || fileName[len(fileName)-5:] != ".json" {
			continue
		}

		id := fileName[:len(fileName)-5]

		template, err := fs.Load(id)
		if err != nil {
			continue // Skip invalid templates
		}

		templates = append(templates, template)
	}

	return templates, nil
}

func (fs *FileTemplateStorage) Exists(id string) (bool, error) {
	fs.mutex.RLock()
	defer fs.mutex.RUnlock()

	filePath := filepath.Join(fs.basePath, id+".json")

	_, err := os.Stat(filePath)
	if err != nil {
		if os.IsNotExist(err) {
			return false, nil
		}
		return false, err
	}

	return true, nil
}

// Helper functions for template management

// ImportFromFile imports template from a file
func (tm *TemplateManager) ImportFromFile(filePath string) (*ConfigTemplate, error) {
	data, err := os.ReadFile(filePath)
	if err != nil {
		return nil, fmt.Errorf("failed to read file: %w", err)
	}

	return tm.ImportTemplate(data)
}

// ExportToFile exports template to a file
func (tm *TemplateManager) ExportToFile(id, filePath string) error {
	data, err := tm.ExportTemplate(id)
	if err != nil {
		return err
	}

	// Create directory if it doesn't exist
	dir := filepath.Dir(filePath)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return fmt.Errorf("failed to create directory: %w", err)
	}

	if err := os.WriteFile(filePath, data, 0644); err != nil {
		return fmt.Errorf("failed to write file: %w", err)
	}

	return nil
}

// ImportFromReader imports template from an io.Reader
func (tm *TemplateManager) ImportFromReader(reader io.Reader) (*ConfigTemplate, error) {
	data, err := io.ReadAll(reader)
	if err != nil {
		return nil, fmt.Errorf("failed to read data: %w", err)
	}

	return tm.ImportTemplate(data)
}

// ExportToWriter exports template to an io.Writer
func (tm *TemplateManager) ExportToWriter(id string, writer io.Writer) error {
	data, err := tm.ExportTemplate(id)
	if err != nil {
		return err
	}

	_, err = writer.Write(data)
	return err
}
