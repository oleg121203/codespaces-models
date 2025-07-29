package models

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

// GitHubProvider implements the Provider interface for GitHub Models
type GitHubProvider struct {
	baseURL string
	token   string
	client  *http.Client
}

// NewGitHubProvider creates a new GitHub Models provider
func NewGitHubProvider(token string) *GitHubProvider {
	return &GitHubProvider{
		baseURL: "https://models.inference.ai.azure.com",
		token:   token,
		client:  &http.Client{Timeout: 60 * time.Second},
	}
}

// GitHubModelsResponse represents the response from GitHub Models API
type GitHubModelsResponse struct {
	Data []GitHubModel `json:"data"`
}

// GitHubModel represents a model from GitHub Models API
type GitHubModel struct {
	ID          string   `json:"id"`
	Object      string   `json:"object"`
	Created     int64    `json:"created"`
	OwnedBy     string   `json:"owned_by"`
	Capabilities []string `json:"capabilities,omitempty"`
}

// GitHubChatRequest represents a chat request to GitHub Models
type GitHubChatRequest struct {
	Model       string                   `json:"model"`
	Messages    []GitHubMessage          `json:"messages"`
	Temperature *float64                 `json:"temperature,omitempty"`
	MaxTokens   *int                     `json:"max_tokens,omitempty"`
	TopP        *float64                 `json:"top_p,omitempty"`
	Stream      bool                     `json:"stream,omitempty"`
	Tools       []GitHubTool             `json:"tools,omitempty"`
}

// GitHubMessage represents a message in GitHub Models format
type GitHubMessage struct {
	Role    string                 `json:"role"`
	Content interface{}            `json:"content"`
}

// GitHubTool represents a tool in GitHub Models format
type GitHubTool struct {
	Type     string                 `json:"type"`
	Function map[string]interface{} `json:"function"`
}

// GitHubChatResponse represents the response from GitHub Models chat API
type GitHubChatResponse struct {
	ID      string              `json:"id"`
	Object  string              `json:"object"`
	Created int64               `json:"created"`
	Model   string              `json:"model"`
	Choices []GitHubChoice      `json:"choices"`
	Usage   GitHubUsage         `json:"usage"`
}

// GitHubChoice represents a choice in the response
type GitHubChoice struct {
	Index        int                    `json:"index"`
	Message      GitHubMessage          `json:"message"`
	FinishReason string                 `json:"finish_reason"`
}

// GitHubUsage represents token usage
type GitHubUsage struct {
	PromptTokens     int `json:"prompt_tokens"`
	CompletionTokens int `json:"completion_tokens"`
	TotalTokens      int `json:"total_tokens"`
}

// GetModels retrieves available models from GitHub
func (gp *GitHubProvider) GetModels(ctx context.Context) ([]Model, error) {
	req, err := http.NewRequestWithContext(ctx, "GET", gp.baseURL+"/v1/models", nil)
	if err != nil {
		return nil, err
	}

	req.Header.Set("Authorization", "Bearer "+gp.token)
	req.Header.Set("Content-Type", "application/json")

	resp, err := gp.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("GitHub Models API error: %d", resp.StatusCode)
	}

	var modelsResp GitHubModelsResponse
	if err := json.NewDecoder(resp.Body).Decode(&modelsResp); err != nil {
		return nil, err
	}

	models := make([]Model, 0, len(modelsResp.Data))
	for _, gm := range modelsResp.Data {
		model := Model{
			ID:       gm.ID,
			Name:     gm.ID,
			Provider: "github",
			Type:     gp.determineModelType(gm.ID),
			Capabilities: gp.determineCapabilities(gm.ID),
			MaxTokens: gp.getMaxTokens(gm.ID),
			InputPrice:  gp.getPricing(gm.ID, "input"),
			OutputPrice: gp.getPricing(gm.ID, "output"),
			Metadata: map[string]string{
				"owned_by": gm.OwnedBy,
				"object":   gm.Object,
			},
		}
		models = append(models, model)
	}

	return models, nil
}

// Inference performs inference using GitHub Models
func (gp *GitHubProvider) Inference(ctx context.Context, req InferenceRequest) (*InferenceResponse, error) {
	start := time.Now()

	githubReq := gp.convertToGitHubRequest(req)
	
	reqBody, err := json.Marshal(githubReq)
	if err != nil {
		return nil, err
	}

	httpReq, err := http.NewRequestWithContext(ctx, "POST", gp.baseURL+"/v1/chat/completions", bytes.NewBuffer(reqBody))
	if err != nil {
		return nil, err
	}

	httpReq.Header.Set("Authorization", "Bearer "+gp.token)
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := gp.client.Do(httpReq)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		return nil, fmt.Errorf("GitHub Models API error %d: %s", resp.StatusCode, string(body))
	}

	var githubResp GitHubChatResponse
	if err := json.NewDecoder(resp.Body).Decode(&githubResp); err != nil {
		return nil, err
	}

	return gp.convertToInferenceResponse(githubResp, time.Since(start)), nil
}

// Stream performs streaming inference (placeholder implementation)
func (gp *GitHubProvider) Stream(ctx context.Context, req InferenceRequest) (<-chan InferenceResponse, error) {
	// This would implement server-sent events streaming
	// For now, return a simple channel with the complete response
	ch := make(chan InferenceResponse, 1)
	
	response, err := gp.Inference(ctx, req)
	if err != nil {
		close(ch)
		return ch, err
	}
	
	ch <- *response
	close(ch)
	
	return ch, nil
}

