package handlers

import (
	"github.com/oleg121203/models-mcp-server/pkg/cache"
	"github.com/oleg121203/models-mcp-server/pkg/vectordb"
)

// Handlers contains all API handlers
type Handlers struct {
	Health        *HealthHandler
	Models        *ModelsHandler
	Ratings       *RatingsHandler
	Configurations *ConfigurationsHandler
	Multimodal    *MultimodalHandler
	Canvas        *CanvasHandler
	Projects      *ProjectsHandler
	Collaboration *CollaborationHandler
	Search        *SearchHandler
	Analytics     *AnalyticsHandler
	WebSocket     *WebSocketHandler
	Admin         *AdminHandler
}

// Config holds the configuration for handlers
type Config struct {
	JWTSecret    string
	Cache        *cache.MultiLayerCache
	VectorClient vectordb.VectorDBClient
}

// NewHandlers creates a new handlers instance
func NewHandlers(config *Config) *Handlers {
	return &Handlers{
		Health:        NewHealthHandler(config),
		Models:        NewModelsHandler(config),
		Ratings:       NewRatingsHandler(config),
		Configurations: NewConfigurationsHandler(config),
		Multimodal:    NewMultimodalHandler(config),
		Canvas:        NewCanvasHandler(config),
		Projects:      NewProjectsHandler(config),
		Collaboration: NewCollaborationHandler(config),
		Search:        NewSearchHandler(config),
		Analytics:     NewAnalyticsHandler(config),
		WebSocket:     NewWebSocketHandler(config),
		Admin:         NewAdminHandler(config),
	}
}
