package github

import (
	"context"
	"fmt"
	"strings"
	"time"
)

// CapabilityAnalyzer analyzes and tests model capabilities
type CapabilityAnalyzer struct {
	client   *Client
	registry *ModelsRegistry
}

// NewCapabilityAnalyzer creates a new capability analyzer
func NewCapabilityAnalyzer(client *Client, registry *ModelsRegistry) *CapabilityAnalyzer {
	return &CapabilityAnalyzer{
		client:   client,
		registry: registry,
	}
}

// CapabilityTest represents a test for a specific capability
type CapabilityTest struct {
	Capability             ModelCapability `json:"capability"`
	TestName               string          `json:"test_name"`
	Description            string          `json:"description"`
	TestPrompt             string          `json:"test_prompt"`
	ExpectedResponseFormat string          `json:"expected_response_format"`
	TestImage              string          `json:"test_image,omitempty"` // Base64 encoded image for vision tests
	Timeout                time.Duration   `json:"timeout"`
}

// CapabilityTestResult represents the result of a capability test
type CapabilityTestResult struct {
	Test       CapabilityTest `json:"test"`
	ModelID    string         `json:"model_id"`
	Success    bool           `json:"success"`
	Response   string         `json:"response"`
	Error      string         `json:"error,omitempty"`
	Latency    time.Duration  `json:"latency"`
	TokensUsed int            `json:"tokens_used"`
	TestedAt   time.Time      `json:"tested_at"`
	Score      float64        `json:"score"` // 0-10 quality score
}

// ModelCapabilityProfile represents a comprehensive capability profile for a model
type ModelCapabilityProfile struct {
	ModelID              string                 `json:"model_id"`
	TestResults          []CapabilityTestResult `json:"test_results"`
	OverallScore         float64                `json:"overall_score"`
	VerifiedCapabilities []ModelCapability      `json:"verified_capabilities"`
	FailedCapabilities   []ModelCapability      `json:"failed_capabilities"`
	PerformanceMetrics   PerformanceMetrics     `json:"performance_metrics"`
	LastAnalyzed         time.Time              `json:"last_analyzed"`
	Recommendations      []string               `json:"recommendations"`
}

// PerformanceMetrics represents performance metrics for a model
type PerformanceMetrics struct {
	AverageLatency         time.Duration `json:"average_latency"`
	MedianLatency          time.Duration `json:"median_latency"`
	P95Latency             time.Duration `json:"p95_latency"`
	AverageTokensPerSecond float64       `json:"average_tokens_per_second"`
	SuccessRate            float64       `json:"success_rate"`
	QualityScore           float64       `json:"quality_score"`
	ReliabilityScore       float64       `json:"reliability_score"`
}

// GetDefaultCapabilityTests returns a set of default capability tests
func (c *CapabilityAnalyzer) GetDefaultCapabilityTests() []CapabilityTest {
	return []CapabilityTest{
		// Text Generation Tests
		{
			Capability:             CapabilityTextGeneration,
			TestName:               "basic_text_generation",
			Description:            "Tests basic text generation capability",
			TestPrompt:             "Write a short paragraph about artificial intelligence.",
			ExpectedResponseFormat: "coherent paragraph",
			Timeout:                30 * time.Second,
		},
		{
			Capability:             CapabilityTextGeneration,
			TestName:               "creative_writing",
			Description:            "Tests creative writing capability",
			TestPrompt:             "Write a haiku about programming.",
			ExpectedResponseFormat: "3-line haiku format",
			Timeout:                30 * time.Second,
		},

		// Code Generation Tests
		{
			Capability:             CapabilityCodeGeneration,
			TestName:               "python_function",
			Description:            "Tests Python code generation",
			TestPrompt:             "Write a Python function to calculate the fibonacci sequence.",
			ExpectedResponseFormat: "valid Python function",
			Timeout:                30 * time.Second,
		},
		{
			Capability:             CapabilityCodeGeneration,
			TestName:               "javascript_function",
			Description:            "Tests JavaScript code generation",
			TestPrompt:             "Write a JavaScript function to sort an array of objects by name.",
			ExpectedResponseFormat: "valid JavaScript function",
			Timeout:                30 * time.Second,
		},

		// Function Calling Tests
		{
			Capability:             CapabilityFunctionCalling,
			TestName:               "tool_usage",
			Description:            "Tests function calling capability",
			TestPrompt:             "Call a function to get the current weather in New York. Available function: get_weather(city: string)",
			ExpectedResponseFormat: "function call with parameters",
			Timeout:                30 * time.Second,
		},

		// Vision Tests
		{
			Capability:             CapabilityVision,
			TestName:               "image_description",
			Description:            "Tests image understanding capability",
			TestPrompt:             "Describe what you see in this image.",
			ExpectedResponseFormat: "detailed image description",
			TestImage:              "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", // 1x1 pixel test image
			Timeout:                45 * time.Second,
		},

		// Embeddings Tests
		{
			Capability:             CapabilityEmbeddings,
			TestName:               "text_embeddings",
			Description:            "Tests text embedding generation",
			TestPrompt:             "Generate embeddings for: 'artificial intelligence and machine learning'",
			ExpectedResponseFormat: "numerical vector",
			Timeout:                30 * time.Second,
		},
	}
}

