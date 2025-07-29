package toolsets

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/mark3labs/mcp-go/mcp"
	"github.com/mark3labs/mcp-go/server"
	"github.com/oleg121203/models-mcp-server/pkg/models"
	"github.com/oleg121203/models-mcp-server/pkg/rating"
)

// ServerResourceTemplate combines a ResourceTemplate with its handler
type ServerResourceTemplate struct {
	ResourceTemplate mcp.ResourceTemplate
	Handler          server.ResourceTemplateHandlerFunc
}

// ModelsToolset provides MCP tools for model management
type ModelsToolset struct {
	name         string
	description  string
	modelManager *models.ModelManager
	ratingSystem *rating.FileRatingSystem
}

// NewModelsToolset creates a new models toolset
func NewModelsToolset(mm *models.ModelManager, rs *rating.FileRatingSystem) *ModelsToolset {
	return &ModelsToolset{
		name:         "models",
		description:  "AI model inference and management tools",
		modelManager: mm,
		ratingSystem: rs,
	}
}

// Name returns the toolset name
func (mt *ModelsToolset) Name() string {
	return mt.name
}

// Description returns the toolset description
func (mt *ModelsToolset) Description() string {
	return mt.description
}

// Tools returns all available tools
func (mt *ModelsToolset) Tools() []server.ServerTool {
	return []server.ServerTool{
		mt.ModelInferenceTool(),
		mt.CompareModelsTool(),
		mt.ListModelsTool(),
		mt.AutoSelectModelTool(),
		mt.RateModelTool(),
		mt.GetModelAnalyticsTool(),
		mt.StreamCompletionTool(),
		mt.GetModelRecommendationsTool(),
	}
}

// Resources returns available resources
func (mt *ModelsToolset) Resources() []ServerResourceTemplate {
	return []ServerResourceTemplate{
		mt.ModelsListResource(),
		mt.ModelDetailsResource(),
		mt.RatingHistoryResource(),
	}
}

