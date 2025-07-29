package github

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"time"
)

// AuthProvider handles GitHub authentication
type AuthProvider struct {
	client *Client
}

// NewAuthProvider creates a new GitHub auth provider
func NewAuthProvider(client *Client) *AuthProvider {
	return &AuthProvider{
		client: client,
	}
}

// GitHubUser represents a GitHub user
type GitHubUser struct {
	ID        int    `json:"id"`
	Login     string `json:"login"`
	Name      string `json:"name"`
	Email     string `json:"email"`
	AvatarURL string `json:"avatar_url"`
	Company   string `json:"company"`
	Location  string `json:"location"`
	Bio       string `json:"bio"`
	Type      string `json:"type"`
	SiteAdmin bool   `json:"site_admin"`
	CreatedAt string `json:"created_at"`
	UpdatedAt string `json:"updated_at"`
}

// TokenInfo represents GitHub token information
type TokenInfo struct {
	Token     string      `json:"token"`
	ExpiresAt time.Time   `json:"expires_at,omitempty"`
	Scopes    []string    `json:"scopes"`
	Valid     bool        `json:"valid"`
	User      *GitHubUser `json:"user,omitempty"`
}

// ValidateToken validates a GitHub token and returns user information
func (a *AuthProvider) ValidateToken(ctx context.Context, token string) (*TokenInfo, error) {
	// Temporarily set token for validation
	originalToken := a.client.token
	a.client.token = token

	// Get user information to validate token
	resp, err := a.client.makeRequest(ctx, "GET", "/user", nil)
	if err != nil {
		a.client.token = originalToken
		return &TokenInfo{
			Token: token,
			Valid: false,
		}, fmt.Errorf("token validation failed: %w", err)
	}

	// Parse user information
	var user GitHubUser
	if err := json.Unmarshal(resp.Data, &user); err != nil {
		a.client.token = originalToken
		return &TokenInfo{
			Token: token,
			Valid: false,
		}, fmt.Errorf("failed to parse user data: %w", err)
	}

	// Check token scopes (if available in headers)
	scopes := []string{}
	if scopeHeader := resp.Headers.Get("X-OAuth-Scopes"); scopeHeader != "" {
		// Parse scopes from header
		// This is a simplified version - real implementation would parse the comma-separated list
		scopes = append(scopes, scopeHeader)
	}

	// Restore original token
	a.client.token = originalToken

	return &TokenInfo{
		Token:  token,
		Valid:  true,
		Scopes: scopes,
		User:   &user,
	}, nil
}

// GetCurrentUser returns information about the authenticated user
func (a *AuthProvider) GetCurrentUser(ctx context.Context) (*GitHubUser, error) {
	resp, err := a.client.makeRequest(ctx, "GET", "/user", nil)
	if err != nil {
		return nil, fmt.Errorf("failed to get user: %w", err)
	}

	var user GitHubUser
	if err := json.Unmarshal(resp.Data, &user); err != nil {
		return nil, fmt.Errorf("failed to parse user data: %w", err)
	}

	return &user, nil
}

// CheckRateLimit returns the current rate limit status
func (a *AuthProvider) CheckRateLimit(ctx context.Context) (*RateLimitInfo, error) {
	resp, err := a.client.makeRequest(ctx, "GET", "/rate_limit", nil)
	if err != nil {
		return nil, fmt.Errorf("failed to check rate limit: %w", err)
	}

	var rateLimitResp struct {
		Resources struct {
			Core struct {
				Limit     int   `json:"limit"`
				Used      int   `json:"used"`
				Remaining int   `json:"remaining"`
				Reset     int64 `json:"reset"`
			} `json:"core"`
		} `json:"resources"`
	}

	if err := json.Unmarshal(resp.Data, &rateLimitResp); err != nil {
		return nil, fmt.Errorf("failed to parse rate limit data: %w", err)
	}

	resetTime := time.Unix(rateLimitResp.Resources.Core.Reset, 0)

	return &RateLimitInfo{
		Limit:     rateLimitResp.Resources.Core.Limit,
		Used:      rateLimitResp.Resources.Core.Used,
		Remaining: rateLimitResp.Resources.Core.Remaining,
		Reset:     resetTime,
		ResetIn:   time.Until(resetTime),
	}, nil
}