// AnalyzeModel performs comprehensive capability analysis for a model
func (c *CapabilityAnalyzer) AnalyzeModel(ctx context.Context, modelID string) (*ModelCapabilityProfile, error) {
	// Get model information
	model, err := c.registry.GetModel(ctx, modelID)
	if err != nil {
		return nil, fmt.Errorf("failed to get model info: %w", err)
	}

	// Get capability tests
	tests := c.GetDefaultCapabilityTests()

	// Filter tests based on model's claimed capabilities
	filteredTests := []CapabilityTest{}
	for _, test := range tests {
		for _, cap := range model.Capabilities {
			if cap == test.Capability {
				filteredTests = append(filteredTests, test)
				break
			}
		}
	}

	// Run tests
	var results []CapabilityTestResult
	for _, test := range filteredTests {
		result := c.runCapabilityTest(ctx, modelID, test)
		results = append(results, result)
	}

	// Analyze results
	profile := &ModelCapabilityProfile{
		ModelID:      modelID,
		TestResults:  results,
		LastAnalyzed: time.Now(),
	}

	// Calculate metrics
	profile.OverallScore = c.calculateOverallScore(results)
	profile.VerifiedCapabilities, profile.FailedCapabilities = c.categorizeCapabilities(results)
	profile.PerformanceMetrics = c.calculatePerformanceMetrics(results)
	profile.Recommendations = c.generateRecommendations(profile)

	return profile, nil
}

// runCapabilityTest runs a single capability test against a model
func (c *CapabilityAnalyzer) runCapabilityTest(ctx context.Context, modelID string, test CapabilityTest) CapabilityTestResult {
	result := CapabilityTestResult{
		Test:     test,
		ModelID:  modelID,
		TestedAt: time.Now(),
	}

	// Create timeout context
	testCtx, cancel := context.WithTimeout(ctx, test.Timeout)
	defer cancel()

	start := time.Now()

	// Simulate API call to test the model
	// In real implementation, this would make actual API calls to GitHub Models
	response, err := c.simulateModelCall(testCtx, modelID, test)

	result.Latency = time.Since(start)

	if err != nil {
		result.Success = false
		result.Error = err.Error()
		result.Score = 0
	} else {
		result.Success = true
		result.Response = response
		result.Score = c.scoreResponse(test, response)
		result.TokensUsed = c.estimateTokenCount(test.TestPrompt, response)
	}

	return result
}

// simulateModelCall simulates calling a model for testing
func (c *CapabilityAnalyzer) simulateModelCall(ctx context.Context, modelID string, test CapabilityTest) (string, error) {
	// This is a simulation for demonstration
	// In real implementation, this would make actual API calls

	switch test.Capability {
	case CapabilityTextGeneration:
		if test.TestName == "basic_text_generation" {
			return "Artificial intelligence (AI) represents a transformative technology that enables machines to perform tasks requiring human-like intelligence, including learning, reasoning, and problem-solving.", nil
		}
		if test.TestName == "creative_writing" {
			return "Code flows like streams,\nLogic branches through the night,\nBugs become features.", nil
		}

	case CapabilityCodeGeneration:
		if test.TestName == "python_function" {
			return `def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)`, nil
		}
		if test.TestName == "javascript_function" {
			return `function sortByName(arr) {
    return arr.sort((a, b) => a.name.localeCompare(b.name));
}`, nil
		}

	case CapabilityFunctionCalling:
		return `{"function_call": {"name": "get_weather", "arguments": {"city": "New York"}}}`, nil

	case CapabilityVision:
		return "I can see a small white square image, which appears to be a minimal test image with a white background.", nil

	case CapabilityEmbeddings:
		return "[0.1, -0.3, 0.7, 0.2, -0.1, ...]", nil
	}

	return "", fmt.Errorf("capability %s not supported by model %s", test.Capability, modelID)
}

