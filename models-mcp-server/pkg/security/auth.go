// Package security provides authentication, authorization, and security utilities
// for the Models MCP Server, with special focus on WebSocket security and
// real-time collaboration protection.
package security

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"fmt"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
	"golang.org/x/oauth2"
	"golang.org/x/oauth2/github"
	"golang.org/x/oauth2/google"
)

// TokenType represents the type of authentication token
type TokenType string

const (
	TokenTypeAccess    TokenType = "access"
	TokenTypeRefresh   TokenType = "refresh"
	TokenTypeAPI       TokenType = "api"
	TokenTypeWebSocket TokenType = "websocket"
)

// User represents an authenticated user in the system
type User struct {
	ID          string            `json:"id"`
	Username    string            `json:"username"`
	Email       string            `json:"email"`
	Roles       []string          `json:"roles"`
	Permissions []string          `json:"permissions"`
	Metadata    map[string]string `json:"metadata"`
	CreatedAt   time.Time         `json:"created_at"`
	LastActive  time.Time         `json:"last_active"`
}

// Claims represents JWT claims with enhanced security for WebSocket connections
type Claims struct {
	UserID      string    `json:"user_id"`
	Username    string    `json:"username"`
	Email       string    `json:"email"`
	Roles       []string  `json:"roles"`
	Permissions []string  `json:"permissions"`
	TokenType   TokenType `json:"token_type"`
	SessionID   string    `json:"session_id"`
	CanvasRooms []string  `json:"canvas_rooms"` // Canvas rooms user can access
	jwt.RegisteredClaims
}

// APIKey represents an API key for programmatic access
type APIKey struct {
	ID          string            `json:"id"`
	UserID      string            `json:"user_id"`
	Name        string            `json:"name"`
	KeyHash     string            `json:"key_hash"`
	Permissions []string          `json:"permissions"`
	RateLimit   int               `json:"rate_limit"`
	Metadata    map[string]string `json:"metadata"`
	CreatedAt   time.Time         `json:"created_at"`
	ExpiresAt   *time.Time        `json:"expires_at,omitempty"`
	LastUsed    *time.Time        `json:"last_used,omitempty"`
	IsActive    bool              `json:"is_active"`
}

// AuthManager manages authentication, JWT tokens, and API keys
type AuthManager struct {
	jwtSecret   []byte
	issuer      string
	accessTTL   time.Duration
	refreshTTL  time.Duration
	apiKeyTTL   time.Duration
	wsTokenTTL  time.Duration
	githubOAuth *oauth2.Config
	googleOAuth *oauth2.Config
	users       map[string]*User    // In-memory store (replace with database)
	apiKeys     map[string]*APIKey  // In-memory store (replace with database)
	sessions    map[string]*Session // Active sessions for WebSocket tracking
}

// Session represents an active user session
type Session struct {
	ID           string    `json:"id"`
	UserID       string    `json:"user_id"`
	TokenID      string    `json:"token_id"`
	CreatedAt    time.Time `json:"created_at"`
	LastActivity time.Time `json:"last_activity"`
	IPAddress    string    `json:"ip_address"`
	UserAgent    string    `json:"user_agent"`
	IsWebSocket  bool      `json:"is_websocket"`
	CanvasRooms  []string  `json:"canvas_rooms"`
}

// AuthConfig contains configuration for the authentication system
type AuthConfig struct {
	JWTSecret      string        `yaml:"jwt_secret"`
	Issuer         string        `yaml:"issuer"`
	AccessTTL      time.Duration `yaml:"access_ttl"`
	RefreshTTL     time.Duration `yaml:"refresh_ttl"`
	APIKeyTTL      time.Duration `yaml:"api_key_ttl"`
	WebSocketTTL   time.Duration `yaml:"websocket_ttl"`
	GitHubClientID string        `yaml:"github_client_id"`
	GitHubSecret   string        `yaml:"github_secret"`
	GoogleClientID string        `yaml:"google_client_id"`
	GoogleSecret   string        `yaml:"google_secret"`
	RedirectURL    string        `yaml:"redirect_url"`
}

