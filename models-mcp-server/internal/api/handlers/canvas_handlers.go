package handlers

import (
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/oleg121203/models-mcp-server/pkg/canvas"
)

// CanvasHandler handles canvas-related endpoints
type CanvasHandler struct {
	config        *Config
	collaboration *canvas.CollaborationManager
	validator     *canvas.Validator
}

// NewCanvasHandler creates a new canvas handler
func NewCanvasHandler(config *Config) *CanvasHandler {
	return &CanvasHandler{
		config:        config,
		collaboration: canvas.NewCollaborationManager(),
		validator:     canvas.NewValidator(),
	}
}

// GetState returns the current state of a canvas
// GET /api/v1/canvas/:id/state
func (h *CanvasHandler) GetState(c *gin.Context) {
	canvasID := c.Param("id")
	if canvasID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Canvas ID is required"})
		return
	}

	// Get sync manager for the canvas
	syncManager, err := h.collaboration.GetSyncManager(canvasID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Canvas not found"})
		return
	}

	// Get current state
	state := syncManager.GetState()

	c.JSON(http.StatusOK, gin.H{
		"canvas_id": canvasID,
		"state":     state,
		"timestamp": time.Now(),
	})
}

// UpdateState updates the canvas state
// PUT /api/v1/canvas/:id/state
func (h *CanvasHandler) UpdateState(c *gin.Context) {
	canvasID := c.Param("id")
	if canvasID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Canvas ID is required"})
		return
	}

	var newState canvas.CanvasState
	if err := c.ShouldBindJSON(&newState); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid canvas state format"})
		return
	}

	// Validate the new state
	validationResult := h.validator.Validate(&newState)
	if !validationResult.Valid {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":      "Canvas validation failed",
			"validation": validationResult,
		})
		return
	}

	// TODO: Implement state update logic
	c.JSON(http.StatusOK, gin.H{
		"message":   "Canvas state updated successfully",
		"canvas_id": canvasID,
		"timestamp": time.Now(),
	})
}

// ApplyOperations applies a batch of operations to the canvas
// POST /api/v1/canvas/:id/operations
func (h *CanvasHandler) ApplyOperations(c *gin.Context) {
	canvasID := c.Param("id")
	if canvasID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Canvas ID is required"})
		return
	}

	var operations []canvas.CanvasOperation
	if err := c.ShouldBindJSON(&operations); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid operations format"})
		return
	}

	// Get sync manager for the canvas
	syncManager, err := h.collaboration.GetSyncManager(canvasID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Canvas not found"})
		return
	}

	// Apply operations
	var results []map[string]interface{}
	for _, operation := range operations {
		err := syncManager.ApplyOperation(operation)
		result := map[string]interface{}{
			"operation_id": operation.ID,
			"success":      err == nil,
		}
		if err != nil {
			result["error"] = err.Error()
		}
		results = append(results, result)
	}

	c.JSON(http.StatusOK, gin.H{
		"canvas_id": canvasID,
		"results":   results,
		"timestamp": time.Now(),
	})
}

// GetHistory returns the operation history for a canvas
// GET /api/v1/canvas/:id/history
func (h *CanvasHandler) GetHistory(c *gin.Context) {
	canvasID := c.Param("id")
	if canvasID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Canvas ID is required"})
		return
	}

	// Parse query parameters
	limitStr := c.DefaultQuery("limit", "100")
	offsetStr := c.DefaultQuery("offset", "0")
	userID := c.Query("user_id")
	elementID := c.Query("element_id")
	operationType := c.Query("type")

	limit, _ := strconv.Atoi(limitStr)
	offset, _ := strconv.Atoi(offsetStr)

	// TODO: Implement history retrieval logic
	// For now, return mock data
	c.JSON(http.StatusOK, gin.H{
		"canvas_id":   canvasID,
		"operations":  []canvas.CanvasOperation{},
		"total_count": 0,
		"limit":       limit,
		"offset":      offset,
		"filters": gin.H{
			"user_id":    userID,
			"element_id": elementID,
			"type":       operationType,
		},
	})
}

