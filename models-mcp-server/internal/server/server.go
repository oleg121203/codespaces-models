package server

import (
	"context"
	"fmt"
	"io"
	"log"
	"os"

	"github.com/mark3labs/mcp-go/server"
	"github.com/oleg121203/models-mcp-server/pkg/models"
	"github.com/oleg121203/models-mcp-server/pkg/rating"
	"github.com/oleg121203/models-mcp-server/pkg/toolsets"
)

// Config represents server configuration
type Config struct {
	Version              string
	Tokens               map[string]string
	EnabledToolsets      []string
	ReadOnly             bool
	EnableCommandLogging bool
	LogFilePath          string
	DefaultModel         string
	ModelAutoSelection   bool
	EnableRatingSystem   bool
	RatingStorePath      string
	ModelEndpoints       map[string]string
}

// RunStdioServer starts the MCP server with stdio transport
func RunStdioServer(config Config) error {
	// Initialize components
	modelManager := models.NewModelManager()

	// Register providers
	if token, exists := config.Tokens["github"]; exists && token != "" {
		githubProvider := models.NewGitHubProvider(token)
		modelManager.RegisterProvider("github", githubProvider)
	}

	// Initialize rating system if enabled
	var ratingSystem *rating.FileRatingSystem
	if config.EnableRatingSystem {
		ratingSystem = rating.NewFileRatingSystem(config.RatingStorePath)
	}

	// Create server
	srv := server.NewMCPServer(
		"models-mcp-server",
		config.Version,
	)

	// Initialize toolsets
	enabledToolsets := make(map[string]bool)
	for _, toolset := range config.EnabledToolsets {
		enabledToolsets[toolset] = true
	}

	// Register toolsets
	if enabledToolsets["models"] {
		modelsToolset := toolsets.NewModelsToolset(modelManager, ratingSystem)
		registerToolset(srv, modelsToolset)
	}

	if enabledToolsets["multimodal"] {
		multimodalToolset := toolsets.NewMultimodalToolset(modelManager)
		registerMultimodalToolset(srv, multimodalToolset)
	}

	if enabledToolsets["rating"] && ratingSystem != nil {
		ratingToolset := toolsets.NewRatingToolset(ratingSystem)
		registerRatingToolset(srv, ratingToolset)
	}

	if enabledToolsets["validation"] {
		validationToolset := toolsets.NewValidationToolset(modelManager)
		registerValidationToolset(srv, validationToolset)
	}

	// Setup logging
	if config.EnableCommandLogging && config.LogFilePath != "" {
		logFile, err := os.OpenFile(config.LogFilePath, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0666)
		if err != nil {
			log.Printf("Failed to open log file: %v", err)
		} else {
			log.SetOutput(logFile)
			defer logFile.Close()
		}
	}

	// Create stdio server wrapper
	stdioServer := server.NewStdioServer(srv)

	// Create context for server lifecycle
	ctx := context.Background()

	// Setup stdio transport
	in, out := io.Reader(os.Stdin), io.Writer(os.Stdout)

	// Output status message
	fmt.Fprintf(os.Stderr, "Models MCP Server running on stdio\n")

	// Start server
	return stdioServer.Listen(ctx, in, out)
}

func registerToolset(srv *server.MCPServer, ts *toolsets.ModelsToolset) {
	// Register tools
	for _, tool := range ts.Tools() {
		srv.AddTool(tool.Tool, tool.Handler)
	}

	// Register resources (temporarily disabled due to capabilities issue)
	// TODO: Enable resources when mcp-go library supports capabilities properly
	/*
	for _, resource := range ts.Resources() {
		srv.AddResourceTemplate(resource.ResourceTemplate, resource.Handler)
	}
	*/
}

func registerMultimodalToolset(srv *server.MCPServer, ts *toolsets.MultimodalToolset) {
	// Register multimodal tools
	for _, tool := range ts.Tools() {
		srv.AddTool(tool.Tool, tool.Handler)
	}
}

func registerRatingToolset(srv *server.MCPServer, ts *toolsets.RatingToolset) {
	// Register rating tools
	for _, tool := range ts.Tools() {
		srv.AddTool(tool.Tool, tool.Handler)
	}
}

func registerValidationToolset(srv *server.MCPServer, ts *toolsets.ValidationToolset) {
	// Register validation tools
	for _, tool := range ts.Tools() {
		srv.AddTool(tool.Tool, tool.Handler)
	}
}
