package api

import (
	"net/http"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/oleg121203/models-mcp-server/internal/api/handlers"
	"github.com/oleg121203/models-mcp-server/internal/api/middleware"
	"github.com/oleg121203/models-mcp-server/internal/api/routes"
	"github.com/oleg121203/models-mcp-server/pkg/cache"
	"github.com/oleg121203/models-mcp-server/pkg/vectordb"
)

// Server represents the API server
type Server struct {
	config  *Config
	router  *gin.Engine
	handlers *handlers.Handlers
}

// Config holds the server configuration
type Config struct {
	Port         string                      `json:"port"`
	CORSOrigins  []string                    `json:"cors_origins"`
	JWTSecret    string                      `json:"jwt_secret"`
	RateLimits   map[string]string           `json:"rate_limits"`
	Cache        *cache.MultiLayerCache      `json:"-"`
	VectorClient *vectordb.Client            `json:"-"`
}

// NewServer creates a new API server instance
func NewServer(config *Config) (*Server, error) {
	// Set Gin mode
	gin.SetMode(gin.ReleaseMode)

	// Create router
	router := gin.New()

	// Initialize handlers
	handlers := handlers.NewHandlers(&handlers.Config{
		JWTSecret:    config.JWTSecret,
		Cache:        config.Cache,
		VectorClient: config.VectorClient,
	})

	server := &Server{
		config:   config,
		router:   router,
		handlers: handlers,
	}

	// Setup middleware
	server.setupMiddleware()

	// Setup routes
	server.setupRoutes()

	return server, nil
}

// Handler returns the HTTP handler
func (s *Server) Handler() http.Handler {
	return s.router
}

// setupMiddleware configures all middleware
func (s *Server) setupMiddleware() {
	// Basic middleware
	s.router.Use(gin.Logger())
	s.router.Use(gin.Recovery())

	// CORS middleware
	s.router.Use(cors.New(cors.Config{
		AllowOrigins:     s.config.CORSOrigins,
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Length", "Content-Type", "Authorization", "X-API-Key"},
		ExposeHeaders:    []string{"Content-Length", "Content-Type"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// Custom middleware
	s.router.Use(middleware.RequestID())
	s.router.Use(middleware.RequestLogger())
	s.router.Use(middleware.ErrorHandler())
	s.router.Use(middleware.SecurityHeaders())
}

// setupRoutes configures all API routes
func (s *Server) setupRoutes() {
	// Health check endpoint
	s.router.GET("/health", s.handlers.Health.Check)
	s.router.GET("/health/detailed", s.handlers.Health.Detailed)

	// API v1 routes
	v1 := s.router.Group("/api/v1")
	{
		// Models routes
		models := v1.Group("/models")
		{
			routes.SetupModelsRoutes(models, s.handlers.Models)
		}

		// Ratings routes
		ratings := v1.Group("/ratings")
		{
			routes.SetupRatingsRoutes(ratings, s.handlers.Ratings)
		}

		// Configurations routes
		configurations := v1.Group("/configurations")
		{
			routes.SetupConfigurationRoutes(configurations, s.handlers.Configurations)
		}

		// Multimodal systems routes
		multimodal := v1.Group("/multimodal-systems")
		{
			routes.SetupMultimodalRoutes(multimodal, s.handlers.Multimodal)
		}

		// Canvas routes (Canvas-specific endpoints)
		canvas := v1.Group("/canvas")
		{
			routes.SetupCanvasRoutes(canvas, s.handlers.Canvas)
		}

		// Project routes (Canvas projects)
		projects := v1.Group("/projects")
		{
			routes.SetupProjectRoutes(projects, s.handlers.Projects)
		}

		// Collaboration routes (Real-time collaboration)
		collaboration := v1.Group("/collaboration")
		{
			routes.SetupCollaborationRoutes(collaboration, s.handlers.Collaboration)
		}

		// Search routes
		search := v1.Group("/search")
		{
			routes.SetupSearchRoutes(search, s.handlers.Search)
		}

		// Analytics routes
		analytics := v1.Group("/analytics")
		{
			routes.SetupAnalyticsRoutes(analytics, s.handlers.Analytics)
		}
	}

	// WebSocket endpoints
	ws := s.router.Group("/ws")
	{
		ws.GET("/canvas/:id", s.handlers.WebSocket.HandleCanvasConnection)
		ws.GET("/collaboration/:id", s.handlers.WebSocket.HandleCollaborationConnection)
		ws.GET("/notifications", s.handlers.WebSocket.HandleNotifications)
	}

	// Admin routes (protected)
	admin := s.router.Group("/admin")
	admin.Use(middleware.AdminAuth(s.config.JWTSecret))
	{
		admin.GET("/metrics", s.handlers.Admin.Metrics)
		admin.GET("/cache/stats", s.handlers.Admin.CacheStats)
		admin.POST("/cache/clear", s.handlers.Admin.ClearCache)
		admin.GET("/system/health", s.handlers.Admin.SystemHealth)
	}

	// Static files (for API documentation, etc.)
	s.router.Static("/docs", "./docs")
	s.router.StaticFile("/openapi.yaml", "./api/openapi.yaml")
}