// ValidateCanvas validates a canvas configuration
// POST /api/v1/canvas/:id/validate
func (h *CanvasHandler) ValidateCanvas(c *gin.Context) {
	canvasID := c.Param("id")
	if canvasID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Canvas ID is required"})
		return
	}

	var canvasState canvas.CanvasState
	if err := c.ShouldBindJSON(&canvasState); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid canvas state format"})
		return
	}

	// Validate the canvas
	validationResult := h.validator.Validate(&canvasState)

	c.JSON(http.StatusOK, gin.H{
		"canvas_id":  canvasID,
		"validation": validationResult,
		"timestamp":  time.Now(),
	})
}

// ListTemplates lists available canvas templates
// GET /api/v1/canvas/templates
func (h *CanvasHandler) ListTemplates(c *gin.Context) {
	// TODO: Implement template listing logic
	templates := []map[string]interface{}{
		{
			"id":          "template-1",
			"name":        "Model Comparison Template",
			"description": "Template for comparing different AI models",
			"category":    "evaluation",
			"tags":        []string{"models", "comparison", "evaluation"},
			"created_at":  time.Now().Add(-7 * 24 * time.Hour),
		},
		{
			"id":          "template-2",
			"name":        "Data Pipeline Template",
			"description": "Template for building data processing pipelines",
			"category":    "data",
			"tags":        []string{"data", "pipeline", "processing"},
			"created_at":  time.Now().Add(-14 * 24 * time.Hour),
		},
	}

	c.JSON(http.StatusOK, gin.H{
		"templates": templates,
		"count":     len(templates),
	})
}

// CreateFromTemplate creates a canvas from a template
// POST /api/v1/canvas/templates/:id
func (h *CanvasHandler) CreateFromTemplate(c *gin.Context) {
	templateID := c.Param("id")
	if templateID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Template ID is required"})
		return
	}

	var request struct {
		Name        string                 `json:"name" binding:"required"`
		Description string                 `json:"description"`
		ProjectID   string                 `json:"project_id,omitempty"`
		Metadata    map[string]interface{} `json:"metadata"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// TODO: Implement canvas creation from template logic
	canvas := map[string]interface{}{
		"id":          "canvas-" + strconv.FormatInt(time.Now().Unix(), 10),
		"name":        request.Name,
		"description": request.Description,
		"template_id": templateID,
		"project_id":  request.ProjectID,
		"created_at":  time.Now(),
		"updated_at":  time.Now(),
		"metadata":    request.Metadata,
		"elements":    []map[string]interface{}{},
		"connections": []map[string]interface{}{},
	}

	c.JSON(http.StatusCreated, canvas)
}

// SaveAsTemplate saves a canvas as a template
// POST /api/v1/canvas/:id/template
func (h *CanvasHandler) SaveAsTemplate(c *gin.Context) {
	canvasID := c.Param("id")
	if canvasID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Canvas ID is required"})
		return
	}

	var request struct {
		Name        string   `json:"name" binding:"required"`
		Description string   `json:"description"`
		Category    string   `json:"category"`
		Tags        []string `json:"tags"`
		Public      bool     `json:"public"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// TODO: Implement save as template logic
	template := map[string]interface{}{
		"id":          "template-" + strconv.FormatInt(time.Now().Unix(), 10),
		"name":        request.Name,
		"description": request.Description,
		"category":    request.Category,
		"tags":        request.Tags,
		"public":      request.Public,
		"canvas_id":   canvasID,
		"created_at":  time.Now(),
		"owner_id":    c.GetString("user_id"), // From JWT middleware
	}

	c.JSON(http.StatusCreated, template)
}