// NewAuthManager creates a new authentication manager
func NewAuthManager(config AuthConfig) (*AuthManager, error) {
	if config.JWTSecret == "" {
		return nil, fmt.Errorf("JWT secret is required")
	}

	// Set default values
	if config.AccessTTL == 0 {
		config.AccessTTL = 15 * time.Minute
	}
	if config.RefreshTTL == 0 {
		config.RefreshTTL = 7 * 24 * time.Hour // 7 days
	}
	if config.APIKeyTTL == 0 {
		config.APIKeyTTL = 365 * 24 * time.Hour // 1 year
	}
	if config.WebSocketTTL == 0 {
		config.WebSocketTTL = 24 * time.Hour // 24 hours for WebSocket sessions
	}

	am := &AuthManager{
		jwtSecret:  []byte(config.JWTSecret),
		issuer:     config.Issuer,
		accessTTL:  config.AccessTTL,
		refreshTTL: config.RefreshTTL,
		apiKeyTTL:  config.APIKeyTTL,
		wsTokenTTL: config.WebSocketTTL,
		users:      make(map[string]*User),
		apiKeys:    make(map[string]*APIKey),
		sessions:   make(map[string]*Session),
	}

	// Configure OAuth providers
	if config.GitHubClientID != "" && config.GitHubSecret != "" {
		am.githubOAuth = &oauth2.Config{
			ClientID:     config.GitHubClientID,
			ClientSecret: config.GitHubSecret,
			RedirectURL:  config.RedirectURL + "/auth/github/callback",
			Scopes:       []string{"user:email"},
			Endpoint:     github.Endpoint,
		}
	}

	if config.GoogleClientID != "" && config.GoogleSecret != "" {
		am.googleOAuth = &oauth2.Config{
			ClientID:     config.GoogleClientID,
			ClientSecret: config.GoogleSecret,
			RedirectURL:  config.RedirectURL + "/auth/google/callback",
			Scopes:       []string{"openid", "email", "profile"},
			Endpoint:     google.Endpoint,
		}
	}

	return am, nil
}

// CreateUser creates a new user account
func (am *AuthManager) CreateUser(username, email, password string) (*User, error) {
	// Check if user already exists
	for _, user := range am.users {
		if user.Username == username || user.Email == email {
			return nil, fmt.Errorf("user with username or email already exists")
		}
	}

	// Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("failed to hash password: %w", err)
	}

	user := &User{
		ID:       generateID(),
		Username: username,
		Email:    email,
		Roles:    []string{"user"},
		Permissions: []string{
			"canvas:read",
			"canvas:write",
			"models:read",
			"pipelines:read",
		},
		Metadata: map[string]string{
			"password_hash": string(hashedPassword),
		},
		CreatedAt:  time.Now(),
		LastActive: time.Now(),
	}

	am.users[user.ID] = user
	return user, nil
}

// AuthenticateUser authenticates a user with username/email and password
func (am *AuthManager) AuthenticateUser(usernameOrEmail, password string) (*User, error) {
	var user *User
	for _, u := range am.users {
		if u.Username == usernameOrEmail || u.Email == usernameOrEmail {
			user = u
			break
		}
	}

	if user == nil {
		return nil, fmt.Errorf("user not found")
	}

	// Check password
	passwordHash := user.Metadata["password_hash"]
	if err := bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(password)); err != nil {
		return nil, fmt.Errorf("invalid password")
	}

	// Update last active time
	user.LastActive = time.Now()
	return user, nil
}

