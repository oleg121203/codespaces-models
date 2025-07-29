package canvas

import (
	"encoding/json"
	"time"
)

// CanvasState represents the complete state of a canvas
type CanvasState struct {
	ID          string                 `json:"id"`
	Name        string                 `json:"name"`
	Description string                 `json:"description"`
	Type        CanvasType             `json:"type"`
	Elements    []CanvasElement        `json:"elements"`
	Connections []CanvasConnection     `json:"connections"`
	Metadata    map[string]interface{} `json:"metadata"`
	CreatedAt   time.Time              `json:"created_at"`
	UpdatedAt   time.Time              `json:"updated_at"`
	Version     int                    `json:"version"`
	OwnerID     string                 `json:"owner_id"`
	Permissions CanvasPermissions      `json:"permissions"`
}

// CanvasType defines the type of canvas
type CanvasType string

const (
	CanvasTypeModelDevelopment CanvasType = "model_development"
	CanvasTypeFullEnvironment  CanvasType = "full_environment"
	CanvasTypePipelineBuilder  CanvasType = "pipeline_builder"
	CanvasTypeComparison       CanvasType = "model_comparison"
	CanvasTypeDashboard        CanvasType = "rating_dashboard"
)

// CanvasElement represents an element on the canvas
type CanvasElement struct {
	ID         string                 `json:"id"`
	Type       ElementType            `json:"type"`
	Position   Position               `json:"position"`
	Size       Size                   `json:"size"`
	Properties map[string]interface{} `json:"properties"`
	Config     ElementConfig          `json:"config"`
	Style      ElementStyle           `json:"style"`
	Locked     bool                   `json:"locked"`
	LockedBy   string                 `json:"locked_by,omitempty"`
}

// ElementType defines the type of canvas element
type ElementType string

const (
	ElementTypeModel         ElementType = "model"
	ElementTypePipeline      ElementType = "pipeline"
	ElementTypeDataSource    ElementType = "data_source"
	ElementTypeTransform     ElementType = "transform"
	ElementTypeValidator     ElementType = "validator"
	ElementTypeOutput        ElementType = "output"
	ElementTypeNote          ElementType = "note"
	ElementTypeGroup         ElementType = "group"
	ElementTypeRatingWidget  ElementType = "rating_widget"
	ElementTypeMetricsWidget ElementType = "metrics_widget"
	ElementTypeCostWidget    ElementType = "cost_widget"
)

// Position represents the position of an element on the canvas
type Position struct {
	X float64 `json:"x"`
	Y float64 `json:"y"`
}

// Size represents the size of an element
type Size struct {
	Width  float64 `json:"width"`
	Height float64 `json:"height"`
}

// ElementConfig holds configuration specific to element type
type ElementConfig struct {
	ModelID      string                 `json:"model_id,omitempty"`
	PipelineID   string                 `json:"pipeline_id,omitempty"`
	Parameters   map[string]interface{} `json:"parameters,omitempty"`
	InputSchema  interface{}            `json:"input_schema,omitempty"`
	OutputSchema interface{}            `json:"output_schema,omitempty"`
}

// ElementStyle defines the visual style of an element
type ElementStyle struct {
	BackgroundColor string `json:"background_color"`
	BorderColor     string `json:"border_color"`
	TextColor       string `json:"text_color"`
	BorderWidth     int    `json:"border_width"`
	BorderRadius    int    `json:"border_radius"`
}

// CanvasConnection represents a connection between two elements
type CanvasConnection struct {
	ID       string           `json:"id"`
	SourceID string           `json:"source_id"`
	TargetID string           `json:"target_id"`
	Type     ConnectionType   `json:"type"`
	Style    ConnectionStyle  `json:"style"`
	Config   ConnectionConfig `json:"config"`
}

// ConnectionType defines the type of connection
type ConnectionType string

const (
	ConnectionTypeDataFlow   ConnectionType = "data_flow"
	ConnectionTypeDependency ConnectionType = "dependency"
	ConnectionTypeReference  ConnectionType = "reference"
	ConnectionTypeComparison ConnectionType = "comparison"
)

// ConnectionStyle defines the visual style of a connection
type ConnectionStyle struct {
	Color     string `json:"color"`
	Width     int    `json:"width"`
	Style     string `json:"style"` // solid, dashed, dotted
	ArrowType string `json:"arrow_type"`
	Animated  bool   `json:"animated"`
}

// ConnectionConfig holds connection-specific configuration
type ConnectionConfig struct {
	DataType    string                 `json:"data_type,omitempty"`
	Validation  bool                   `json:"validation"`
	Transform   map[string]interface{} `json:"transform,omitempty"`
	Conditional bool                   `json:"conditional"`
	Condition   string                 `json:"condition,omitempty"`
}