// ExportCanvas exports a canvas configuration
// GET /api/v1/canvas/:id/export
func (h *CanvasHandler) ExportCanvas(c *gin.Context) {
	canvasID := c.Param("id")
	if canvasID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Canvas ID is required"})
		return
	}

	format := c.DefaultQuery("format", "json")

	// TODO: Implement canvas export logic
	exportData := map[string]interface{}{
		"version":     "1.0",
		"canvas_id":   canvasID,
		"exported_at": time.Now(),
		"format":      format,
		"data": map[string]interface{}{
			"elements":    []map[string]interface{}{},
			"connections": []map[string]interface{}{},
			"metadata":    map[string]interface{}{},
		},
	}

	switch format {
	case "yaml":
		c.Header("Content-Type", "application/x-yaml")
		c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=canvas-%s.yaml", canvasID))
	case "xml":
		c.Header("Content-Type", "application/xml")
		c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=canvas-%s.xml", canvasID))
	default:
		c.Header("Content-Type", "application/json")
		c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=canvas-%s.json", canvasID))
	}

	c.JSON(http.StatusOK, exportData)
}

// ImportCanvas imports a canvas configuration
// POST /api/v1/canvas/import
func (h *CanvasHandler) ImportCanvas(c *gin.Context) {
	var request struct {
		Data      map[string]interface{} `json:"data" binding:"required"`
		Name      string                 `json:"name"`
		ProjectID string                 `json:"project_id,omitempty"`
		Overwrite bool                   `json:"overwrite"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// TODO: Implement canvas import logic
	canvas := map[string]interface{}{
		"id":          "canvas-" + strconv.FormatInt(time.Now().Unix(), 10),
		"name":        request.Name,
		"project_id":  request.ProjectID,
		"imported_at": time.Now(),
		"created_at":  time.Now(),
		"updated_at":  time.Now(),
		"data":        request.Data,
	}

	c.JSON(http.StatusCreated, canvas)
}

// GenerateCode generates code from a canvas
// POST /api/v1/canvas/:id/generate
func (h *CanvasHandler) GenerateCode(c *gin.Context) {
	canvasID := c.Param("id")
	if canvasID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Canvas ID is required"})
		return
	}

	var request struct {
		Language  string                 `json:"language" binding:"required"` // "python", "javascript", "go"
		Framework string                 `json:"framework,omitempty"`         // "pytorch", "tensorflow", "react"
		Target    string                 `json:"target,omitempty"`            // "training", "inference", "api"
		Options   map[string]interface{} `json:"options"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// TODO: Implement code generation logic
	generatedCode := map[string]interface{}{
		"canvas_id":    canvasID,
		"language":     request.Language,
		"framework":    request.Framework,
		"target":       request.Target,
		"generated_at": time.Now(),
		"files": []map[string]interface{}{
			{
				"path":    "main.py",
				"content": "# Generated code from canvas\nprint('Hello from canvas!')",
				"type":    "source",
			},
			{
				"path":    "requirements.txt",
				"content": "# Dependencies\nnumpy>=1.21.0\npandas>=1.3.0",
				"type":    "dependency",
			},
		},
		"instructions": "Run `pip install -r requirements.txt` then `python main.py`",
	}

	c.JSON(http.StatusOK, generatedCode)
}

// ProjectsHandler handles project-related endpoints
type ProjectsHandler struct {
	config *Config
}

// NewProjectsHandler creates a new projects handler
func NewProjectsHandler(config *Config) *ProjectsHandler {
	return &ProjectsHandler{config: config}
}

// List returns a list of canvas projects
// GET /api/v1/projects
func (h *ProjectsHandler) List(c *gin.Context) {
	// Parse query parameters
	page := c.DefaultQuery("page", "1")
	limit := c.DefaultQuery("limit", "20")
	search := c.Query("search")
	canvasType := c.Query("type")

	pageNum, _ := strconv.Atoi(page)
	limitNum, _ := strconv.Atoi(limit)

	// TODO: Implement project listing logic
	projects := []map[string]interface{}{
		{
			"id":          "project-1",
			"name":        "Model Comparison Dashboard",
			"description": "Compare performance of different AI models",
			"type":        "model_comparison",
			"canvas_id":   "canvas-1",
			"created_at":  time.Now().Add(-24 * time.Hour),
			"updated_at":  time.Now().Add(-2 * time.Hour),
			"owner_id":    "user-1",
			"public":      true,
		},
		{
			"id":          "project-2",
			"name":        "Image Analysis Pipeline",
			"description": "Multi-step image processing and analysis",
			"type":        "pipeline_builder",
			"canvas_id":   "canvas-2",
			"created_at":  time.Now().Add(-48 * time.Hour),
			"updated_at":  time.Now().Add(-1 * time.Hour),
			"owner_id":    "user-2",
			"public":      false,
		},
	}

	// Apply filters (mock implementation)
	var filteredProjects []map[string]interface{}
	for _, project := range projects {
		if search != "" {
			name := project["name"].(string)
			description := project["description"].(string)
			if !contains(name, search) && !contains(description, search) {
				continue
			}
		}

		if canvasType != "" && project["type"] != canvasType {
			continue
		}

		filteredProjects = append(filteredProjects, project)
	}

	// Apply pagination
	start := (pageNum - 1) * limitNum
	end := start + limitNum
	if start > len(filteredProjects) {
		start = len(filteredProjects)
	}
	if end > len(filteredProjects) {
		end = len(filteredProjects)
	}

	paginatedProjects := filteredProjects[start:end]

	c.JSON(http.StatusOK, gin.H{
		"projects":    paginatedProjects,
		"total_count": len(filteredProjects),
		"page":        pageNum,
		"limit":       limitNum,
		"has_more":    end < len(filteredProjects),
	})
}

// Get returns details of a specific project
// GET /api/v1/projects/:id
func (h *ProjectsHandler) Get(c *gin.Context) {
	projectID := c.Param("id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Project ID is required"})
		return
	}

	// TODO: Implement project retrieval logic
	project := map[string]interface{}{
		"id":          projectID,
		"name":        "Model Comparison Dashboard",
		"description": "Compare performance of different AI models",
		"type":        "model_comparison",
		"canvas_id":   "canvas-1",
		"created_at":  time.Now().Add(-24 * time.Hour),
		"updated_at":  time.Now().Add(-2 * time.Hour),
		"owner_id":    "user-1",
		"public":      true,
		"metadata": map[string]interface{}{
			"tags":       []string{"ai", "comparison", "metrics"},
			"category":   "evaluation",
			"difficulty": "intermediate",
		},
		"canvas": map[string]interface{}{
			"elements":    5,
			"connections": 8,
			"type":        "model_comparison",
		},
	}

	c.JSON(http.StatusOK, project)
}