// scoreResponse scores the quality of a model's response
func (c *CapabilityAnalyzer) scoreResponse(test CapabilityTest, response string) float64 {
	// Simple scoring based on response characteristics
	score := 5.0 // Base score

	// Check if response is empty
	if strings.TrimSpace(response) == "" {
		return 0.0
	}

	// Score based on capability type
	switch test.Capability {
	case CapabilityTextGeneration:
		// Score based on response length and coherence
		if len(response) > 50 {
			score += 2.0
		}
		if !strings.Contains(response, "error") && !strings.Contains(response, "cannot") {
			score += 2.0
		}

	case CapabilityCodeGeneration:
		// Score based on code quality indicators
		if strings.Contains(response, "def ") || strings.Contains(response, "function ") {
			score += 2.0
		}
		if strings.Contains(response, "{") && strings.Contains(response, "}") {
			score += 1.0
		}

	case CapabilityFunctionCalling:
		// Score based on function call format
		if strings.Contains(response, "function_call") || strings.Contains(response, "get_weather") {
			score += 3.0
		}

	case CapabilityVision:
		// Score based on descriptive content
		if len(response) > 20 && !strings.Contains(response, "cannot see") {
			score += 3.0
		}

	case CapabilityEmbeddings:
		// Score based on numerical format
		if strings.Contains(response, "[") && strings.Contains(response, "]") {
			score += 3.0
		}
	}

	// Cap at 10.0
	if score > 10.0 {
		score = 10.0
	}

	return score
}

// estimateTokenCount estimates token count for a request/response pair
func (c *CapabilityAnalyzer) estimateTokenCount(prompt, response string) int {
	// Simple estimation: ~4 characters per token
	return (len(prompt) + len(response)) / 4
}

// calculateOverallScore calculates the overall capability score for a model
func (c *CapabilityAnalyzer) calculateOverallScore(results []CapabilityTestResult) float64 {
	if len(results) == 0 {
		return 0.0
	}

	totalScore := 0.0
	successCount := 0

	for _, result := range results {
		if result.Success {
			totalScore += result.Score
			successCount++
		}
	}

	if successCount == 0 {
		return 0.0
	}

	return totalScore / float64(successCount)
}

// categorizeCapabilities separates verified and failed capabilities
func (c *CapabilityAnalyzer) categorizeCapabilities(results []CapabilityTestResult) ([]ModelCapability, []ModelCapability) {
	verified := []ModelCapability{}
	failed := []ModelCapability{}
	capabilityResults := make(map[ModelCapability][]bool)

	// Group results by capability
	for _, result := range results {
		cap := result.Test.Capability
		capabilityResults[cap] = append(capabilityResults[cap], result.Success)
	}

	// Determine if each capability is verified or failed
	for capability, successes := range capabilityResults {
		successCount := 0
		for _, success := range successes {
			if success {
				successCount++
			}
		}

		// Capability is verified if >50% of tests pass
		if float64(successCount)/float64(len(successes)) > 0.5 {
			verified = append(verified, capability)
		} else {
			failed = append(failed, capability)
		}
	}

	return verified, failed
}

// calculatePerformanceMetrics calculates performance metrics from test results
func (c *CapabilityAnalyzer) calculatePerformanceMetrics(results []CapabilityTestResult) PerformanceMetrics {
	if len(results) == 0 {
		return PerformanceMetrics{}
	}

	var latencies []time.Duration
	var scores []float64
	successCount := 0
	totalTokens := 0
	totalTime := time.Duration(0)

	for _, result := range results {
		latencies = append(latencies, result.Latency)
		totalTime += result.Latency
		totalTokens += result.TokensUsed

		if result.Success {
			successCount++
			scores = append(scores, result.Score)
		}
	}

	// Calculate averages
	avgLatency := totalTime / time.Duration(len(results))
	successRate := float64(successCount) / float64(len(results))

	// Calculate median latency (simplified)
	medianLatency := avgLatency  // In real implementation, sort and pick middle
	p95Latency := avgLatency * 2 // Simplified P95 calculation

	// Calculate tokens per second
	var tokensPerSecond float64
	if totalTime > 0 {
		tokensPerSecond = float64(totalTokens) / totalTime.Seconds()
	}

	// Calculate quality scores
	var avgQualityScore float64
	if len(scores) > 0 {
		totalScore := 0.0
		for _, score := range scores {
			totalScore += score
		}
		avgQualityScore = totalScore / float64(len(scores))
	}

	return PerformanceMetrics{
		AverageLatency:         avgLatency,
		MedianLatency:          medianLatency,
		P95Latency:             p95Latency,
		AverageTokensPerSecond: tokensPerSecond,
		SuccessRate:            successRate,
		QualityScore:           avgQualityScore,
		ReliabilityScore:       successRate * 10, // Simple reliability score
	}
}