// ModelInferenceTool performs model inference
func (mt *ModelsToolset) ModelInferenceTool() server.ServerTool {
	// Use raw JSON schema for complex parameters
	schema := json.RawMessage(`{
		"type": "object",
		"properties": {
			"model": {
				"type": "string",
				"description": "Model name (e.g., gpt-4o-mini, claude-3.5-sonnet)"
			},
			"messages": {
				"type": "array",
				"description": "Conversation messages",
				"items": {
					"type": "object",
					"properties": {
						"role": {"type": "string", "description": "system, user, or assistant"},
						"content": {"type": "string", "description": "Text content"},
						"images": {"type": "array", "items": {"type": "string"}, "description": "Base64 encoded images"}
					},
					"required": ["role"]
				}
			},
			"parameters": {
				"type": "object",
				"properties": {
					"temperature": {"type": "number", "description": "Temperature (0-2)"},
					"max_tokens": {"type": "number", "description": "Maximum tokens"},
					"top_p": {"type": "number", "description": "Top-p sampling"}
				}
			},
			"tools": {"type": "array", "description": "Function calling tools"},
			"stream": {"type": "boolean", "description": "Stream response"},
			"auto_select": {"type": "boolean", "description": "Automatically select best model"}
		},
		"required": ["model", "messages"]
	}`)
	
	tool := mcp.NewToolWithRawSchema("model_inference", "Run inference on AI models with multimodal support", schema)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		// Extract parameters
		modelParam, _ := request.Params.Arguments["model"]
		messagesParam, _ := request.Params.Arguments["messages"]
		parametersParam, _ := request.Params.Arguments["parameters"]
		toolsParam, _ := request.Params.Arguments["tools"]
		streamParam, _ := request.Params.Arguments["stream"]
		autoSelectParam, _ := request.Params.Arguments["auto_select"]

		// Convert to InferenceRequest
		inferenceReq := models.InferenceRequest{}

		if modelStr, ok := modelParam.(string); ok {
			inferenceReq.Model = modelStr
		}

		if messagesSlice, ok := messagesParam.([]interface{}); ok {
			for _, msgInterface := range messagesSlice {
				if msgMap, ok := msgInterface.(map[string]interface{}); ok {
					message := models.Message{}
					if role, ok := msgMap["role"].(string); ok {
						message.Role = role
					}
					if content, ok := msgMap["content"].(string); ok {
						message.Content = content
					}
					if images, ok := msgMap["images"].([]interface{}); ok {
						for _, img := range images {
							if imgStr, ok := img.(string); ok {
								message.Images = append(message.Images, imgStr)
							}
						}
					}
					inferenceReq.Messages = append(inferenceReq.Messages, message)
				}
			}
		}

		if paramsMap, ok := parametersParam.(map[string]interface{}); ok {
			inferenceReq.Parameters = paramsMap
		}

		if streamBool, ok := streamParam.(bool); ok {
			inferenceReq.Stream = streamBool
		}

		if autoSelectBool, ok := autoSelectParam.(bool); ok {
			inferenceReq.AutoSelect = autoSelectBool
		}

		// Handle tools conversion
		if toolsSlice, ok := toolsParam.([]interface{}); ok {
			for _, toolInterface := range toolsSlice {
				if toolMap, ok := toolInterface.(map[string]interface{}); ok {
					tool := models.Tool{}
					if toolType, ok := toolMap["type"].(string); ok {
						tool.Type = toolType
					}
					if function, ok := toolMap["function"].(map[string]interface{}); ok {
						tool.Function = models.Function{}
						if name, ok := function["name"].(string); ok {
							tool.Function.Name = name
						}
						if desc, ok := function["description"].(string); ok {
							tool.Function.Description = desc
						}
						if params, ok := function["parameters"].(map[string]interface{}); ok {
							tool.Function.Parameters = params
						}
					}
					inferenceReq.Tools = append(inferenceReq.Tools, tool)
				}
			}
		}

		// Perform inference
		response, err := mt.modelManager.Inference(ctx, inferenceReq)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		// Convert response to JSON
		jsonResponse, err := json.Marshal(response)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResponse)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// CompareModelsTool compares multiple models
