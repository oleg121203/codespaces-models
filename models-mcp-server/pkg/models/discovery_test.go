package models

import (
	"context"
	"log"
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

	service := NewDiscoveryService(providers, mockCache, log.Default())

	config := DiscoveryConfig{
		EnabledProviders: []string{"test"},
		CacheTTL:         time.Hour,
		MaxRetries:       3,
	}

	models, err := service.DiscoverModels(context.Background(), config)

	assert.NoError(t, err)
	assert.Len(t, models, 1)
	assert.Equal(t, "test-model", models[0].ID)
	assert.True(t, models[0].Available)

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

	service := NewDiscoveryService(nil, mockCache, log.Default())

	models, err := service.GetCachedModels(context.Background())

	assert.NoError(t, err)
	assert.Len(t, models, 1)
	assert.Equal(t, "cached-model", models[0].ID)

	mockCache.AssertExpectations(t)
}

func TestDiscoveryService_ValidateModel(t *testing.T) {
	mockProvider := new(MockProvider)
	mockCache := new(MockCache)

	providers := map[string]Provider{
		"test": mockProvider,
	}

	cachedModels := []DiscoveredModel{
		{
			Model: Model{
				ID:       "test-model",
				Name:     "Test Model",
				Provider: "test",
			},
			DiscoveredAt: time.Now().Add(-time.Hour),
			LastChecked:  time.Now().Add(-time.Hour),
			Available:    true,
		},
	}

	// Mock cache get
	mockCache.On("Get", "discovered_models", mock.Anything).Run(func(args mock.Arguments) {
		target := args[1].(*[]DiscoveredModel)
		*target = cachedModels
	}).Return(nil)

	// Mock provider validation
	mockProvider.On("GetModels", mock.Anything).Return([]Model{}, nil)

	// Mock cache update
	mockCache.On("Set", "discovered_models", mock.Anything, time.Hour).Return(nil)

	service := NewDiscoveryService(providers, mockCache, log.Default())

	model, err := service.ValidateModel(context.Background(), "test-model")

	assert.NoError(t, err)
	assert.Equal(t, "test-model", model.ID)
	assert.True(t, model.Available)
	assert.WithinDuration(t, time.Now(), model.LastChecked, time.Second)

	mockProvider.AssertExpectations(t)
	mockCache.AssertExpectations(t)
}