func (gp *GitHubProvider) convertToGitHubRequest(req InferenceRequest) GitHubChatRequest {
	githubReq := GitHubChatRequest{
		Model:    req.Model,
		Messages: make([]GitHubMessage, len(req.Messages)),
		Stream:   req.Stream,
	}

	// Convert messages
	for i, msg := range req.Messages {
		githubMsg := GitHubMessage{
			Role: msg.Role,
		}

		// Handle multimodal content
		if len(msg.Images) > 0 {
			content := []map[string]interface{}{
				{
					"type": "text",
					"text": msg.Content,
				},
			}
			for _, img := range msg.Images {
				content = append(content, map[string]interface{}{
					"type": "image_url",
					"image_url": map[string]string{
						"url": "data:image/jpeg;base64," + img,
					},
				})
			}
			githubMsg.Content = content
		} else {
			githubMsg.Content = msg.Content
		}

		githubReq.Messages[i] = githubMsg
	}

	// Set parameters
	if req.Parameters != nil {
		if temp, ok := req.Parameters["temperature"].(float64); ok {
			githubReq.Temperature = &temp
		}
		if maxTokens, ok := req.Parameters["max_tokens"].(float64); ok {
			tokens := int(maxTokens)
			githubReq.MaxTokens = &tokens
		}
		if topP, ok := req.Parameters["top_p"].(float64); ok {
			githubReq.TopP = &topP
		}
	}

	// Convert tools
	if len(req.Tools) > 0 {
		githubReq.Tools = make([]GitHubTool, len(req.Tools))
		for i, tool := range req.Tools {
			githubReq.Tools[i] = GitHubTool{
				Type: tool.Type,
				Function: map[string]interface{}{
					"name":        tool.Function.Name,
					"description": tool.Function.Description,
					"parameters":  tool.Function.Parameters,
				},
			}
		}
	}

	return githubReq
}

func (gp *GitHubProvider) convertToInferenceResponse(resp GitHubChatResponse, latency time.Duration) *InferenceResponse {
	var content string
	var toolCalls []ToolCall

	if len(resp.Choices) > 0 {
		choice := resp.Choices[0]
		if contentStr, ok := choice.Message.Content.(string); ok {
			content = contentStr
		}
		// Handle tool calls if present
	}

	return &InferenceResponse{
		ID:      resp.ID,
		Model:   resp.Model,
		Content: content,
		Usage: Usage{
			InputTokens:  resp.Usage.PromptTokens,
			OutputTokens: resp.Usage.CompletionTokens,
			TotalTokens:  resp.Usage.TotalTokens,
		},
		ToolCalls: toolCalls,
		Latency:   latency,
		Cost:      gp.calculateCost(resp.Model, resp.Usage),
		Metadata: map[string]interface{}{
			"finish_reason": resp.Choices[0].FinishReason,
			"created":       resp.Created,
		},
	}
}

func (gp *GitHubProvider) determineModelType(modelID string) string {
	// Determine model type based on model ID
	switch {
	case contains(modelID, "gpt-4o"):
		return "multimodal"
	case contains(modelID, "gpt-4"):
		return "text"
	case contains(modelID, "claude"):
		return "text"
	case contains(modelID, "mistral"):
		return "text"
	case contains(modelID, "embedding"):
		return "embedding"
	default:
		return "text"
	}
}

func (gp *GitHubProvider) determineCapabilities(modelID string) []string {
	capabilities := []string{"text"}
	
	if contains(modelID, "gpt-4o") {
		capabilities = append(capabilities, "vision", "function_calling", "streaming")
	} else if contains(modelID, "gpt-4") {
		capabilities = append(capabilities, "function_calling", "streaming")
	} else if contains(modelID, "claude") {
		capabilities = append(capabilities, "function_calling", "streaming")
	}
	
	return capabilities
}

func (gp *GitHubProvider) getMaxTokens(modelID string) int {
	// Return max tokens based on model
	switch {
	case contains(modelID, "gpt-4o"):
		return 128000
	case contains(modelID, "gpt-4"):
		return 8192
	case contains(modelID, "claude-3"):
		return 200000
	case contains(modelID, "mistral"):
		return 32000
	default:
		return 4096
	}
}

func (gp *GitHubProvider) getPricing(modelID, tokenType string) float64 {
	// Simplified pricing - in practice, this would come from a configuration
	pricing := map[string]map[string]float64{
		"gpt-4o-mini": {"input": 0.15, "output": 0.60},
		"gpt-4o":      {"input": 5.00, "output": 15.00},
		"claude-3.5-sonnet": {"input": 3.00, "output": 15.00},
		"mistral-large": {"input": 2.00, "output": 6.00},
	}
	
	if modelPricing, exists := pricing[modelID]; exists {
		return modelPricing[tokenType] / 1000.0 // Convert to per-token pricing
	}
	
	return 0.0
}

func (gp *GitHubProvider) calculateCost(modelID string, usage GitHubUsage) float64 {
	inputPrice := gp.getPricing(modelID, "input")
	outputPrice := gp.getPricing(modelID, "output")
	
	return (float64(usage.PromptTokens) * inputPrice) + (float64(usage.CompletionTokens) * outputPrice)
}

func contains(s, substr string) bool {
	return len(s) >= len(substr) && s[:len(substr)] == substr || 
		   len(s) > len(substr) && s[len(s)-len(substr):] == substr ||
		   (len(s) > len(substr) && findInString(s, substr))
}

func findInString(s, substr string) bool {
	for i := 0; i <= len(s)-len(substr); i++ {
		if s[i:i+len(substr)] == substr {
			return true
		}
	}
	return false
}