func (mt *ModelsToolset) CompareModelsTool() server.ServerTool {
	schema := json.RawMessage(`{
		"type": "object",
		"properties": {
			"models": {
				"type": "array",
				"description": "List of models to compare",
				"items": {"type": "string"}
			},
			"prompt": {"type": "string", "description": "Simple prompt to test"},
			"messages": {
				"type": "array",
				"description": "Complex conversation messages",
				"items": {
					"type": "object",
					"properties": {
						"role": {"type": "string"},
						"content": {"type": "string"}
					}
				}
			},
			"evaluation_criteria": {
				"type": "object",
				"properties": {
					"metrics": {
						"type": "array",
						"description": "Metrics to evaluate: accuracy, latency, cost, quality",
						"items": {"type": "string"}
					},
					"weights": {"type": "object", "description": "Weights for metrics"}
				}
			},
			"parameters": {"type": "object", "description": "Parameters for all models"}
		},
		"required": ["models"]
	}`)
	
	tool := mcp.NewToolWithRawSchema("compare_models", "Compare responses from multiple models", schema)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		// Extract parameters
		modelsParam, _ := request.Params.Arguments["models"]
		promptParam, _ := request.Params.Arguments["prompt"]
		messagesParam, _ := request.Params.Arguments["messages"]
		criteriaParam, _ := request.Params.Arguments["evaluation_criteria"]
		parametersParam, _ := request.Params.Arguments["parameters"]

		comparisonReq := models.ComparisonRequest{}

		// Extract models
		if modelsSlice, ok := modelsParam.([]interface{}); ok {
			for _, modelInterface := range modelsSlice {
				if modelStr, ok := modelInterface.(string); ok {
					comparisonReq.Models = append(comparisonReq.Models, modelStr)
				}
			}
		}

		// Extract prompt
		if promptStr, ok := promptParam.(string); ok {
			comparisonReq.Prompt = promptStr
		}

		// Extract messages
		if messagesSlice, ok := messagesParam.([]interface{}); ok {
			for _, msgInterface := range messagesSlice {
				if msgMap, ok := msgInterface.(map[string]interface{}); ok {
					message := models.Message{}
					if role, ok := msgMap["role"].(string); ok {
						message.Role = role
					}
					if content, ok := msgMap["content"].(string); ok {
						message.Content = content
					}
					comparisonReq.Messages = append(comparisonReq.Messages, message)
				}
			}
		}

		// Extract evaluation criteria
		if criteriaMap, ok := criteriaParam.(map[string]interface{}); ok {
			criteria := models.EvaluationCriteria{}
			if metricsSlice, ok := criteriaMap["metrics"].([]interface{}); ok {
				for _, metricInterface := range metricsSlice {
					if metricStr, ok := metricInterface.(string); ok {
						criteria.Metrics = append(criteria.Metrics, metricStr)
					}
				}
			}
			if weightsMap, ok := criteriaMap["weights"].(map[string]interface{}); ok {
				criteria.Weights = make(map[string]float64)
				for k, v := range weightsMap {
					if weight, ok := v.(float64); ok {
						criteria.Weights[k] = weight
					}
				}
			}
			comparisonReq.EvaluationCriteria = criteria
		}

		// Extract parameters
		if paramsMap, ok := parametersParam.(map[string]interface{}); ok {
			comparisonReq.Parameters = paramsMap
		}

		// Perform comparison
		result, err := mt.modelManager.CompareModels(ctx, comparisonReq)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		// Convert to JSON
		jsonResult, err := json.Marshal(result)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// ListModelsTool lists available models
func (mt *ModelsToolset) ListModelsTool() server.ServerTool {
	tool := mcp.NewTool("list_models",
		mcp.WithDescription("List all available AI models"),
		mcp.WithString("provider", mcp.Description("Filter by provider (github, openai, etc.)")),
		mcp.WithString("type", mcp.Description("Filter by type (text, multimodal, embedding)")),
		mcp.WithString("capabilities", mcp.Description("Filter by capabilities (comma-separated)")),
	)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		allModels, err := mt.modelManager.GetModels(ctx)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		// Apply filters
		providerParam, _ := request.Params.Arguments["provider"]
		typeParam, _ := request.Params.Arguments["type"]
		capabilitiesParam, _ := request.Params.Arguments["capabilities"]

		var filteredModels []models.Model
		for _, model := range allModels {
			// Provider filter
			if providerStr, ok := providerParam.(string); ok && providerStr != "" {
				if model.Provider != providerStr {
					continue
				}
			}

			// Type filter
			if typeStr, ok := typeParam.(string); ok && typeStr != "" {
				if model.Type != typeStr {
					continue
				}
			}

			// Capabilities filter
			if capabilitiesSlice, ok := capabilitiesParam.([]interface{}); ok && len(capabilitiesSlice) > 0 {
				hasAllCapabilities := true
				for _, capInterface := range capabilitiesSlice {
					if capStr, ok := capInterface.(string); ok {
						found := false
						for _, modelCap := range model.Capabilities {
							if modelCap == capStr {
								found = true
								break
							}
						}
						if !found {
							hasAllCapabilities = false
							break
						}
					}
				}
				if !hasAllCapabilities {
					continue
				}
			}

			filteredModels = append(filteredModels, model)
		}

		jsonResult, err := json.Marshal(filteredModels)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// AutoSelectModelTool automatically selects the best model
func (mt *ModelsToolset) AutoSelectModelTool() server.ServerTool {
	schema := json.RawMessage(`{
		"type": "object",
		"properties": {
			"messages": {
				"type": "array",
				"description": "Conversation messages",
				"items": {
					"type": "object",
					"properties": {
						"role": {"type": "string"},
						"content": {"type": "string"}
					}
				}
			},
			"criteria": {
				"type": "object",
				"properties": {
					"priority": {"type": "string", "description": "Priority: speed, cost, quality, balanced"},
					"required_capabilities": {
						"type": "array",
						"description": "Required capabilities",
						"items": {"type": "string"}
					}
				}
			},
			"limit": {"type": "number", "description": "Number of recommendations to return"}
		},
		"required": ["messages"]
	}`)
	
	tool := mcp.NewToolWithRawSchema("auto_select_model", "Automatically select the best model for a task", schema)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		messagesParam, _ := request.Params.Arguments["messages"]
		criteriaParam, _ := request.Params.Arguments["criteria"]
		limitParam, _ := request.Params.Arguments["limit"]

		inferenceReq := models.InferenceRequest{AutoSelect: true}

		// Extract messages
		if messagesSlice, ok := messagesParam.([]interface{}); ok {
			for _, msgInterface := range messagesSlice {
				if msgMap, ok := msgInterface.(map[string]interface{}); ok {
					message := models.Message{}
					if role, ok := msgMap["role"].(string); ok {
						message.Role = role
					}
					if content, ok := msgMap["content"].(string); ok {
						message.Content = content
					}
					inferenceReq.Messages = append(inferenceReq.Messages, message)
				}
			}
		}

		// Handle criteria
		if criteriaMap, ok := criteriaParam.(map[string]interface{}); ok {
			if priority, ok := criteriaMap["priority"].(string); ok {
				// Adjust selection weights based on priority
				switch priority {
				case "speed":
					// Prioritize latency
				case "cost":
					// Prioritize cost efficiency
				case "quality":
					// Prioritize quality/rating
				}
			}
		}

		limit := 3 // Default limit
		if limitFloat, ok := limitParam.(float64); ok {
			limit = int(limitFloat)
		}

		// Get auto selector (assuming it's available)
		autoSelector := models.NewAutoSelector(mt.modelManager, mt.ratingSystem)
		recommendations, err := autoSelector.GetModelRecommendations(ctx, inferenceReq, limit)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		jsonResult, err := json.Marshal(recommendations)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// RateModelTool rates a model response
func (mt *ModelsToolset) RateModelTool() server.ServerTool {
	tool := mcp.NewTool("rate_model_response",
		mcp.WithDescription("Rate a model response to improve future recommendations"),
		mcp.WithString("model_id", mcp.Required(), mcp.Description("Model ID")),
		mcp.WithNumber("rating", mcp.Required(), mcp.Description("Rating from 1-5")),
		mcp.WithString("response_content", mcp.Required(), mcp.Description("The model's response")),
		mcp.WithString("prompt", mcp.Required(), mcp.Description("The original prompt")),
		mcp.WithString("feedback", mcp.Description("Optional feedback text")),
		mcp.WithString("tags", mcp.Description("Optional tags for categorization (comma-separated)")),
	)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		modelIDParam, _ := request.Params.Arguments["model_id"]
		ratingParam, _ := request.Params.Arguments["rating"]
		responseParam, _ := request.Params.Arguments["response_content"]
		promptParam, _ := request.Params.Arguments["prompt"]
		feedbackParam, _ := request.Params.Arguments["feedback"]
		_ = feedbackParam // TODO: Use feedback in rating system

		modelID, ok := modelIDParam.(string)
		if !ok {
			return mcp.NewToolResultError("model_id must be a string"), nil
		}

		rating, ok := ratingParam.(float64)
		if !ok {
			return mcp.NewToolResultError("rating must be a number"), nil
		}

		responseContent, ok := responseParam.(string)
		if !ok {
			return mcp.NewToolResultError("response_content must be a string"), nil
		}

		prompt, ok := promptParam.(string)
		if !ok {
			return mcp.NewToolResultError("prompt must be a string"), nil
		}

		// Create mock request and response for rating
		inferenceReq := models.InferenceRequest{
			Model: modelID,
			Messages: []models.Message{
				{Role: "user", Content: prompt},
			},
		}

		inferenceResp := models.InferenceResponse{
			Model:   modelID,
			Content: responseContent,
			Latency: 2 * time.Second, // Mock data
		}

		err := mt.ratingSystem.RateResponse(ctx, modelID, inferenceReq, inferenceResp, rating)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		result := map[string]interface{}{
			"success": true,
			"message": fmt.Sprintf("Rating recorded for model %s", modelID),
		}

		jsonResult, _ := json.Marshal(result)
		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// GetModelAnalyticsTool gets detailed analytics for a model
func (mt *ModelsToolset) GetModelAnalyticsTool() server.ServerTool {
	tool := mcp.NewTool("get_model_analytics",
		mcp.WithDescription("Get detailed analytics and performance metrics for a model"),
		mcp.WithString("model_id", mcp.Required(), mcp.Description("Model ID")),
	)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		modelIDParam, _ := request.Params.Arguments["model_id"]
		modelID, ok := modelIDParam.(string)
		if !ok {
			return mcp.NewToolResultError("model_id must be a string"), nil
		}

		analytics, err := mt.ratingSystem.GetModelAnalytics(ctx, modelID)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		jsonResult, err := json.Marshal(analytics)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// StreamCompletionTool performs streaming completion
func (mt *ModelsToolset) StreamCompletionTool() server.ServerTool {
	schema := json.RawMessage(`{
		"type": "object",
		"properties": {
			"model": {"type": "string", "description": "Model name"},
			"messages": {
				"type": "array",
				"description": "Conversation messages",
				"items": {
					"type": "object",
					"properties": {
						"role": {"type": "string"},
						"content": {"type": "string"}
					}
				}
			},
			"parameters": {"type": "object", "description": "Model parameters"}
		},
		"required": ["model", "messages"]
	}`)
	
	tool := mcp.NewToolWithRawSchema("stream_completion", "Stream completion from a model", schema)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		// For now, return a placeholder since true streaming in MCP would require different handling
		return mcp.NewToolResultText("Streaming functionality would require WebSocket or SSE implementation"), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// GetModelRecommendationsTool gets model recommendations
func (mt *ModelsToolset) GetModelRecommendationsTool() server.ServerTool {
	schema := json.RawMessage(`{
		"type": "object",
		"properties": {
			"messages": {
				"type": "array",
				"description": "Conversation messages",
				"items": {
					"type": "object",
					"properties": {
						"role": {"type": "string"},
						"content": {"type": "string"}
					}
				}
			},
			"limit": {"type": "number", "description": "Number of recommendations"},
			"task_type": {"type": "string", "description": "Specific task type"}
		},
		"required": ["messages"]
	}`)
	
	tool := mcp.NewToolWithRawSchema("get_model_recommendations", "Get personalized model recommendations", schema)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		messagesParam, _ := request.Params.Arguments["messages"]
		limitParam, _ := request.Params.Arguments["limit"]

		inferenceReq := models.InferenceRequest{}

		// Extract messages
		if messagesSlice, ok := messagesParam.([]interface{}); ok {
			for _, msgInterface := range messagesSlice {
				if msgMap, ok := msgInterface.(map[string]interface{}); ok {
					message := models.Message{}
					if role, ok := msgMap["role"].(string); ok {
						message.Role = role
					}
					if content, ok := msgMap["content"].(string); ok {
						message.Content = content
					}
					inferenceReq.Messages = append(inferenceReq.Messages, message)
				}
			}
		}

		limit := 5 // Default
		if limitFloat, ok := limitParam.(float64); ok {
			limit = int(limitFloat)
		}

		autoSelector := models.NewAutoSelector(mt.modelManager, mt.ratingSystem)
		recommendations, err := autoSelector.GetModelRecommendations(ctx, inferenceReq, limit)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		jsonResult, err := json.Marshal(recommendations)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// ModelsListResource provides a resource for models list
func (mt *ModelsToolset) ModelsListResource() ServerResourceTemplate {
	template := mcp.NewResourceTemplate("models://list", "Models List",
		mcp.WithTemplateDescription("List of all available models"),
		mcp.WithTemplateMIMEType("application/json"),
	)

	handler := func(ctx context.Context, request mcp.ReadResourceRequest) ([]interface{}, error) {
		models, err := mt.modelManager.GetModels(ctx)
		if err != nil {
			return nil, err
		}

		jsonData, err := json.Marshal(models)
		if err != nil {
			return nil, err
		}

		return []interface{}{
			map[string]interface{}{
				"uri":      request.Params.URI,
				"mimeType": "application/json",
				"text":     string(jsonData),
			},
		}, nil
	}

	return ServerResourceTemplate{
		ResourceTemplate: template,
		Handler:          handler,
	}
}

// ModelDetailsResource provides detailed model information
func (mt *ModelsToolset) ModelDetailsResource() ServerResourceTemplate {
	template := mcp.NewResourceTemplate("models://details/{model_id}", "Model Details",
		mcp.WithTemplateDescription("Detailed information about a specific model"),
		mcp.WithTemplateMIMEType("application/json"),
	)

	handler := func(ctx context.Context, request mcp.ReadResourceRequest) ([]interface{}, error) {
		// Extract model_id from URI
		// This is a simplified extraction - in practice you'd use proper URI parsing
		modelID := extractModelIDFromURI(request.Params.URI)

		analytics, err := mt.ratingSystem.GetModelAnalytics(ctx, modelID)
		if err != nil {
			return nil, err
		}

		jsonData, err := json.Marshal(analytics)
		if err != nil {
			return nil, err
		}

		return []interface{}{
			map[string]interface{}{
				"uri":      request.Params.URI,
				"mimeType": "application/json",
				"text":     string(jsonData),
			},
		}, nil
	}

	return ServerResourceTemplate{
		ResourceTemplate: template,
		Handler:          handler,
	}
}

// RatingHistoryResource provides rating history
func (mt *ModelsToolset) RatingHistoryResource() ServerResourceTemplate {
	template := mcp.NewResourceTemplate("ratings://history/{model_id}", "Rating History",
		mcp.WithTemplateDescription("Rating history for a model"),
		mcp.WithTemplateMIMEType("application/json"),
	)

	handler := func(ctx context.Context, request mcp.ReadResourceRequest) ([]interface{}, error) {
		modelID := extractModelIDFromURI(request.Params.URI)

		analytics, err := mt.ratingSystem.GetModelAnalytics(ctx, modelID)
		if err != nil {
			return nil, err
		}

		jsonData, err := json.Marshal(analytics)
		if err != nil {
			return nil, err
		}

		return []interface{}{
			map[string]interface{}{
				"uri":      request.Params.URI,
				"mimeType": "application/json",
				"text":     string(jsonData),
			},
		}, nil
	}

	return ServerResourceTemplate{
		ResourceTemplate: template,
		Handler:          handler,
	}
}

func extractModelIDFromURI(uri string) string {
	// Simplified extraction - in practice use proper URI parsing
	parts := []rune(uri)
	var modelID string
	
	// Find the last part after '/'
	lastSlash := -1
	for i := len(parts) - 1; i >= 0; i-- {
		if parts[i] == '/' {
			lastSlash = i
			break
		}
	}
	
	if lastSlash >= 0 && lastSlash < len(parts)-1 {
		modelID = string(parts[lastSlash+1:])
	}
	
	return modelID
}