// GenerateTokenPair generates access and refresh token pair
func (am *AuthManager) GenerateTokenPair(user *User) (accessToken, refreshToken string, err error) {
	sessionID := generateID()

	// Generate access token
	accessClaims := &Claims{
		UserID:      user.ID,
		Username:    user.Username,
		Email:       user.Email,
		Roles:       user.Roles,
		Permissions: user.Permissions,
		TokenType:   TokenTypeAccess,
		SessionID:   sessionID,
		RegisteredClaims: jwt.RegisteredClaims{
			Issuer:    am.issuer,
			Subject:   user.ID,
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(am.accessTTL)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			NotBefore: jwt.NewNumericDate(time.Now()),
			ID:        generateID(),
		},
	}

	accessTokenObj := jwt.NewWithClaims(jwt.SigningMethodHS256, accessClaims)
	accessToken, err = accessTokenObj.SignedString(am.jwtSecret)
	if err != nil {
		return "", "", fmt.Errorf("failed to sign access token: %w", err)
	}

	// Generate refresh token
	refreshClaims := &Claims{
		UserID:    user.ID,
		Username:  user.Username,
		TokenType: TokenTypeRefresh,
		SessionID: sessionID,
		RegisteredClaims: jwt.RegisteredClaims{
			Issuer:    am.issuer,
			Subject:   user.ID,
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(am.refreshTTL)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			NotBefore: jwt.NewNumericDate(time.Now()),
			ID:        generateID(),
		},
	}

	refreshTokenObj := jwt.NewWithClaims(jwt.SigningMethodHS256, refreshClaims)
	refreshToken, err = refreshTokenObj.SignedString(am.jwtSecret)
	if err != nil {
		return "", "", fmt.Errorf("failed to sign refresh token: %w", err)
	}

	// Create session
	session := &Session{
		ID:           sessionID,
		UserID:       user.ID,
		TokenID:      accessClaims.ID,
		CreatedAt:    time.Now(),
		LastActivity: time.Now(),
		IsWebSocket:  false,
		CanvasRooms:  []string{},
	}
	am.sessions[sessionID] = session

	return accessToken, refreshToken, nil
}

// GenerateWebSocketToken generates a specialized token for WebSocket connections
func (am *AuthManager) GenerateWebSocketToken(user *User, canvasRooms []string) (string, error) {
	sessionID := generateID()

	claims := &Claims{
		UserID:      user.ID,
		Username:    user.Username,
		Email:       user.Email,
		Roles:       user.Roles,
		Permissions: user.Permissions,
		TokenType:   TokenTypeWebSocket,
		SessionID:   sessionID,
		CanvasRooms: canvasRooms,
		RegisteredClaims: jwt.RegisteredClaims{
			Issuer:    am.issuer,
			Subject:   user.ID,
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(am.wsTokenTTL)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			NotBefore: jwt.NewNumericDate(time.Now()),
			ID:        generateID(),
		},
	}

	tokenObj := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	token, err := tokenObj.SignedString(am.jwtSecret)
	if err != nil {
		return "", fmt.Errorf("failed to sign WebSocket token: %w", err)
	}

	// Create WebSocket session
	session := &Session{
		ID:           sessionID,
		UserID:       user.ID,
		TokenID:      claims.ID,
		CreatedAt:    time.Now(),
		LastActivity: time.Now(),
		IsWebSocket:  true,
		CanvasRooms:  canvasRooms,
	}
	am.sessions[sessionID] = session

	return token, nil
}

// ValidateToken validates a JWT token and returns the claims
func (am *AuthManager) ValidateToken(tokenString string) (*Claims, error) {
	token, err := jwt.ParseWithClaims(tokenString, &Claims{}, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return am.jwtSecret, nil
	})

	if err != nil {
		return nil, fmt.Errorf("failed to parse token: %w", err)
	}

	claims, ok := token.Claims.(*Claims)
	if !ok || !token.Valid {
		return nil, fmt.Errorf("invalid token")
	}

	// Check if session still exists
	session, exists := am.sessions[claims.SessionID]
	if !exists {
		return nil, fmt.Errorf("session not found or expired")
	}

	// Update session activity
	session.LastActivity = time.Now()

	return claims, nil
}

// CreateAPIKey creates a new API key for programmatic access
func (am *AuthManager) CreateAPIKey(userID, name string, permissions []string, rateLimit int, expiresAt *time.Time) (*APIKey, string, error) {
	// Generate API key
	keyBytes := make([]byte, 32)
	_, err := rand.Read(keyBytes)
	if err != nil {
		return nil, "", fmt.Errorf("failed to generate API key: %w", err)
	}

	keyString := base64.URLEncoding.EncodeToString(keyBytes)
	keyHash, err := bcrypt.GenerateFromPassword([]byte(keyString), bcrypt.DefaultCost)
	if err != nil {
		return nil, "", fmt.Errorf("failed to hash API key: %w", err)
	}

	apiKey := &APIKey{
		ID:          generateID(),
		UserID:      userID,
		Name:        name,
		KeyHash:     string(keyHash),
		Permissions: permissions,
		RateLimit:   rateLimit,
		Metadata:    make(map[string]string),
		CreatedAt:   time.Now(),
		ExpiresAt:   expiresAt,
		IsActive:    true,
	}

	am.apiKeys[apiKey.ID] = apiKey
	return apiKey, keyString, nil
}

