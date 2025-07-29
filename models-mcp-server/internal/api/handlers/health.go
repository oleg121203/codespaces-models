package handlers

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

// HealthHandler handles health check endpoints
type HealthHandler struct {
	config *Config
}

// NewHealthHandler creates a new health handler
func NewHealthHandler(config *Config) *HealthHandler {
	return &HealthHandler{config: config}
}

// HealthResponse represents a health check response
type HealthResponse struct {
	Status    string            `json:"status"`
	Timestamp time.Time         `json:"timestamp"`
	Version   string            `json:"version,omitempty"`
	Uptime    string            `json:"uptime,omitempty"`
	Services  map[string]string `json:"services,omitempty"`
}

// Check performs a basic health check
func (h *HealthHandler) Check(c *gin.Context) {
	c.JSON(http.StatusOK, &HealthResponse{
		Status:    "healthy",
		Timestamp: time.Now().UTC(),
		Version:   "1.0.0",
	})
}

// Detailed performs a detailed health check including dependencies
func (h *HealthHandler) Detailed(c *gin.Context) {
	services := make(map[string]string)
	
	// Check cache health
	if h.config.Cache != nil {
		healthStatus := h.config.Cache.Health()
		for service, err := range healthStatus {
			if err != nil {
				services[service] = "unhealthy: " + err.Error()
			} else {
				services[service] = "healthy"
			}
		}
	}

	// Check vector database health
	if h.config.VectorClient != nil {
		if err := h.config.VectorClient.HealthCheck(c.Request.Context()); err != nil {
			services["vector_db"] = "unhealthy: " + err.Error()
		} else {
			services["vector_db"] = "healthy"
		}
	}

	// Determine overall status
	status := "healthy"
	for _, serviceStatus := range services {
		if serviceStatus != "healthy" && serviceStatus != "" {
			status = "degraded"
			break
		}
	}

	c.JSON(http.StatusOK, &HealthResponse{
		Status:    status,
		Timestamp: time.Now().UTC(),
		Version:   "1.0.0",
		Services:  services,
	})
}
