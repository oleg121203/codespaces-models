package routes

import (
	"github.com/gin-gonic/gin"
	"github.com/oleg121203/models-mcp-server/internal/api/handlers"
)

// SetupModelsRoutes configures model-related routes
func SetupModelsRoutes(group *gin.RouterGroup, handler *handlers.ModelsHandler) {
	group.GET("", handler.List)
	group.GET("/:id", handler.Get)
	group.POST("/inference", handler.Inference)
	group.POST("/test", handler.TestConnection)
}

// SetupRatingsRoutes configures rating-related routes
func SetupRatingsRoutes(group *gin.RouterGroup, handler *handlers.RatingsHandler) {
	group.GET("", handler.List)
}

// SetupConfigurationRoutes configures configuration-related routes
func SetupConfigurationRoutes(group *gin.RouterGroup, handler *handlers.ConfigurationsHandler) {
	group.GET("", handler.List)
}

// SetupMultimodalRoutes configures multimodal system routes
func SetupMultimodalRoutes(group *gin.RouterGroup, handler *handlers.MultimodalHandler) {
	group.GET("", handler.List)
}

// SetupCanvasRoutes configures canvas-related routes
func SetupCanvasRoutes(group *gin.RouterGroup, handler *handlers.CanvasHandler) {
	// Canvas State Management
	group.GET("/:id/state", handler.GetState)
	group.PUT("/:id/state", handler.UpdateState)
	group.POST("/:id/operations", handler.ApplyOperations)
	group.GET("/:id/history", handler.GetHistory)
	group.POST("/:id/validate", handler.ValidateCanvas)

	// Canvas Templates
	group.GET("/templates", handler.ListTemplates)
	group.POST("/:id/from-template", handler.CreateFromTemplate)
	group.POST("/:id/save-template", handler.SaveAsTemplate)

	// Canvas Export/Import
	group.GET("/:id/export", handler.ExportCanvas)
	group.POST("/import", handler.ImportCanvas)
	group.GET("/:id/code", handler.GenerateCode)
}

// SetupProjectRoutes configures project-related routes
func SetupProjectRoutes(group *gin.RouterGroup, handler *handlers.ProjectsHandler) {
	// Project CRUD
	group.GET("", handler.List)
	group.GET("/:id", handler.Get)
	group.POST("", handler.Create)
	group.PUT("/:id", handler.Update)
	group.DELETE("/:id", handler.Delete)

	// Project Canvas Management
	group.GET("/:id/canvas", handler.GetCanvas)
	group.POST("/:id/canvas", handler.CreateCanvas)
	group.PUT("/:id/canvas", handler.UpdateCanvas)

	// Project Sharing
	group.POST("/:id/share", handler.Share)
	group.POST("/:id/fork", handler.Fork)
}

// SetupSearchRoutes configures search routes
func SetupSearchRoutes(group *gin.RouterGroup, handler *handlers.SearchHandler) {
	group.POST("", handler.Search)
}

// SetupAnalyticsRoutes configures analytics routes
func SetupAnalyticsRoutes(group *gin.RouterGroup, handler *handlers.AnalyticsHandler) {
	group.GET("/metrics", handler.GetMetrics)
}
