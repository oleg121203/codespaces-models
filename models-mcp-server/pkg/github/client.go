package github

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"

	"github.com/redis/go-redis/v9"
)

// Client represents the enhanced GitHub API client
type Client struct {
	httpClient *http.Client
	token      string
	baseURL    string
	cache      *redis.Client
}

// Config represents GitHub client configuration
type Config struct {
	Token   string
	BaseURL string
	Cache   *redis.Client
	Timeout time.Duration
}

// NewClient creates a new enhanced GitHub API client
func NewClient(config Config) *Client {
	if config.BaseURL == "" {
		config.BaseURL = "https://api.github.com"
	}
	if config.Timeout == 0 {
		config.Timeout = 60 * time.Second
	}

	return &Client{
		httpClient: &http.Client{Timeout: config.Timeout},
		token:      config.Token,
		baseURL:    config.BaseURL,
		cache:      config.Cache,
	}
}

// GitHubAPIResponse represents a generic GitHub API response
type GitHubAPIResponse struct {
	Data       json.RawMessage `json:"data,omitempty"`
	Message    string          `json:"message,omitempty"`
	StatusCode int             `json:"-"`
	Headers    http.Header     `json:"-"`
}

// makeRequest makes an authenticated request to the GitHub API
func (c *Client) makeRequest(ctx context.Context, method, endpoint string, body []byte) (*GitHubAPIResponse, error) {
	url := fmt.Sprintf("%s%s", c.baseURL, endpoint)

	req, err := http.NewRequestWithContext(ctx, method, url, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}

	// Add authentication
	if c.token != "" {
		req.Header.Set("Authorization", fmt.Sprintf("Bearer %s", c.token))
	}
	req.Header.Set("Accept", "application/vnd.github+json")
	req.Header.Set("X-GitHub-Api-Version", "2022-11-28")

	resp, err := c.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()

	responseBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, fmt.Errorf("failed to read response: %w", err)
	}

	response := &GitHubAPIResponse{
		StatusCode: resp.StatusCode,
		Headers:    resp.Header,
	}

	if resp.StatusCode >= 400 {
		var errorResp struct {
			Message string `json:"message"`
		}
		if err := json.Unmarshal(responseBody, &errorResp); err == nil {
			response.Message = errorResp.Message
		}
		return response, fmt.Errorf("GitHub API error %d: %s", resp.StatusCode, response.Message)
	}

	response.Data = responseBody
	return response, nil
}

// Health checks the GitHub API connectivity
func (c *Client) Health(ctx context.Context) error {
	_, err := c.makeRequest(ctx, "GET", "/", nil)
	return err
}