// CanvasPermissions defines who can access and modify the canvas
type CanvasPermissions struct {
	Public  bool     `json:"public"`
	Viewers []string `json:"viewers"`
	Editors []string `json:"editors"`
	Admins  []string `json:"admins"`
}

// CanvasOperation represents an operation performed on the canvas
type CanvasOperation struct {
	ID        string                 `json:"id"`
	Type      OperationType          `json:"type"`
	Timestamp time.Time              `json:"timestamp"`
	UserID    string                 `json:"user_id"`
	Target    string                 `json:"target"` // element or connection ID
	Data      map[string]interface{} `json:"data"`
	Metadata  map[string]interface{} `json:"metadata"`
}

// OperationType defines the type of canvas operation
type OperationType string

const (
	OperationTypeCreate     OperationType = "create"
	OperationTypeUpdate     OperationType = "update"
	OperationTypeDelete     OperationType = "delete"
	OperationTypeMove       OperationType = "move"
	OperationTypeResize     OperationType = "resize"
	OperationTypeConnect    OperationType = "connect"
	OperationTypeDisconnect OperationType = "disconnect"
	OperationTypeLock       OperationType = "lock"
	OperationTypeUnlock     OperationType = "unlock"
)

// CanvasTemplate represents a reusable canvas template
type CanvasTemplate struct {
	ID          string                 `json:"id"`
	Name        string                 `json:"name"`
	Description string                 `json:"description"`
	Category    string                 `json:"category"`
	Type        CanvasType             `json:"type"`
	Template    CanvasState            `json:"template"`
	Tags        []string               `json:"tags"`
	Author      string                 `json:"author"`
	Version     string                 `json:"version"`
	CreatedAt   time.Time              `json:"created_at"`
	UpdatedAt   time.Time              `json:"updated_at"`
	Downloads   int                    `json:"downloads"`
	Rating      float64                `json:"rating"`
	Public      bool                   `json:"public"`
	Metadata    map[string]interface{} `json:"metadata"`
}

// CollaborationSession represents an active collaboration session
type CollaborationSession struct {
	ID           string                     `json:"id"`
	CanvasID     string                     `json:"canvas_id"`
	Participants []CollaborationParticipant `json:"participants"`
	CreatedAt    time.Time                  `json:"created_at"`
	LastActivity time.Time                  `json:"last_activity"`
	Settings     CollaborationSettings      `json:"settings"`
}

// CollaborationParticipant represents a user in a collaboration session
type CollaborationParticipant struct {
	UserID    string    `json:"user_id"`
	UserName  string    `json:"user_name"`
	Role      string    `json:"role"` // viewer, editor, admin
	JoinedAt  time.Time `json:"joined_at"`
	LastSeen  time.Time `json:"last_seen"`
	CursorPos *Position `json:"cursor_pos,omitempty"`
	Selection []string  `json:"selection,omitempty"` // selected element IDs
	Color     string    `json:"color"`               // user's cursor/selection color
	Online    bool      `json:"online"`
}

// CollaborationSettings defines settings for the collaboration session
type CollaborationSettings struct {
	AllowAnonymous     bool   `json:"allow_anonymous"`
	MaxParticipants    int    `json:"max_participants"`
	RequireApproval    bool   `json:"require_approval"`
	LockTimeout        int    `json:"lock_timeout"`        // seconds
	ConflictResolution string `json:"conflict_resolution"` // "last_writer_wins", "operational_transform"
}

// CanvasExport represents an exported canvas configuration
type CanvasExport struct {
	Version      string                 `json:"version"`
	ExportedAt   time.Time              `json:"exported_at"`
	ExportedBy   string                 `json:"exported_by"`
	Canvas       CanvasState            `json:"canvas"`
	Dependencies []string               `json:"dependencies"`
	Metadata     map[string]interface{} `json:"metadata"`
}

// CanvasImportRequest represents a request to import a canvas
type CanvasImportRequest struct {
	Name        string                 `json:"name"`
	Description string                 `json:"description"`
	OverwriteID string                 `json:"overwrite_id,omitempty"`
	Config      CanvasExport           `json:"config"`
	Options     map[string]interface{} `json:"options"`
}

// CanvasValidationResult represents the result of canvas validation
type CanvasValidationResult struct {
	Valid    bool                    `json:"valid"`
	Errors   []CanvasValidationError `json:"errors"`
	Warnings []CanvasValidationError `json:"warnings"`
	Summary  CanvasValidationSummary `json:"summary"`
}

