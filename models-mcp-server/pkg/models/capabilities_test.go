package models

import (
	"context"
	"log"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
)

func TestCapabilityAnalyzer_AnalyzeModel(t *testing.T) {
	models := []Model{
		{
			ID:           "test-model",
			Name:         "Test Model",
			Provider:     "test",
			Type:         "text",
			MaxTokens:    4096,
			InputPrice:   0.00005, // Low price for cost-effective capability
			OutputPrice:  0.00005,
			Capabilities: []string{"text-generation", "reasoning"},
			Rating:       4.6,                    // High rating for high-quality capability
			Latency:      400 * time.Millisecond, // Low latency
		},
	}

	analyzer := NewCapabilityAnalyzer(models, log.Default())

	result, err := analyzer.AnalyzeModel(context.Background(), "test-model")

	assert.NoError(t, err)
	assert.Equal(t, "test-model", result.ModelID)
	assert.Equal(t, "reasoning", result.Category)
	assert.Contains(t, result.Capabilities, "text-generation")
	assert.Contains(t, result.Capabilities, "reasoning")
	assert.Contains(t, result.Capabilities, "low-latency")
	assert.Contains(t, result.Capabilities, "high-quality")
	assert.Contains(t, result.Capabilities, "cost-effective")
}

func TestCapabilityAnalyzer_AnalyzeModel_NotFound(t *testing.T) {
	models := []Model{}
	analyzer := NewCapabilityAnalyzer(models, log.Default())

	_, err := analyzer.AnalyzeModel(context.Background(), "nonexistent")

	assert.Error(t, err)
	assert.Contains(t, err.Error(), "not found")
}

func TestCapabilityAnalyzer_GetModelsByCapability(t *testing.T) {
	models := []Model{
		{
			ID:           "model1",
			Name:         "Model 1",
			Provider:     "test",
			Type:         "text",
			Capabilities: []string{"text-generation"},
		},
		{
			ID:           "model2",
			Name:         "Model 2",
			Provider:     "test",
			Type:         "vision",
			Capabilities: []string{"vision"},
		},
	}

	analyzer := NewCapabilityAnalyzer(models, log.Default())

	modelIDs, err := analyzer.GetModelsByCapability(context.Background(), "text-generation", 0.8)

	assert.NoError(t, err)
	assert.Contains(t, modelIDs, "model1")
	assert.NotContains(t, modelIDs, "model2")
}

func TestContainsString(t *testing.T) {
	slice := []string{"apple", "banana", "cherry"}

	assert.True(t, containsString(slice, "banana"))
	assert.False(t, containsString(slice, "grape"))
}

func TestCapabilityAnalyzer_DetermineCategory(t *testing.T) {
	analyzer := &CapabilityAnalyzer{}

	tests := []struct {
		name     string
		result   *AnalysisResult
		expected string
	}{
		{
			name: "multimodal",
			result: &AnalysisResult{
				Capabilities: map[string]float64{"multimodal": 0.8},
			},
			expected: "multimodal",
		},
		{
			name: "vision",
			result: &AnalysisResult{
				Capabilities: map[string]float64{"vision": 0.8},
			},
			expected: "vision",
		},
		{
			name: "coding",
			result: &AnalysisResult{
				Capabilities: map[string]float64{"code-generation": 0.8},
			},
			expected: "coding",
		},
		{
			name: "general",
			result: &AnalysisResult{
				Capabilities: map[string]float64{"text-generation": 0.5},
			},
			expected: "general",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			category := analyzer.determineCategory(tt.result)
			assert.Equal(t, tt.expected, category)
		})
	}
}
