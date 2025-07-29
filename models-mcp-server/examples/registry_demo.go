package main

import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/oleg121203/models-mcp-server/pkg/cache"
	"github.com/oleg121203/models-mcp-server/pkg/github"
	"github.com/oleg121203/models-mcp-server/pkg/models"
)

func main() {
	// Example: Using Enhanced Model Registry
	ctx := context.Background()

	// Initialize cache (simple memory cache for example)
	memoryCache := cache.NewMemoryCache(1000, 1*time.Hour)

	// Initialize vector database (would be real Qdrant in production)
	// vectorDB := vectordb.NewQdrantClient(&vectordb.QdrantConfig{
	// 	Host: "localhost",
	// 	Port: 6333,
	// })
	// Note: Disabled for demo simplicity

	// Initialize GitHub client
	githubClient := github.NewClient(github.Config{
		Token: "your-github-token",
	})

	// Create enhanced model registry (simplified for demo)
	registryConfig := models.RegistryConfig{
		Cache:                      memoryCache,
		VectorDB:                   nil, // Disable vector DB for this demo
		GitHubClient:               githubClient,
		EnableDiscovery:            false, // Disable for demo
		EnablePerformanceTracking:  true,
		EnableUsageTracking:        true,
		EnableHealthMonitoring:     true,
		EnableIntelligentSelection: true,
		DiscoveryInterval:          1 * time.Hour,
		PerformanceRetentionDays:   30,
		UsageRetentionDays:         90,
		EventQueueSize:             1000,
		MaxConcurrentOperations:    10,
	}

	registry := models.NewExtendedModelRegistry(registryConfig)
	defer registry.Close()

	// Add event listener
	registry.AddUpdateListener(func(event models.RegistryEvent) {
		fmt.Printf("Registry Event: %s - %s (%s)\n",
			event.Type, event.ModelID, event.Severity)
	})

	// Example 1: Get all models with filtering
	fmt.Println("=== Example 1: Filtered Model Search ===")
	filters := models.ModelFilters{
		Provider:        github.ProviderOpenAI,
		MinQualityScore: 8.0,
		MaxCostPer1M:    10.0,
		SortBy:          "quality_score",
		SortOrder:       "desc",
		Limit:           5,
	}

	enhancedModels, err := registry.GetAllModels(ctx, filters)
	if err != nil {
		log.Printf("Error getting filtered models: %v", err)
	} else {
		fmt.Printf("Found %d models matching criteria:\n", len(enhancedModels))
		for _, model := range enhancedModels {
			fmt.Printf("- %s (Quality: %.1f, Health: %s)\n",
				model.Name, model.QualityScore, model.HealthStatus)
		}
	}

	// Example 2: Intelligent model selection
	fmt.Println("\n=== Example 2: Intelligent Model Selection ===")
	criteria := models.SelectionCriteria{
		UseCase: "code_generation",
		RequiredCapabilities: []github.ModelCapability{
			github.CapabilityCodeGeneration,
			github.CapabilityTextGeneration,
		},
		MaxCostPer1MTokens: 15.0,
		MaxLatency:         5 * time.Second,
		MinQualityScore:    7.0,
		MinReliability:     0.9,
		PreferredProviders: []github.ModelProvider{
			github.ProviderOpenAI,
			github.ProviderAnthropic,
		},
		PriorityWeights: map[string]float64{
			"cost":    0.3,
			"quality": 0.5,
			"speed":   0.2,
		},
		UserID: "example-user",
	}

	selectedModel, score, err := registry.SelectOptimalModel(ctx, criteria)
	if err != nil {
		log.Printf("Error selecting optimal model: %v", err)
	} else {
		fmt.Printf("Selected Model: %s (Score: %.2f)\n", selectedModel.Name, score)
		fmt.Printf("Quality: %.1f, Cost: %.2f/1M tokens\n",
			selectedModel.QualityScore, selectedModel.InputPricing.Per1MTokens)
	}

	// Example 3: User preferences and recommendations
	fmt.Println("\n=== Example 3: User Preferences & Recommendations ===")
	userPrefs := &models.UserPreferences{
		UserID: "example-user",
		PreferredProviders: []github.ModelProvider{
			github.ProviderOpenAI,
			github.ProviderAnthropic,
		},
		CostSensitivity:  0.7, // High cost sensitivity
		QualityThreshold: 8.0, // High quality requirement
		LatencyTolerance: 3 * time.Second,
		CustomWeights: map[string]float64{
			"cost":    0.4,
			"quality": 0.4,
			"speed":   0.2,
		},
	}

	err = registry.UpdateUserPreferences(ctx, userPrefs)
	if err != nil {
		log.Printf("Error updating user preferences: %v", err)
	}

	recommendations, err := registry.GetModelRecommendations(ctx, "example-user", "content_creation", 3)
	if err != nil {
		log.Printf("Error getting recommendations: %v", err)
	} else {
		fmt.Printf("Top %d recommendations for content creation:\n", len(recommendations))
		for i, model := range recommendations {
			fmt.Printf("%d. %s (Quality: %.1f, Cost: %.2f/1M)\n",
				i+1, model.Name, model.QualityScore,
				model.InputPricing.Per1MTokens)
		}
	}

	// Example 4: Performance tracking
	fmt.Println("\n=== Example 4: Performance Tracking ===")
	if len(enhancedModels) > 0 {
		testModel := enhancedModels[0]

		// Simulate performance measurement
		measurement := models.PerformanceMeasurement{
			Timestamp:       time.Now(),
			Latency:         2500 * time.Millisecond,
			TokensInput:     150,
			TokensOutput:    300,
			Success:         true,
			UseCase:         "code_generation",
			UserID:          "example-user",
			ResponseQuality: 8.5,
		}

		err = registry.UpdateModelPerformance(ctx, testModel.ID, measurement)
		if err != nil {
			log.Printf("Error updating performance: %v", err)
		} else {
			fmt.Printf("Updated performance for %s\n", testModel.Name)
		}
	}

	// Example 5: Model health monitoring
	fmt.Println("\n=== Example 5: Health Monitoring ===")
	for _, model := range enhancedModels[:min(3, len(enhancedModels))] {
		fmt.Printf("Model: %s\n", model.Name)
		fmt.Printf("  Health: %s (Score: %.2f)\n", model.HealthStatus, model.HealthScore)
		fmt.Printf("  Reliability: %.2f%%\n", model.ReliabilityScore*100)
		fmt.Printf("  Last Used: %s\n", model.LastUsed.Format("2006-01-02 15:04:05"))
		fmt.Printf("  Usage Count: %d\n", model.UsageCount)
		fmt.Println()
	}

	fmt.Println("=== Registry Demo Completed ===")
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