// CanvasValidationError represents a validation error or warning
type CanvasValidationError struct {
	Code       string                 `json:"code"`
	Message    string                 `json:"message"`
	ElementID  string                 `json:"element_id,omitempty"`
	Severity   string                 `json:"severity"` // error, warning, info
	Suggestion string                 `json:"suggestion,omitempty"`
	Metadata   map[string]interface{} `json:"metadata,omitempty"`
}

// CanvasValidationSummary provides a summary of validation results
type CanvasValidationSummary struct {
	TotalElements    int `json:"total_elements"`
	ValidElements    int `json:"valid_elements"`
	ErrorCount       int `json:"error_count"`
	WarningCount     int `json:"warning_count"`
	TotalConnections int `json:"total_connections"`
	ValidConnections int `json:"valid_connections"`
}

// CanvasCodeGeneration represents code generation from canvas
type CanvasCodeGeneration struct {
	Language     string                 `json:"language"`
	Framework    string                 `json:"framework,omitempty"`
	Code         string                 `json:"code"`
	Files        map[string]string      `json:"files"` // filename -> content
	Dependencies []string               `json:"dependencies"`
	Instructions string                 `json:"instructions"`
	Metadata     map[string]interface{} `json:"metadata"`
}

// WebSocketMessage represents a real-time WebSocket message
type WebSocketMessage struct {
	Type      string                 `json:"type"`
	CanvasID  string                 `json:"canvas_id"`
	UserID    string                 `json:"user_id"`
	Operation *CanvasOperation       `json:"operation,omitempty"`
	Data      map[string]interface{} `json:"data"`
	Timestamp time.Time              `json:"timestamp"`
}

// Utility methods

// ToJSON converts canvas state to JSON
func (cs *CanvasState) ToJSON() ([]byte, error) {
	return json.Marshal(cs)
}

// FromJSON creates canvas state from JSON
func (cs *CanvasState) FromJSON(data []byte) error {
	return json.Unmarshal(data, cs)
}

// Clone creates a deep copy of the canvas state
func (cs *CanvasState) Clone() *CanvasState {
	data, _ := cs.ToJSON()
	clone := &CanvasState{}
	clone.FromJSON(data)
	return clone
}

// GetElement finds an element by ID
func (cs *CanvasState) GetElement(id string) *CanvasElement {
	for i := range cs.Elements {
		if cs.Elements[i].ID == id {
			return &cs.Elements[i]
		}
	}
	return nil
}

// GetConnection finds a connection by ID
func (cs *CanvasState) GetConnection(id string) *CanvasConnection {
	for i := range cs.Connections {
		if cs.Connections[i].ID == id {
			return &cs.Connections[i]
		}
	}
	return nil
}

// AddElement adds a new element to the canvas
func (cs *CanvasState) AddElement(element CanvasElement) {
	cs.Elements = append(cs.Elements, element)
	cs.Version++
	cs.UpdatedAt = time.Now()
}

// RemoveElement removes an element from the canvas
func (cs *CanvasState) RemoveElement(id string) bool {
	for i, element := range cs.Elements {
		if element.ID == id {
			cs.Elements = append(cs.Elements[:i], cs.Elements[i+1:]...)
			cs.Version++
			cs.UpdatedAt = time.Now()
			return true
		}
	}
	return false
}

// AddConnection adds a new connection to the canvas
func (cs *CanvasState) AddConnection(connection CanvasConnection) {
	cs.Connections = append(cs.Connections, connection)
	cs.Version++
	cs.UpdatedAt = time.Now()
}

// RemoveConnection removes a connection from the canvas
func (cs *CanvasState) RemoveConnection(id string) bool {
	for i, connection := range cs.Connections {
		if connection.ID == id {
			cs.Connections = append(cs.Connections[:i], cs.Connections[i+1:]...)
			cs.Version++
			cs.UpdatedAt = time.Now()
			return true
		}
	}
	return false
}

// HasPermission checks if a user has a specific permission
func (cp *CanvasPermissions) HasPermission(userID string, permission string) bool {
	if cp.Public && (permission == "view" || permission == "read") {
		return true
	}

	for _, admin := range cp.Admins {
		if admin == userID {
			return true // admins have all permissions
		}
	}

	if permission == "edit" || permission == "write" {
		for _, editor := range cp.Editors {
			if editor == userID {
				return true
			}
		}
	}

	if permission == "view" || permission == "read" {
		for _, viewer := range cp.Viewers {
			if viewer == userID {
				return true
			}
		}
	}

	return false
}
