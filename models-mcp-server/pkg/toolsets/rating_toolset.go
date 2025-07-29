package toolsets

import (
	"context"
	"encoding/json"

	"github.com/mark3labs/mcp-go/mcp"
	"github.com/mark3labs/mcp-go/server"
	"github.com/oleg121203/models-mcp-server/pkg/rating"
)

// RatingToolset provides MCP tools for model rating and analytics
type RatingToolset struct {
	name         string
	description  string
	ratingSystem *rating.FileRatingSystem
}

// NewRatingToolset creates a new rating toolset
func NewRatingToolset(rs *rating.FileRatingSystem) *RatingToolset {
	return &RatingToolset{
		name:         "rating",
		description:  "Model rating and analytics tools",
		ratingSystem: rs,
	}
}

// Name returns the toolset name
func (rt *RatingToolset) Name() string {
	return rt.name
}

// Description returns the toolset description
func (rt *RatingToolset) Description() string {
	return rt.description
}

// Tools returns all available tools
func (rt *RatingToolset) Tools() []server.ServerTool {
	return []server.ServerTool{
		rt.GetTopModelsTool(),
		rt.GetModelAnalyticsTool(),
		rt.CompareModelRatingsTool(),
		rt.ExportRatingDataTool(),
		rt.GetRatingTrendsTool(),
	}
}