// Create creates a new project
// POST /api/v1/projects
func (h *ProjectsHandler) Create(c *gin.Context) {
	var request struct {
		Name        string                 `json:"name" binding:"required"`
		Description string                 `json:"description"`
		Type        string                 `json:"type" binding:"required"`
		Public      bool                   `json:"public"`
		Metadata    map[string]interface{} `json:"metadata"`
		Template    string                 `json:"template,omitempty"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// TODO: Implement project creation logic
	project := map[string]interface{}{
		"id":          "project-" + strconv.FormatInt(time.Now().Unix(), 10),
		"name":        request.Name,
		"description": request.Description,
		"type":        request.Type,
		"canvas_id":   "canvas-" + strconv.FormatInt(time.Now().Unix(), 10),
		"created_at":  time.Now(),
		"updated_at":  time.Now(),
		"owner_id":    c.GetString("user_id"), // From JWT middleware
		"public":      request.Public,
		"metadata":    request.Metadata,
	}

	c.JSON(http.StatusCreated, project)
}

// Update updates an existing project
// PUT /api/v1/projects/:id
func (h *ProjectsHandler) Update(c *gin.Context) {
	projectID := c.Param("id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Project ID is required"})
		return
	}

	var request struct {
		Name        string                 `json:"name"`
		Description string                 `json:"description"`
		Public      bool                   `json:"public"`
		Metadata    map[string]interface{} `json:"metadata"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// TODO: Implement project update logic
	project := map[string]interface{}{
		"id":          projectID,
		"name":        request.Name,
		"description": request.Description,
		"updated_at":  time.Now(),
		"public":      request.Public,
		"metadata":    request.Metadata,
	}

	c.JSON(http.StatusOK, project)
}

// Delete deletes a project
// DELETE /api/v1/projects/:id
func (h *ProjectsHandler) Delete(c *gin.Context) {
	projectID := c.Param("id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Project ID is required"})
		return
	}

	// TODO: Implement project deletion logic
	c.JSON(http.StatusOK, gin.H{
		"message":    "Project deleted successfully",
		"project_id": projectID,
		"timestamp":  time.Now(),
	})
}