// generateRecommendations generates usage recommendations based on analysis
func (c *CapabilityAnalyzer) generateRecommendations(profile *ModelCapabilityProfile) []string {
	recommendations := []string{}

	// Performance-based recommendations
	if profile.PerformanceMetrics.AverageLatency > 5*time.Second {
		recommendations = append(recommendations, "Consider using this model for non-time-critical tasks due to higher latency")
	}

	if profile.PerformanceMetrics.SuccessRate < 0.8 {
		recommendations = append(recommendations, "Model may have reliability issues, consider testing thoroughly before production use")
	}

	// Capability-based recommendations
	for _, cap := range profile.VerifiedCapabilities {
		switch cap {
		case CapabilityCodeGeneration:
			recommendations = append(recommendations, "Excellent for code generation and programming assistance")
		case CapabilityVision:
			recommendations = append(recommendations, "Suitable for image analysis and visual understanding tasks")
		case CapabilityFunctionCalling:
			recommendations = append(recommendations, "Good for tool integration and function calling workflows")
		}
	}

	// Quality-based recommendations
	if profile.OverallScore >= 8.0 {
		recommendations = append(recommendations, "High-quality model suitable for production workloads")
	} else if profile.OverallScore >= 6.0 {
		recommendations = append(recommendations, "Good model for development and testing")
	} else {
		recommendations = append(recommendations, "Consider alternative models for better performance")
	}

	return recommendations
}

// CompareModels compares capability profiles of multiple models
func (c *CapabilityAnalyzer) CompareModels(ctx context.Context, modelIDs []string) (map[string]*ModelCapabilityProfile, error) {
	profiles := make(map[string]*ModelCapabilityProfile)

	for _, modelID := range modelIDs {
		profile, err := c.AnalyzeModel(ctx, modelID)
		if err != nil {
			return nil, fmt.Errorf("failed to analyze model %s: %w", modelID, err)
		}
		profiles[modelID] = profile
	}

	return profiles, nil
}

// GetCapabilityReport generates a comprehensive capability report
func (c *CapabilityAnalyzer) GetCapabilityReport(profile *ModelCapabilityProfile) string {
	report := fmt.Sprintf("Capability Analysis Report for %s\n", profile.ModelID)
	report += strings.Repeat("=", 50) + "\n\n"

	report += fmt.Sprintf("Overall Score: %.1f/10\n", profile.OverallScore)
	report += fmt.Sprintf("Last Analyzed: %s\n\n", profile.LastAnalyzed.Format("2006-01-02 15:04:05"))

	report += "Verified Capabilities:\n"
	for _, cap := range profile.VerifiedCapabilities {
		report += fmt.Sprintf("  ✓ %s\n", cap)
	}

	if len(profile.FailedCapabilities) > 0 {
		report += "\nFailed Capabilities:\n"
		for _, cap := range profile.FailedCapabilities {
			report += fmt.Sprintf("  ✗ %s\n", cap)
		}
	}

	report += "\nPerformance Metrics:\n"
	report += fmt.Sprintf("  Average Latency: %v\n", profile.PerformanceMetrics.AverageLatency)
	report += fmt.Sprintf("  Success Rate: %.1f%%\n", profile.PerformanceMetrics.SuccessRate*100)
	report += fmt.Sprintf("  Quality Score: %.1f/10\n", profile.PerformanceMetrics.QualityScore)

	if len(profile.Recommendations) > 0 {
		report += "\nRecommendations:\n"
		for _, rec := range profile.Recommendations {
			report += fmt.Sprintf("  • %s\n", rec)
		}
	}

	return report
}
