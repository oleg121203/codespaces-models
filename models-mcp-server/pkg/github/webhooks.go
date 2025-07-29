package github

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

// WebhookHandler handles GitHub webhook events
type WebhookHandler struct {
	secret           string
	discoveryService *DiscoveryService
}

// NewWebhookHandler creates a new webhook handler
func NewWebhookHandler(secret string, discoveryService *DiscoveryService) *WebhookHandler {
	return &WebhookHandler{
		secret:           secret,
		discoveryService: discoveryService,
	}
}

// WebhookEvent represents a generic GitHub webhook event
type WebhookEvent struct {
	Action     string            `json:"action"`
	Number     int               `json:"number,omitempty"`
	Repository *Repository       `json:"repository,omitempty"`
	Sender     *GitHubUser       `json:"sender,omitempty"`
	Headers    map[string]string `json:"-"`
	RawPayload json.RawMessage   `json:"-"`
}

// Repository represents a GitHub repository in webhook events
type Repository struct {
	ID       int    `json:"id"`
	Name     string `json:"name"`
	FullName string `json:"full_name"`
	Private  bool   `json:"private"`
	Owner    struct {
		Login string `json:"login"`
		ID    int    `json:"id"`
		Type  string `json:"type"`
	} `json:"owner"`
	HTMLURL     string    `json:"html_url"`
	Description string    `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
	PushedAt    time.Time `json:"pushed_at"`
}

// ModelWebhookEvent represents model-specific webhook events
type ModelWebhookEvent struct {
	Action     string      `json:"action"`
	Model      GitHubModel `json:"model"`
	Repository *Repository `json:"repository"`
	Sender     *GitHubUser `json:"sender"`
}

// WebhookEventType represents the type of webhook event
type WebhookEventType string

const (
	EventTypePush        WebhookEventType = "push"
	EventTypePullRequest WebhookEventType = "pull_request"
	EventTypeIssues      WebhookEventType = "issues"
	EventTypeRelease     WebhookEventType = "release"
	EventTypeRepository  WebhookEventType = "repository"
	EventTypeModel       WebhookEventType = "model" // Custom event for model updates
)

// HandleWebhook processes incoming GitHub webhook requests
func (w *WebhookHandler) HandleWebhook() http.HandlerFunc {
	return func(rw http.ResponseWriter, r *http.Request) {
		// Verify request method
		if r.Method != http.MethodPost {
			http.Error(rw, "Method not allowed", http.StatusMethodNotAllowed)
			return
		}

		// Read request body
		body, err := io.ReadAll(r.Body)
		if err != nil {
			http.Error(rw, "Failed to read request body", http.StatusBadRequest)
			return
		}
		defer r.Body.Close()

		// Verify webhook signature
		if w.secret != "" {
			if !w.verifySignature(r, body) {
				http.Error(rw, "Invalid signature", http.StatusUnauthorized)
				return
			}
		}

		// Get event type from headers
		eventType := WebhookEventType(r.Header.Get("X-GitHub-Event"))
		deliveryID := r.Header.Get("X-GitHub-Delivery")

		// Create webhook event
		event := &WebhookEvent{
			Headers:    extractHeaders(r),
			RawPayload: body,
		}

		// Parse basic event data
		if err := json.Unmarshal(body, event); err != nil {
			http.Error(rw, "Failed to parse webhook payload", http.StatusBadRequest)
			return
		}

		// Process the event
		ctx := r.Context()
		if err := w.processEvent(ctx, eventType, deliveryID, event); err != nil {
			http.Error(rw, fmt.Sprintf("Failed to process event: %v", err), http.StatusInternalServerError)
			return
		}

		// Respond with success
		rw.WriteHeader(http.StatusOK)
		rw.Write([]byte("OK"))
	}
}

// verifySignature verifies the GitHub webhook signature
func (w *WebhookHandler) verifySignature(r *http.Request, body []byte) bool {
	signature := r.Header.Get("X-Hub-Signature-256")
	if signature == "" {
		return false
	}

	// Remove 'sha256=' prefix
	if !strings.HasPrefix(signature, "sha256=") {
		return false
	}
	signature = signature[7:]

	// Compute expected signature
	mac := hmac.New(sha256.New, []byte(w.secret))
	mac.Write(body)
	expectedSignature := hex.EncodeToString(mac.Sum(nil))

	// Compare signatures
	return hmac.Equal([]byte(signature), []byte(expectedSignature))
}

// extractHeaders extracts relevant headers from the request
func extractHeaders(r *http.Request) map[string]string {
	headers := make(map[string]string)

	relevantHeaders := []string{
		"X-GitHub-Event",
		"X-GitHub-Delivery",
		"X-GitHub-Hook-ID",
		"X-GitHub-Hook-Installation-Target-ID",
		"X-GitHub-Hook-Installation-Target-Type",
		"User-Agent",
	}

	for _, header := range relevantHeaders {
		if value := r.Header.Get(header); value != "" {
			headers[header] = value
		}
	}

	return headers
}

// processEvent processes different types of webhook events
func (w *WebhookHandler) processEvent(ctx context.Context, eventType WebhookEventType, deliveryID string, event *WebhookEvent) error {
	switch eventType {
	case EventTypePush:
		return w.handlePushEvent(ctx, event)
	case EventTypeRelease:
		return w.handleReleaseEvent(ctx, event)
	case EventTypeRepository:
		return w.handleRepositoryEvent(ctx, event)
	case EventTypeModel:
		return w.handleModelEvent(ctx, event)
	default:
		// Log unhandled event types but don't error
		fmt.Printf("Unhandled webhook event type: %s (delivery: %s)\n", eventType, deliveryID)
		return nil
	}
}

// handlePushEvent processes push events that might affect models
func (w *WebhookHandler) handlePushEvent(ctx context.Context, event *WebhookEvent) error {
	// Check if this is a push to a models-related repository
	if event.Repository != nil && w.isModelsRepository(event.Repository) {
		// Trigger model discovery
		if w.discoveryService != nil {
			return w.discoveryService.DiscoverModels(ctx, "webhook:push")
		}
	}
	return nil
}

// handleReleaseEvent processes release events for new model versions
func (w *WebhookHandler) handleReleaseEvent(ctx context.Context, event *WebhookEvent) error {
	if event.Action == "published" && event.Repository != nil && w.isModelsRepository(event.Repository) {
		// New release might mean new model version
		if w.discoveryService != nil {
			return w.discoveryService.DiscoverModels(ctx, "webhook:release")
		}
	}
	return nil
}

// handleRepositoryEvent processes repository events
func (w *WebhookHandler) handleRepositoryEvent(ctx context.Context, event *WebhookEvent) error {
	if event.Action == "created" || event.Action == "updated" {
		if event.Repository != nil && w.isModelsRepository(event.Repository) {
			// New or updated repository might affect models
			if w.discoveryService != nil {
				return w.discoveryService.DiscoverModels(ctx, "webhook:repository")
			}
		}
	}
	return nil
}

// handleModelEvent processes custom model events
func (w *WebhookHandler) handleModelEvent(ctx context.Context, event *WebhookEvent) error {
	// Parse model-specific event
	var modelEvent ModelWebhookEvent
	if err := json.Unmarshal(event.RawPayload, &modelEvent); err != nil {
		return fmt.Errorf("failed to parse model event: %w", err)
	}

	// Process different model actions
	switch modelEvent.Action {
	case "created", "updated", "deprecated", "removed":
		if w.discoveryService != nil {
			return w.discoveryService.DiscoverModels(ctx, "webhook:model")
		}
	}

	return nil
}

// isModelsRepository checks if a repository is related to GitHub Models
func (w *WebhookHandler) isModelsRepository(repo *Repository) bool {
	// Check repository names that might contain models
	modelsKeywords := []string{
		"models",
		"inference",
		"ai",
		"ml",
		"llm",
		"gpt",
		"claude",
		"llama",
		"mistral",
	}

	repoName := strings.ToLower(repo.Name)
	repoFullName := strings.ToLower(repo.FullName)

	for _, keyword := range modelsKeywords {
		if strings.Contains(repoName, keyword) || strings.Contains(repoFullName, keyword) {
			return true
		}
	}

	// Check specific known model repositories
	knownRepos := []string{
		"github/models",
		"github/inference",
		"openai/openai",
		"anthropic/anthropic-sdk",
		"meta-llama/llama",
		"mistralai/mistral",
	}

	for _, known := range knownRepos {
		if strings.EqualFold(repo.FullName, known) {
			return true
		}
	}

	return false
}

// WebhookStats provides statistics about webhook processing
type WebhookStats struct {
	TotalEvents      int                      `json:"total_events"`
	EventsByType     map[WebhookEventType]int `json:"events_by_type"`
	ProcessingErrors int                      `json:"processing_errors"`
	LastEventTime    time.Time                `json:"last_event_time"`
	LastEventType    WebhookEventType         `json:"last_event_type"`
}

// GetWebhookStats returns webhook processing statistics
func (w *WebhookHandler) GetWebhookStats() WebhookStats {
	// This would be implemented with actual tracking in a real system
	return WebhookStats{
		TotalEvents:      0,
		EventsByType:     make(map[WebhookEventType]int),
		ProcessingErrors: 0,
		LastEventTime:    time.Time{},
		LastEventType:    "",
	}
}

// PingEvent represents a webhook ping event
type PingEvent struct {
	Zen    string `json:"zen"`
	HookID int    `json:"hook_id"`
	Hook   struct {
		ID     int      `json:"id"`
		URL    string   `json:"url"`
		Events []string `json:"events"`
		Active bool     `json:"active"`
		Config struct {
			URL         string `json:"url"`
			ContentType string `json:"content_type"`
			Secret      string `json:"secret,omitempty"`
		} `json:"config"`
	} `json:"hook"`
	Repository *Repository `json:"repository"`
}

// HandlePing handles webhook ping events
func (w *WebhookHandler) HandlePing() http.HandlerFunc {
	return func(rw http.ResponseWriter, r *http.Request) {
		body, err := io.ReadAll(r.Body)
		if err != nil {
			http.Error(rw, "Failed to read request body", http.StatusBadRequest)
			return
		}

		var ping PingEvent
		if err := json.Unmarshal(body, &ping); err != nil {
			http.Error(rw, "Failed to parse ping payload", http.StatusBadRequest)
			return
		}

		// Log the ping
		fmt.Printf("Received webhook ping from hook %d: %s\n", ping.HookID, ping.Zen)

		// Respond with pong
		response := map[string]interface{}{
			"message": "pong",
			"hook_id": ping.HookID,
			"zen":     ping.Zen,
		}

		rw.Header().Set("Content-Type", "application/json")
		json.NewEncoder(rw).Encode(response)
	}
}

// SetupWebhookRoutes sets up webhook routes on a HTTP mux
func (w *WebhookHandler) SetupWebhookRoutes(mux *http.ServeMux) {
	mux.HandleFunc("/webhooks/github", w.HandleWebhook())
	mux.HandleFunc("/webhooks/github/ping", w.HandlePing())
}

// WebhookConfig represents webhook configuration
type WebhookConfig struct {
	Secret   string   `json:"secret"`
	URL      string   `json:"url"`
	Events   []string `json:"events"`
	Active   bool     `json:"active"`
	Insecure bool     `json:"insecure_ssl"`
}

// GetDefaultWebhookConfig returns a default webhook configuration
func GetDefaultWebhookConfig(webhookURL string) WebhookConfig {
	return WebhookConfig{
		URL:      webhookURL,
		Events:   []string{"push", "release", "repository", "model"},
		Active:   true,
		Insecure: false,
	}
}
