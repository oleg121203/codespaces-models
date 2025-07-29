package main

import (
	"log"
	"net/http"

	"github.com/oleg121203/models-mcp-server/internal/api"
)

func main() {
	// Initialize API server with minimal config for testing
	apiServer, err := api.NewServer(&api.Config{
		Port:         "8080",
		CORSOrigins:  []string{"*"},
		JWTSecret:    "test-secret-key",
		RateLimits:   map[string]string{"default": "100/minute"},
		Cache:        nil, // No cache for testing
		VectorClient: nil, // No vector DB for testing
	})
	if err != nil {
		log.Fatalf("Failed to create API server: %v", err)
	}

	// Start server
	log.Println("Starting test API server on port 8080")
	log.Fatal(http.ListenAndServe(":8080", apiServer.Handler()))
}