// GetTopModelsTool gets top-rated models
func (rt *RatingToolset) GetTopModelsTool() server.ServerTool {
	tool := mcp.NewTool("get_top_models",
		mcp.WithDescription("Get top-rated models based on various criteria"),
		mcp.WithString("criteria", mcp.Required(), 
			mcp.Description("Criteria: rating, latency, cost, success_rate, composite")),
		mcp.WithNumber("limit", mcp.Description("Number of models to return (default: 10)")),
		mcp.WithString("task_type", mcp.Description("Filter by task type")),
	)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		criteriaParam, _ := request.Params.Arguments["criteria"]
		limitParam, _ := request.Params.Arguments["limit"]
		taskTypeParam, _ := request.Params.Arguments["task_type"]

		criteria, ok := criteriaParam.(string)
		if !ok {
			return mcp.NewToolResultError("criteria must be a string"), nil
		}

		limit := 10
		if limitFloat, ok := limitParam.(float64); ok {
			limit = int(limitFloat)
		}

		topModels, err := rt.ratingSystem.GetTopModels(ctx, criteria, limit)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		// Filter by task type if specified
		if taskTypeStr, ok := taskTypeParam.(string); ok && taskTypeStr != "" {
			// This would filter models by task type
			// Implementation depends on how task performance is stored
		}

		jsonResult, err := json.Marshal(topModels)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// GetModelAnalyticsTool gets detailed analytics for a model
func (rt *RatingToolset) GetModelAnalyticsTool() server.ServerTool {
	tool := mcp.NewTool("get_model_analytics",
		mcp.WithDescription("Get comprehensive analytics for a specific model"),
		mcp.WithString("model_id", mcp.Required(), mcp.Description("Model ID")),
		mcp.WithBoolean("include_trends", mcp.Description("Include trend analysis")),
		mcp.WithBoolean("include_task_breakdown", mcp.Description("Include task performance breakdown")),
	)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		modelIDParam, _ := request.Params.Arguments["model_id"]
		trendsParam, _ := request.Params.Arguments["include_trends"]
		taskBreakdownParam, _ := request.Params.Arguments["include_task_breakdown"]

		modelID, ok := modelIDParam.(string)
		if !ok {
			return mcp.NewToolResultError("model_id must be a string"), nil
		}

		analytics, err := rt.ratingSystem.GetModelAnalytics(ctx, modelID)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		// Filter output based on parameters
		if trendsParam, ok := trendsParam.(bool); ok && !trendsParam {
			analytics.Trends = rating.TrendAnalysis{}
		}

		if taskBreakdownParam, ok := taskBreakdownParam.(bool); ok && !taskBreakdownParam {
			analytics.TaskBreakdown = make(map[string]rating.TaskMetrics)
		}

		jsonResult, err := json.Marshal(analytics)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// CompareModelRatingsTool compares ratings between models
func (rt *RatingToolset) CompareModelRatingsTool() server.ServerTool {
	schema := json.RawMessage(`{
		"type": "object",
		"properties": {
			"model_ids": {
				"type": "array",
				"description": "List of model IDs to compare",
				"items": {"type": "string"}
			},
			"metrics": {
				"type": "array",
				"description": "Metrics to compare: rating, latency, cost, success_rate",
				"items": {"type": "string"}
			},
			"task_type": {
				"type": "string",
				"description": "Focus on specific task type"
			}
		},
		"required": ["model_ids"]
	}`)
	
	tool := mcp.NewToolWithRawSchema("compare_model_ratings", "Compare ratings and performance between multiple models", schema)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		modelIDsParam, _ := request.Params.Arguments["model_ids"]
		metricsParam, _ := request.Params.Arguments["metrics"]
		taskTypeParam, _ := request.Params.Arguments["task_type"]

		var modelIDs []string
		if modelIDsSlice, ok := modelIDsParam.([]interface{}); ok {
			for _, idInterface := range modelIDsSlice {
				if idStr, ok := idInterface.(string); ok {
					modelIDs = append(modelIDs, idStr)
				}
			}
		}

		if len(modelIDs) < 2 {
			return mcp.NewToolResultError("at least 2 model IDs are required"), nil
		}

		var metrics []string
		if metricsSlice, ok := metricsParam.([]interface{}); ok {
			for _, metricInterface := range metricsSlice {
				if metricStr, ok := metricInterface.(string); ok {
					metrics = append(metrics, metricStr)
				}
			}
		} else {
			metrics = []string{"rating", "latency", "cost", "success_rate"}
		}

		comparison := make(map[string]interface{})
		
		for _, modelID := range modelIDs {
			analytics, err := rt.ratingSystem.GetModelAnalytics(ctx, modelID)
			if err != nil {
				continue // Skip models with no data
			}

			modelData := make(map[string]interface{})
			
			for _, metric := range metrics {
				switch metric {
				case "rating":
					modelData["rating"] = analytics.Performance.AverageRating
				case "latency":
					modelData["latency"] = analytics.Performance.AverageLatency.Milliseconds()
				case "cost":
					modelData["cost"] = analytics.Performance.AverageCost
				case "success_rate":
					modelData["success_rate"] = analytics.Performance.SuccessRate
				}
			}

			// Task-specific data
			if taskTypeStr, ok := taskTypeParam.(string); ok && taskTypeStr != "" {
				if taskMetrics, exists := analytics.TaskBreakdown[taskTypeStr]; exists {
					modelData["task_specific"] = taskMetrics
				}
			}

			comparison[modelID] = modelData
		}

		// Add summary statistics
		comparison["summary"] = rt.generateComparisonSummary(comparison, metrics)

		jsonResult, err := json.Marshal(comparison)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// ExportRatingDataTool exports rating data
func (rt *RatingToolset) ExportRatingDataTool() server.ServerTool {
	schema := json.RawMessage(`{
		"type": "object",
		"properties": {
			"format": {
				"type": "string",
				"description": "Export format: json, csv"
			},
			"model_ids": {
				"type": "array",
				"description": "Specific models to export (all if not specified)",
				"items": {"type": "string"}
			},
			"date_range": {
				"type": "string",
				"description": "Date range: last_week, last_month, all"
			}
		}
	}`)
	
	tool := mcp.NewToolWithRawSchema("export_rating_data", "Export rating data for analysis", schema)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		formatParam, _ := request.Params.Arguments["format"]
		modelIDsParam, _ := request.Params.Arguments["model_ids"]
		dateRangeParam, _ := request.Params.Arguments["date_range"]

		format := "json"
		if formatStr, ok := formatParam.(string); ok {
			format = formatStr
		}

		var modelIDs []string
		if modelIDsSlice, ok := modelIDsParam.([]interface{}); ok {
			for _, idInterface := range modelIDsSlice {
				if idStr, ok := idInterface.(string); ok {
					modelIDs = append(modelIDs, idStr)
				}
			}
		}

		dateRange := "all"
		if dateRangeStr, ok := dateRangeParam.(string); ok {
			dateRange = dateRangeStr
		}

		// This would implement the actual export functionality
		exportData := map[string]interface{}{
			"format":     format,
			"model_ids":  modelIDs,
			"date_range": dateRange,
			"message":    "Export functionality not yet fully implemented",
		}

		jsonResult, err := json.Marshal(exportData)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

// GetRatingTrendsTool gets rating trends over time
func (rt *RatingToolset) GetRatingTrendsTool() server.ServerTool {
	tool := mcp.NewTool("get_rating_trends",
		mcp.WithDescription("Get rating trends over time for models"),
		mcp.WithString("model_id", mcp.Description("Specific model ID (all models if not specified)")),
		mcp.WithString("metric", mcp.Required(), 
			mcp.Description("Metric: rating, latency, cost, success_rate")),
		mcp.WithString("time_period", mcp.Description("Time period: week, month, quarter, year")),
		mcp.WithNumber("data_points", mcp.Description("Number of data points to return")),
	)

	handler := func(ctx context.Context, request mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		modelIDParam, _ := request.Params.Arguments["model_id"]
		metricParam, _ := request.Params.Arguments["metric"]
		timePeriodParam, _ := request.Params.Arguments["time_period"]
		dataPointsParam, _ := request.Params.Arguments["data_points"]

		metric, ok := metricParam.(string)
		if !ok {
			return mcp.NewToolResultError("metric must be a string"), nil
		}

		timePeriod := "month"
		if timePeriodStr, ok := timePeriodParam.(string); ok {
			timePeriod = timePeriodStr
		}

		dataPoints := 30
		if dataPointsFloat, ok := dataPointsParam.(float64); ok {
			dataPoints = int(dataPointsFloat)
		}

		var trends map[string]interface{}

		if modelIDStr, ok := modelIDParam.(string); ok {
			// Get trends for specific model
			analytics, err := rt.ratingSystem.GetModelAnalytics(ctx, modelIDStr)
			if err != nil {
				return mcp.NewToolResultError(err.Error()), nil
			}

			trends = map[string]interface{}{
				"model_id":     modelIDStr,
				"metric":       metric,
				"time_period":  timePeriod,
				"data_points":  dataPoints,
				"trends":       analytics.Trends,
			}
		} else {
			// Get trends for all models (placeholder)
			trends = map[string]interface{}{
				"metric":       metric,
				"time_period":  timePeriod,
				"data_points":  dataPoints,
				"message":      "Multi-model trends not yet implemented",
			}
		}

		jsonResult, err := json.Marshal(trends)
		if err != nil {
			return mcp.NewToolResultError(err.Error()), nil
		}

		return mcp.NewToolResultText(string(jsonResult)), nil
	}

	return server.ServerTool{Tool: tool, Handler: handler}
}

func (rt *RatingToolset) generateComparisonSummary(comparison map[string]interface{}, metrics []string) map[string]interface{} {
	summary := make(map[string]interface{})
	
	// Calculate best and worst performers for each metric
	for _, metric := range metrics {
		var best, worst string
		var bestValue, worstValue float64
		first := true
		
		for modelID, data := range comparison {
			if modelID == "summary" {
				continue
			}
			
			if modelData, ok := data.(map[string]interface{}); ok {
				if value, exists := modelData[metric]; exists {
					var floatValue float64
					switch v := value.(type) {
					case float64:
						floatValue = v
					case int64:
						floatValue = float64(v)
					default:
						continue
					}
					
					if first {
						best = modelID
						worst = modelID
						bestValue = floatValue
						worstValue = floatValue
						first = false
					} else {
						// For latency and cost, lower is better
						if metric == "latency" || metric == "cost" {
							if floatValue < bestValue {
								best = modelID
								bestValue = floatValue
							}
							if floatValue > worstValue {
								worst = modelID
								worstValue = floatValue
							}
						} else {
							// For rating and success_rate, higher is better
							if floatValue > bestValue {
								best = modelID
								bestValue = floatValue
							}
							if floatValue < worstValue {
								worst = modelID
								worstValue = floatValue
							}
						}
					}
				}
			}
		}
		
		summary[metric] = map[string]interface{}{
			"best":        best,
			"worst":       worst,
			"best_value":  bestValue,
			"worst_value": worstValue,
		}
	}
	
	return summary
}