// RateLimitInfo represents GitHub API rate limit information
type RateLimitInfo struct {
	Limit     int           `json:"limit"`
	Used      int           `json:"used"`
	Remaining int           `json:"remaining"`
	Reset     time.Time     `json:"reset"`
	ResetIn   time.Duration `json:"reset_in"`
}

// IsRateLimited checks if we're currently rate limited
func (r *RateLimitInfo) IsRateLimited() bool {
	return r.Remaining == 0 && time.Now().Before(r.Reset)
}

// GetWaitTime returns how long to wait before making another request
func (r *RateLimitInfo) GetWaitTime() time.Duration {
	if !r.IsRateLimited() {
		return 0
	}
	return time.Until(r.Reset)
}

// TokenScope represents GitHub token scopes
type TokenScope string

const (
	ScopeRepo          TokenScope = "repo"
	ScopeUser          TokenScope = "user"
	ScopeUserEmail     TokenScope = "user:email"
	ScopePublicRepo    TokenScope = "public_repo"
	ScopeGist          TokenScope = "gist"
	ScopeNotifications TokenScope = "notifications"
	ScopeWorkflow      TokenScope = "workflow"
)

// HasScope checks if the token has a specific scope
func (t *TokenInfo) HasScope(scope TokenScope) bool {
	for _, s := range t.Scopes {
		if s == string(scope) {
			return true
		}
	}
	return false
}

// GetRequiredScopes returns the minimum required scopes for GitHub Models access
func GetRequiredScopes() []TokenScope {
	return []TokenScope{
		ScopeRepo, // For accessing model repositories
		ScopeUser, // For user identification
	}
}

// ValidateScopes checks if the token has all required scopes
func (t *TokenInfo) ValidateScopes() error {
	required := GetRequiredScopes()
	missing := []TokenScope{}

	for _, requiredScope := range required {
		if !t.HasScope(requiredScope) {
			missing = append(missing, requiredScope)
		}
	}

	if len(missing) > 0 {
		return fmt.Errorf("token missing required scopes: %v", missing)
	}

	return nil
}

// AuthMiddleware creates an HTTP middleware for GitHub authentication
func (a *AuthProvider) AuthMiddleware() func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			// Extract token from Authorization header
			authHeader := r.Header.Get("Authorization")
			if authHeader == "" {
				http.Error(w, "Missing Authorization header", http.StatusUnauthorized)
				return
			}

			// Parse Bearer token
			const bearerPrefix = "Bearer "
			if len(authHeader) < len(bearerPrefix) || authHeader[:len(bearerPrefix)] != bearerPrefix {
				http.Error(w, "Invalid Authorization header format", http.StatusUnauthorized)
				return
			}

			token := authHeader[len(bearerPrefix):]

			// Validate token
			tokenInfo, err := a.ValidateToken(r.Context(), token)
			if err != nil || !tokenInfo.Valid {
				http.Error(w, "Invalid token", http.StatusUnauthorized)
				return
			}

			// Add user info to request context
			ctx := context.WithValue(r.Context(), "github_user", tokenInfo.User)
			ctx = context.WithValue(ctx, "github_token", tokenInfo)

			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// GetUserFromContext extracts GitHub user from request context
func GetUserFromContext(ctx context.Context) (*GitHubUser, bool) {
	user, ok := ctx.Value("github_user").(*GitHubUser)
	return user, ok
}

// GetTokenFromContext extracts GitHub token info from request context
func GetTokenFromContext(ctx context.Context) (*TokenInfo, bool) {
	token, ok := ctx.Value("github_token").(*TokenInfo)
	return token, ok
}