// GetCanvas returns project canvas
// GET /api/v1/projects/:id/canvas
func (h *ProjectsHandler) GetCanvas(c *gin.Context) {
	projectID := c.Param("id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Project ID is required"})
		return
	}

	// TODO: Implement project canvas retrieval logic
	canvas := map[string]interface{}{
		"id":         "canvas-1",
		"project_id": projectID,
		"name":       "Model Comparison Canvas",
		"type":       "model_comparison",
		"elements": []map[string]interface{}{
			{
				"id":       "elem-1",
				"type":     "model_input",
				"position": map[string]float64{"x": 100, "y": 100},
				"size":     map[string]float64{"width": 200, "height": 150},
				"metadata": map[string]interface{}{"model": "gpt-4"},
			},
			{
				"id":       "elem-2",
				"type":     "evaluation_metric",
				"position": map[string]float64{"x": 400, "y": 100},
				"size":     map[string]float64{"width": 180, "height": 120},
				"metadata": map[string]interface{}{"metric": "accuracy"},
			},
		},
		"connections": []map[string]interface{}{
			{
				"id":     "conn-1",
				"source": "elem-1",
				"target": "elem-2",
				"type":   "data_flow",
			},
		},
		"created_at": time.Now().Add(-24 * time.Hour),
		"updated_at": time.Now().Add(-1 * time.Hour),
	}

	c.JSON(http.StatusOK, canvas)
}

// CreateCanvas creates a canvas for project
// POST /api/v1/projects/:id/canvas
func (h *ProjectsHandler) CreateCanvas(c *gin.Context) {
	projectID := c.Param("id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Project ID is required"})
		return
	}

	var request struct {
		Name     string                 `json:"name" binding:"required"`
		Type     string                 `json:"type" binding:"required"`
		Template string                 `json:"template,omitempty"`
		Metadata map[string]interface{} `json:"metadata"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// TODO: Implement canvas creation logic
	canvas := map[string]interface{}{
		"id":          "canvas-" + strconv.FormatInt(time.Now().Unix(), 10),
		"project_id":  projectID,
		"name":        request.Name,
		"type":        request.Type,
		"elements":    []map[string]interface{}{},
		"connections": []map[string]interface{}{},
		"created_at":  time.Now(),
		"updated_at":  time.Now(),
		"metadata":    request.Metadata,
	}

	c.JSON(http.StatusCreated, canvas)
}

// UpdateCanvas updates project canvas
// PUT /api/v1/projects/:id/canvas
func (h *ProjectsHandler) UpdateCanvas(c *gin.Context) {
	projectID := c.Param("id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Project ID is required"})
		return
	}

	var request struct {
		Name        string                   `json:"name"`
		Elements    []map[string]interface{} `json:"elements"`
		Connections []map[string]interface{} `json:"connections"`
		Metadata    map[string]interface{}   `json:"metadata"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// TODO: Implement canvas update logic
	canvas := map[string]interface{}{
		"id":          "canvas-1",
		"project_id":  projectID,
		"name":        request.Name,
		"elements":    request.Elements,
		"connections": request.Connections,
		"updated_at":  time.Now(),
		"metadata":    request.Metadata,
	}

	c.JSON(http.StatusOK, canvas)
}

