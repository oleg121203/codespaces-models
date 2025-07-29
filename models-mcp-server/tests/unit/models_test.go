package models

import (
	"context"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
)

// MockProvider for testing
type MockProvider struct {
	mock.Mock
}

func (m *MockProvider) GetModels(ctx context.Context) ([]Model, error) {
	args := m.Called(ctx)
	return args.Get(0).([]Model), args.Error(1)
}

func (m *MockProvider) Inference(ctx context.Context, req InferenceRequest) (*InferenceResponse, error) {
	args := m.Called(ctx, req)
	return args.Get(0).(*InferenceResponse), args.Error(1)
}

func (m *MockProvider) Stream(ctx context.Context, req InferenceRequest) (<-chan InferenceResponse, error) {
	args := m.Called(ctx, req)
	return args.Get(0).(<-chan InferenceResponse), args.Error(1)
}

// MockCache for testing
type MockCache struct {
	mock.Mock
}

func (m *MockCache) Set(key string, value interface{}, ttl time.Duration) error {
	args := m.Called(key, value, ttl)
	return args.Error(0)
}

func (m *MockCache) Get(key string, target interface{}) error {
	args := m.Called(key, target)
	return args.Error(0)
}

func (m *MockCache) Delete(key string) error {
	args := m.Called(key)
	return args.Error(0)
}

func (m *MockCache) Exists(key string) (bool, error) {
	args := m.Called(key)
	return args.Bool(0), args.Error(1)
}

func (m *MockCache) Clear() error {
	args := m.Called()
	return args.Error(0)
}

func (m *MockCache) Health() error {
	args := m.Called()
	return args.Error(0)
}

func TestCapabilityAnalyzer_AnalyzeModel(t *testing.T) {
	models := []Model{
		{
			ID:           "test-model",
			Name:         "Test Model",
			Provider:     "test",
			Type:         "text",
			MaxTokens:    4096,
			InputPrice:   0.001,
			OutputPrice:  0.002,
			Capabilities: []string{"text-generation", "reasoning"},
			Rating:       4.5,
			Latency:      500 * time.Millisecond,
		},
	}

	analyzer := NewCapabilityAnalyzer(models, nil)

	result, err := analyzer.AnalyzeModel(context.Background(), "test-model")

	assert.NoError(t, err)
	assert.Equal(t, "test-model", result.ModelID)
	assert.Equal(t, "reasoning", result.Category)
	assert.Contains(t, result.Capabilities, "text-generation")
	assert.Contains(t, result.Capabilities, "reasoning")
	assert.Contains(t, result.Capabilities, "low-latency")
	assert.Contains(t, result.Capabilities, "high-quality")
}

func TestCapabilityAnalyzer_AnalyzeModel_NotFound(t *testing.T) {
	models := []Model{}
	analyzer := NewCapabilityAnalyzer(models, nil)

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

	analyzer := NewCapabilityAnalyzer(models, nil)

	modelIDs, err := analyzer.GetModelsByCapability(context.Background(), "text-generation", 0.8)

	assert.NoError(t, err)
	assert.Contains(t, modelIDs, "model1")
	assert.NotContains(t, modelIDs, "model2")
}

func TestDiscoveryService_DiscoverModels(t *testing.T) {
	mockProvider := new(MockProvider)
	mockCache := new(MockCache)

	providers := map[string]Provider{
		"test": mockProvider,
	}

	expectedModels := []Model{
		{
			ID:       "test-model",
			Name:     "Test Model",
			Provider: "test",
		},
	}

	mockProvider.On("GetModels", mock.Anything).Return(expectedModels, nil)
	mockCache.On("Set", "discovered_models", mock.Anything, mock.Anything).Return(nil)

	service := NewDiscoveryService(providers, mockCache, nil)

	config := DiscoveryConfig{
		EnabledProviders: []string{"test"},
		CacheTTL:         time.Hour,
		MaxRetries:       3,
	}

	models, err := service.DiscoverModels(context.Background(), config)

	assert.NoError(t, err)
	assert.Len(t, models, 1)
	assert.Equal(t, "test-model", models[0].ID)

	mockProvider.AssertExpectations(t)
	mockCache.AssertExpectations(t)
}

func TestDiscoveryService_GetCachedModels(t *testing.T) {
	mockCache := new(MockCache)

	expectedModels := []DiscoveredModel{
		{
			Model: Model{
				ID:       "cached-model",
				Name:     "Cached Model",
				Provider: "test",
			},
			DiscoveredAt: time.Now(),
			Available:    true,
		},
	}

	mockCache.On("Get", "discovered_models", mock.Anything).Run(func(args mock.Arguments) {
		target := args[1].(*[]DiscoveredModel)
		*target = expectedModels
	}).Return(nil)

	service := NewDiscoveryService(nil, mockCache, nil)

	models, err := service.GetCachedModels(context.Background())

	assert.NoError(t, err)
	assert.Len(t, models, 1)
	assert.Equal(t, "cached-model", models[0].ID)

	mockCache.AssertExpectations(t)
}

func TestContainsString(t *testing.T) {
	slice := []string{"apple", "banana", "cherry"}

	assert.True(t, containsString(slice, "banana"))
	assert.False(t, containsString(slice, "grape"))
}