// ValidateAPIKey validates an API key and returns the associated API key info
func (am *AuthManager) ValidateAPIKey(keyString string) (*APIKey, error) {
	for _, apiKey := range am.apiKeys {
		if !apiKey.IsActive {
			continue
		}

		// Check expiration
		if apiKey.ExpiresAt != nil && time.Now().After(*apiKey.ExpiresAt) {
			apiKey.IsActive = false
			continue
		}

		// Check key
		if err := bcrypt.CompareHashAndPassword([]byte(apiKey.KeyHash), []byte(keyString)); err == nil {
			// Update last used
			now := time.Now()
			apiKey.LastUsed = &now
			return apiKey, nil
		}
	}

	return nil, fmt.Errorf("invalid API key")
}

// GetUser retrieves a user by ID
func (am *AuthManager) GetUser(userID string) (*User, error) {
	user, exists := am.users[userID]
	if !exists {
		return nil, fmt.Errorf("user not found")
	}
	return user, nil
}

// UpdateUserPermissions updates a user's permissions
func (am *AuthManager) UpdateUserPermissions(userID string, permissions []string) error {
	user, exists := am.users[userID]
	if !exists {
		return fmt.Errorf("user not found")
	}
	user.Permissions = permissions
	return nil
}

// RevokeSession revokes a session by session ID
func (am *AuthManager) RevokeSession(sessionID string) error {
	delete(am.sessions, sessionID)
	return nil
}

// RevokeAPIKey revokes an API key by key ID
func (am *AuthManager) RevokeAPIKey(keyID string) error {
	apiKey, exists := am.apiKeys[keyID]
	if !exists {
		return fmt.Errorf("API key not found")
	}
	apiKey.IsActive = false
	return nil
}

// GetGitHubOAuthURL returns the GitHub OAuth authorization URL
func (am *AuthManager) GetGitHubOAuthURL() string {
	if am.githubOAuth == nil {
		return ""
	}
	return am.githubOAuth.AuthCodeURL("state")
}

// GetGoogleOAuthURL returns the Google OAuth authorization URL
func (am *AuthManager) GetGoogleOAuthURL() string {
	if am.googleOAuth == nil {
		return ""
	}
	return am.googleOAuth.AuthCodeURL("state")
}

// ExchangeGitHubCode exchanges GitHub OAuth code for user info
func (am *AuthManager) ExchangeGitHubCode(ctx context.Context, code string) (*User, error) {
	if am.githubOAuth == nil {
		return nil, fmt.Errorf("GitHub OAuth not configured")
	}

	token, err := am.githubOAuth.Exchange(ctx, code)
	if err != nil {
		return nil, fmt.Errorf("failed to exchange code: %w", err)
	}

	// TODO: Use GitHub API to get user info
	// This is a simplified implementation
	user := &User{
		ID:       generateID(),
		Username: "github_user",
		Email:    "user@github.com",
		Roles:    []string{"user"},
		Permissions: []string{
			"canvas:read",
			"canvas:write",
			"models:read",
			"pipelines:read",
		},
		Metadata: map[string]string{
			"oauth_provider": "github",
			"access_token":   token.AccessToken,
		},
		CreatedAt:  time.Now(),
		LastActive: time.Now(),
	}

	am.users[user.ID] = user
	return user, nil
}

// generateID generates a random ID
func generateID() string {
	bytes := make([]byte, 16)
	rand.Read(bytes)
	return base64.URLEncoding.EncodeToString(bytes)
}

// HasPermission checks if a user has a specific permission
func (u *User) HasPermission(permission string) bool {
	for _, p := range u.Permissions {
		if p == permission || strings.HasSuffix(p, ":*") {
			return true
		}
	}
	return false
}

// HasRole checks if a user has a specific role
func (u *User) HasRole(role string) bool {
	for _, r := range u.Roles {
		if r == role {
			return true
		}
	}
	return false
}

// CanAccessCanvas checks if a user can access a specific canvas room
func (c *Claims) CanAccessCanvas(canvasRoom string) bool {
	if c.TokenType != TokenTypeWebSocket {
		return false
	}

	for _, room := range c.CanvasRooms {
		if room == canvasRoom || room == "*" {
			return true
		}
	}
	return false
}