// Share shares a project
// POST /api/v1/projects/:id/share
func (h *ProjectsHandler) Share(c *gin.Context) {
	projectID := c.Param("id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Project ID is required"})
		return
	}

	var request struct {
		UserIDs     []string   `json:"user_ids"`
		Email       string     `json:"email"`
		Permissions string     `json:"permissions"` // "read", "write", "admin"
		ExpiresAt   *time.Time `json:"expires_at,omitempty"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// TODO: Implement project sharing logic
	share := map[string]interface{}{
		"share_id":    "share-" + strconv.FormatInt(time.Now().Unix(), 10),
		"project_id":  projectID,
		"user_ids":    request.UserIDs,
		"email":       request.Email,
		"permissions": request.Permissions,
		"expires_at":  request.ExpiresAt,
		"created_at":  time.Now(),
		"share_url":   fmt.Sprintf("https://models.ai/projects/%s/shared/%s", projectID, "share-token"),
	}

	c.JSON(http.StatusOK, share)
}

// Fork forks a project
// POST /api/v1/projects/:id/fork
func (h *ProjectsHandler) Fork(c *gin.Context) {
	projectID := c.Param("id")
	if projectID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Project ID is required"})
		return
	}

	var request struct {
		Name        string                 `json:"name"`
		Description string                 `json:"description"`
		Public      bool                   `json:"public"`
		Metadata    map[string]interface{} `json:"metadata"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// TODO: Implement project forking logic
	forkedProject := map[string]interface{}{
		"id":          "project-" + strconv.FormatInt(time.Now().Unix(), 10),
		"name":        request.Name,
		"description": request.Description,
		"type":        "model_comparison", // Copy from original
		"canvas_id":   "canvas-" + strconv.FormatInt(time.Now().Unix(), 10),
		"original_id": projectID,
		"fork_count":  0,
		"created_at":  time.Now(),
		"updated_at":  time.Now(),
		"owner_id":    c.GetString("user_id"), // From JWT middleware
		"public":      request.Public,
		"metadata":    request.Metadata,
		"forked_from": map[string]interface{}{
			"project_id": projectID,
			"owner_id":   "original-owner-id",
			"name":       "Original Project Name",
		},
	}

	c.JSON(http.StatusCreated, forkedProject)
}

// CollaborationHandler handles collaboration-related endpoints
type CollaborationHandler struct {
	config        *Config
	collaboration *canvas.CollaborationManager
}

// NewCollaborationHandler creates a new collaboration handler
func NewCollaborationHandler(config *Config) *CollaborationHandler {
	return &CollaborationHandler{
		config:        config,
		collaboration: canvas.NewCollaborationManager(),
	}
}

// Join allows a user to join a collaboration session
// POST /api/v1/collaboration/join
func (h *CollaborationHandler) Join(c *gin.Context) {
	var request struct {
		CanvasID string `json:"canvas_id" binding:"required"`
		UserName string `json:"user_name" binding:"required"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID := c.GetString("user_id") // From JWT middleware
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User authentication required"})
		return
	}

	// Join collaboration session
	participant, err := h.collaboration.JoinSession(request.CanvasID, userID, request.UserName)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":     "Joined collaboration session successfully",
		"canvas_id":   request.CanvasID,
		"participant": participant,
		"timestamp":   time.Now(),
	})
}

// Leave allows a user to leave a collaboration session
// POST /api/v1/collaboration/leave
func (h *CollaborationHandler) Leave(c *gin.Context) {
	var request struct {
		CanvasID string `json:"canvas_id" binding:"required"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID := c.GetString("user_id") // From JWT middleware
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User authentication required"})
		return
	}

	// Leave collaboration session
	err := h.collaboration.LeaveSession(request.CanvasID, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":   "Left collaboration session successfully",
		"canvas_id": request.CanvasID,
		"timestamp": time.Now(),
	})
}

// GetParticipants returns active participants in a collaboration session
// GET /api/v1/collaboration/:canvas_id/participants
func (h *CollaborationHandler) GetParticipants(c *gin.Context) {
	canvasID := c.Param("canvas_id")
	if canvasID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Canvas ID is required"})
		return
	}

	participants, err := h.collaboration.GetActiveParticipants(canvasID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Collaboration session not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"canvas_id":    canvasID,
		"participants": participants,
		"count":        len(participants),
		"timestamp":    time.Now(),
	})
}

// UpdateCursor updates a user's cursor position
// POST /api/v1/collaboration/:canvas_id/cursor
func (h *CollaborationHandler) UpdateCursor(c *gin.Context) {
	canvasID := c.Param("canvas_id")
	if canvasID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Canvas ID is required"})
		return
	}

	var request struct {
		Position canvas.Position `json:"position" binding:"required"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID := c.GetString("user_id")     // From JWT middleware
	userName := c.GetString("user_name") // From JWT middleware

	err := h.collaboration.HandleCursorUpdate(canvasID, userID, userName, request.Position)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":   "Cursor position updated",
		"canvas_id": canvasID,
		"position":  request.Position,
		"timestamp": time.Now(),
	})
}

// UpdateSelection updates a user's selection
// POST /api/v1/collaboration/:canvas_id/selection
func (h *CollaborationHandler) UpdateSelection(c *gin.Context) {
	canvasID := c.Param("canvas_id")
	if canvasID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Canvas ID is required"})
		return
	}

	var request struct {
		Selection []string `json:"selection" binding:"required"`
	}

	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID := c.GetString("user_id")     // From JWT middleware
	userName := c.GetString("user_name") // From JWT middleware

	err := h.collaboration.HandleSelectionUpdate(canvasID, userID, userName, request.Selection)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":   "Selection updated",
		"canvas_id": canvasID,
		"selection": request.Selection,
		"timestamp": time.Now(),
	})
}

// LockElement locks an element for exclusive editing
// POST /api/v1/collaboration/:canvas_id/lock/:element_id
func (h *CollaborationHandler) LockElement(c *gin.Context) {
	canvasID := c.Param("canvas_id")
	elementID := c.Param("element_id")

	if canvasID == "" || elementID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Canvas ID and Element ID are required"})
		return
	}

	userID := c.GetString("user_id") // From JWT middleware

	lockManager, err := h.collaboration.GetLockManager(canvasID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Canvas not found"})
		return
	}

	lock, err := lockManager.AcquireLock(elementID, userID, "exclusive")
	if err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":    "Element locked successfully",
		"canvas_id":  canvasID,
		"element_id": elementID,
		"lock":       lock,
		"timestamp":  time.Now(),
	})
}

// UnlockElement unlocks an element
// DELETE /api/v1/collaboration/:canvas_id/lock/:element_id
func (h *CollaborationHandler) UnlockElement(c *gin.Context) {
	canvasID := c.Param("canvas_id")
	elementID := c.Param("element_id")

	if canvasID == "" || elementID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Canvas ID and Element ID are required"})
		return
	}

	userID := c.GetString("user_id") // From JWT middleware

	lockManager, err := h.collaboration.GetLockManager(canvasID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Canvas not found"})
		return
	}

	err = lockManager.ReleaseLock(elementID, userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message":    "Element unlocked successfully",
		"canvas_id":  canvasID,
		"element_id": elementID,
		"timestamp":  time.Now(),
	})
}

// Helper functions

func contains(str, substr string) bool {
	return len(str) >= len(substr) && (str == substr ||
		len(str) > len(substr) && (str[:len(substr)] == substr ||
			str[len(str)-len(substr):] == substr ||
			strings.Contains(str, substr)))
}
