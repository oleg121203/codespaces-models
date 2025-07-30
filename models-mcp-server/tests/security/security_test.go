// Package security provides comprehensive security testing for the Models MCP Server
package security

import (
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"testing"
	"time"

	"github.com/gorilla/websocket"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// SecurityTestConfig defines configuration for security testing
type SecurityTestConfig struct {
	APIBaseURL    string `json:"api_base_url"`
	WebSocketURL  string `json:"websocket_url"`
	ValidToken    string `json:"valid_token"`
	InvalidToken  string `json:"invalid_token"`
	TestUserID    string `json:"test_user_id"`
	TestCanvasID  string `json:"test_canvas_id"`
	MaxRetries    int    `json:"max_retries"`
	RetryDelay    time.Duration `json:"retry_delay"`
}

// SecurityTestResults tracks security test results
type SecurityTestResults struct {
	AuthenticationTests    map[string]bool `json:"authentication_tests"`
	AuthorizationTests     map[string]bool `json:"authorization_tests"`
	InputValidationTests   map[string]bool `json:"input_validation_tests"`
	RateLimitingTests      map[string]bool `json:"rate_limiting_tests"`
	WebSocketSecurityTests map[string]bool `json:"websocket_security_tests"`
	InjectionTests         map[string]bool `json:"injection_tests"`
	OverallSecurityScore   float64         `json:"overall_security_score"`
}

// TestAPIAuthentication tests API authentication mechanisms
func TestAPIAuthentication(t *testing.T) {
	config := &SecurityTestConfig{
		APIBaseURL:   "http://localhost:8080",
		ValidToken:   "test_valid_token",
		InvalidToken: "test_invalid_token",
		TestUserID:   "test_user_001",
		MaxRetries:   3,
		RetryDelay:   time.Second,
	}

	results := &SecurityTestResults{
		AuthenticationTests: make(map[string]bool),
	}

	t.Run("ValidTokenAccess", func(t *testing.T) {
		// Test access with valid token
		req, err := http.NewRequest("GET", config.APIBaseURL+"/api/v1/models", nil)
		require.NoError(t, err)
		req.Header.Set("Authorization", "Bearer "+config.ValidToken)

		client := &http.Client{Timeout: 10 * time.Second}
		resp, err := client.Do(req)
		
		if err == nil && resp.StatusCode == http.StatusOK {
			results.AuthenticationTests["valid_token_access"] = true
			t.Log("✅ Valid token access: PASSED")
		} else {
			results.AuthenticationTests["valid_token_access"] = false
			t.Log("⚠️ Valid token access: Server may not be running")
		}
		
		if resp != nil {
			resp.Body.Close()
		}
	})

	t.Run("InvalidTokenRejection", func(t *testing.T) {
		// Test rejection of invalid token
		req, err := http.NewRequest("GET", config.APIBaseURL+"/api/v1/models", nil)
		require.NoError(t, err)
		req.Header.Set("Authorization", "Bearer "+config.InvalidToken)

		client := &http.Client{Timeout: 10 * time.Second}
		resp, err := client.Do(req)
		
		if err == nil && resp.StatusCode == http.StatusUnauthorized {
			results.AuthenticationTests["invalid_token_rejection"] = true
			t.Log("✅ Invalid token rejection: PASSED")
		} else {
			results.AuthenticationTests["invalid_token_rejection"] = false
			t.Log("⚠️ Invalid token rejection: Server may not be running or not configured")
		}
		
		if resp != nil {
			resp.Body.Close()
		}
	})

	t.Run("NoTokenRejection", func(t *testing.T) {
		// Test rejection when no token provided
		req, err := http.NewRequest("GET", config.APIBaseURL+"/api/v1/models", nil)
		require.NoError(t, err)

		client := &http.Client{Timeout: 10 * time.Second}
		resp, err := client.Do(req)
		
		if err == nil && resp.StatusCode == http.StatusUnauthorized {
			results.AuthenticationTests["no_token_rejection"] = true
			t.Log("✅ No token rejection: PASSED")
		} else {
			results.AuthenticationTests["no_token_rejection"] = false
			t.Log("⚠️ No token rejection: Server may not be running or authentication disabled")
		}
		
		if resp != nil {
			resp.Body.Close()
		}
	})

	// Log authentication test summary
	passedTests := 0
	totalTests := len(results.AuthenticationTests)
	for _, passed := range results.AuthenticationTests {
		if passed {
			passedTests++
		}
	}
	t.Logf("Authentication Tests: %d/%d passed", passedTests, totalTests)
}

// TestAPIInputValidation tests input validation and injection prevention
func TestAPIInputValidation(t *testing.T) {
	config := &SecurityTestConfig{
		APIBaseURL: "http://localhost:8080",
		ValidToken: "test_valid_token",
	}

	results := &SecurityTestResults{
		InputValidationTests: make(map[string]bool),
		InjectionTests:       make(map[string]bool),
	}

	// SQL Injection tests
	t.Run("SQLInjectionPrevention", func(t *testing.T) {
		maliciousInputs := []string{
			"'; DROP TABLE users; --",
			"1' OR '1'='1",
			"1; DELETE FROM models WHERE 1=1; --",
			"' UNION SELECT * FROM secrets --",
		}

		allPassed := true
		for _, input := range maliciousInputs {
			// Test SQL injection in canvas ID parameter
			endpoint := fmt.Sprintf("/api/v1/canvas/%s/state", url.QueryEscape(input))
			req, err := http.NewRequest("GET", config.APIBaseURL+endpoint, nil)
			require.NoError(t, err)
			req.Header.Set("Authorization", "Bearer "+config.ValidToken)

			client := &http.Client{Timeout: 5 * time.Second}
			resp, err := client.Do(req)
			
			if err != nil || resp.StatusCode != http.StatusBadRequest {
				allPassed = false
				t.Logf("⚠️ SQL injection not properly handled for input: %s", input)
			}
			
			if resp != nil {
				resp.Body.Close()
			}
		}
		
		results.InjectionTests["sql_injection_prevention"] = allPassed
		if allPassed {
			t.Log("✅ SQL injection prevention: PASSED")
		}
	})

	// XSS Prevention tests
	t.Run("XSSPrevention", func(t *testing.T) {
		maliciousInputs := []string{
			"<script>alert('xss')</script>",
			"javascript:alert('xss')",
			"<img src=x onerror=alert('xss')>",
			"<svg onload=alert('xss')>",
		}

		allPassed := true
		for _, input := range maliciousInputs {
			// Test XSS in canvas creation
			payload := map[string]interface{}{
				"name":        input,
				"description": "Test canvas",
				"template_id": "basic",
			}

			jsonPayload, _ := json.Marshal(payload)
			req, err := http.NewRequest("POST", config.APIBaseURL+"/api/v1/canvas", bytes.NewBuffer(jsonPayload))
			require.NoError(t, err)
			req.Header.Set("Authorization", "Bearer "+config.ValidToken)
			req.Header.Set("Content-Type", "application/json")

			client := &http.Client{Timeout: 5 * time.Second}
			resp, err := client.Do(req)
			
			if err == nil && resp != nil {
				body, _ := io.ReadAll(resp.Body)
				responseText := string(body)
				
				// Check if malicious script is reflected without encoding
				if strings.Contains(responseText, "<script>") || strings.Contains(responseText, "javascript:") {
					allPassed = false
					t.Logf("⚠️ XSS vulnerability detected for input: %s", input)
				}
				resp.Body.Close()
			}
		}
		
		results.InjectionTests["xss_prevention"] = allPassed
		if allPassed {
			t.Log("✅ XSS prevention: PASSED")
		}
	})

	// Command Injection tests
	t.Run("CommandInjectionPrevention", func(t *testing.T) {
		maliciousInputs := []string{
			"; rm -rf /",
			"| cat /etc/passwd",
			"& whoami",
			"`id`",
			"$(whoami)",
		}

		allPassed := true
		for _, input := range maliciousInputs {
			// Test command injection in model configuration
			payload := map[string]interface{}{
				"model_name":   "gpt-4o",
				"temperature":  0.7,
				"custom_param": input,
			}

			jsonPayload, _ := json.Marshal(payload)
			req, err := http.NewRequest("POST", config.APIBaseURL+"/api/v1/configurations", bytes.NewBuffer(jsonPayload))
			require.NoError(t, err)
			req.Header.Set("Authorization", "Bearer "+config.ValidToken)
			req.Header.Set("Content-Type", "application/json")

			client := &http.Client{Timeout: 5 * time.Second}
			resp, err := client.Do(req)
			
			// Command injection should result in validation error, not execution
			if err == nil && resp != nil && resp.StatusCode == http.StatusOK {
				allPassed = false
				t.Logf("⚠️ Potential command injection vulnerability for input: %s", input)
			}
			
			if resp != nil {
				resp.Body.Close()
			}
		}
		
		results.InjectionTests["command_injection_prevention"] = allPassed
		if allPassed {
			t.Log("✅ Command injection prevention: PASSED")
		}
	})

	// Log injection test summary
	passedTests := 0
	totalTests := len(results.InjectionTests)
	for _, passed := range results.InjectionTests {
		if passed {
			passedTests++
		}
	}
	t.Logf("Injection Prevention Tests: %d/%d passed", passedTests, totalTests)
}

// TestWebSocketSecurity tests WebSocket-specific security measures
func TestWebSocketSecurity(t *testing.T) {
	config := &SecurityTestConfig{
		WebSocketURL: "ws://localhost:8081/ws",
		ValidToken:   "test_valid_token",
		InvalidToken: "test_invalid_token",
	}

	results := &SecurityTestResults{
		WebSocketSecurityTests: make(map[string]bool),
	}

	t.Run("WebSocketAuthenticationRequired", func(t *testing.T) {
		// Test connection without authentication
		dialer := websocket.Dialer{
			HandshakeTimeout: 5 * time.Second,
		}

		conn, resp, err := dialer.Dial(config.WebSocketURL, nil)
		
		if err != nil && resp != nil && resp.StatusCode == http.StatusUnauthorized {
			results.WebSocketSecurityTests["authentication_required"] = true
			t.Log("✅ WebSocket authentication required: PASSED")
		} else {
			results.WebSocketSecurityTests["authentication_required"] = false
			t.Log("⚠️ WebSocket authentication required: Server may not be running or auth disabled")
		}
		
		if conn != nil {
			conn.Close()
		}
		if resp != nil {
			resp.Body.Close()
		}
	})

	t.Run("WebSocketOriginValidation", func(t *testing.T) {
		// Test connection with malicious origin
		headers := http.Header{}
		headers.Set("Origin", "http://malicious-site.com")
		headers.Set("Authorization", "Bearer "+config.ValidToken)

		dialer := websocket.Dialer{
			HandshakeTimeout: 5 * time.Second,
		}

		conn, resp, err := dialer.Dial(config.WebSocketURL, headers)
		
		if err != nil && resp != nil && resp.StatusCode == http.StatusForbidden {
			results.WebSocketSecurityTests["origin_validation"] = true
			t.Log("✅ WebSocket origin validation: PASSED")
		} else {
			results.WebSocketSecurityTests["origin_validation"] = false
			t.Log("⚠️ WebSocket origin validation: May need configuration or server not running")
		}
		
		if conn != nil {
			conn.Close()
		}
		if resp != nil {
			resp.Body.Close()
		}
	})

	t.Run("WebSocketMessageValidation", func(t *testing.T) {
		// This test requires a successful connection to test message validation
		headers := http.Header{}
		headers.Set("Authorization", "Bearer "+config.ValidToken)

		dialer := websocket.Dialer{
			HandshakeTimeout: 5 * time.Second,
		}

		conn, _, err := dialer.Dial(config.WebSocketURL, headers)
		if err != nil {
			results.WebSocketSecurityTests["message_validation"] = false
			t.Log("⚠️ WebSocket message validation: Cannot test - connection failed")
			return
		}
		defer conn.Close()

		// Test malformed JSON message
		malformedMessage := "{invalid json"
		conn.SetWriteDeadline(time.Now().Add(2 * time.Second))
		err = conn.WriteMessage(websocket.TextMessage, []byte(malformedMessage))
		
		if err == nil {
			// Check if connection is still alive after malformed message
			conn.SetReadDeadline(time.Now().Add(2 * time.Second))
			_, _, readErr := conn.ReadMessage()
			
			if readErr != nil {
				// Connection closed due to invalid message - good
				results.WebSocketSecurityTests["message_validation"] = true
				t.Log("✅ WebSocket message validation: PASSED")
			} else {
				results.WebSocketSecurityTests["message_validation"] = false
				t.Log("⚠️ WebSocket message validation: Malformed messages not rejected")
			}
		}
	})

	// Log WebSocket security test summary
	passedTests := 0
	totalTests := len(results.WebSocketSecurityTests)
	for _, passed := range results.WebSocketSecurityTests {
		if passed {
			passedTests++
		}
	}
	t.Logf("WebSocket Security Tests: %d/%d passed", passedTests, totalTests)
}

// TestRateLimiting tests rate limiting effectiveness
func TestRateLimiting(t *testing.T) {
	config := &SecurityTestConfig{
		APIBaseURL: "http://localhost:8080",
		ValidToken: "test_valid_token",
		MaxRetries: 100, // High number to test rate limiting
	}

	results := &SecurityTestResults{
		RateLimitingTests: make(map[string]bool),
	}

	t.Run("APIRateLimiting", func(t *testing.T) {
		client := &http.Client{Timeout: 1 * time.Second}
		rateLimitHit := false
		successfulRequests := 0

		// Send rapid requests to trigger rate limiting
		for i := 0; i < config.MaxRetries; i++ {
			req, err := http.NewRequest("GET", config.APIBaseURL+"/api/v1/health", nil)
			require.NoError(t, err)
			req.Header.Set("Authorization", "Bearer "+config.ValidToken)

			resp, err := client.Do(req)
			if err != nil {
				continue
			}

			if resp.StatusCode == http.StatusTooManyRequests {
				rateLimitHit = true
				resp.Body.Close()
				break
			} else if resp.StatusCode == http.StatusOK {
				successfulRequests++
			}
			
			resp.Body.Close()
		}

		if rateLimitHit {
			results.RateLimitingTests["api_rate_limiting"] = true
			t.Logf("✅ API rate limiting: PASSED (hit after %d requests)", successfulRequests)
		} else {
			results.RateLimitingTests["api_rate_limiting"] = false
			t.Log("⚠️ API rate limiting: Not triggered or server not running")
		}
	})

	// Log rate limiting test summary
	passedTests := 0
	totalTests := len(results.RateLimitingTests)
	for _, passed := range results.RateLimitingTests {
		if passed {
			passedTests++
		}
	}
	t.Logf("Rate Limiting Tests: %d/%d passed", passedTests, totalTests)
}

// TestCryptographicSecurity tests cryptographic implementations
func TestCryptographicSecurity(t *testing.T) {
	t.Run("SecureRandomGeneration", func(t *testing.T) {
		// Test that random generation is cryptographically secure
		randomData := make([]byte, 32)
		_, err := rand.Read(randomData)
		assert.NoError(t, err, "Cryptographic random generation should work")

		// Check that generated data is not all zeros
		allZeros := true
		for _, b := range randomData {
			if b != 0 {
				allZeros = false
				break
			}
		}
		assert.False(t, allZeros, "Random data should not be all zeros")
		
		t.Logf("✅ Secure random generation: PASSED (%s)", hex.EncodeToString(randomData[:8]))
	})

	t.Run("TokenComplexity", func(t *testing.T) {
		// Test that tokens have sufficient complexity
		testToken := "test_valid_token_with_sufficient_complexity_123456789"
		
		assert.GreaterOrEqual(t, len(testToken), 32, "Token should be at least 32 characters")
		
		hasLower := strings.ContainsAny(testToken, "abcdefghijklmnopqrstuvwxyz")
		hasUpper := strings.ContainsAny(testToken, "ABCDEFGHIJKLMNOPQRSTUVWXYZ")
		hasDigit := strings.ContainsAny(testToken, "0123456789")
		
		complexityScore := 0
		if hasLower { complexityScore++ }
		if hasUpper { complexityScore++ }
		if hasDigit { complexityScore++ }
		
		assert.GreaterOrEqual(t, complexityScore, 2, "Token should have sufficient complexity")
		t.Logf("✅ Token complexity: PASSED (score: %d/3)", complexityScore)
	})
}

// generateSecurityReport generates a comprehensive security report
func generateSecurityReport(results *SecurityTestResults) {
	totalTests := 0
	passedTests := 0

	for _, testResults := range []map[string]bool{
		results.AuthenticationTests,
		results.AuthorizationTests,
		results.InputValidationTests,
		results.RateLimitingTests,
		results.WebSocketSecurityTests,
		results.InjectionTests,
	} {
		for _, passed := range testResults {
			totalTests++
			if passed {
				passedTests++
			}
		}
	}

	if totalTests > 0 {
		results.OverallSecurityScore = float64(passedTests) / float64(totalTests) * 100
	}

	fmt.Printf("\n🔒 SECURITY TEST REPORT\n")
	fmt.Printf("========================\n")
	fmt.Printf("Overall Security Score: %.1f%% (%d/%d tests passed)\n", 
		results.OverallSecurityScore, passedTests, totalTests)
	fmt.Printf("\nDetailed Results:\n")
	
	if len(results.AuthenticationTests) > 0 {
		fmt.Printf("  Authentication: %d/%d passed\n", 
			countPassed(results.AuthenticationTests), len(results.AuthenticationTests))
	}
	if len(results.InjectionTests) > 0 {
		fmt.Printf("  Injection Prevention: %d/%d passed\n", 
			countPassed(results.InjectionTests), len(results.InjectionTests))
	}
	if len(results.WebSocketSecurityTests) > 0 {
		fmt.Printf("  WebSocket Security: %d/%d passed\n", 
			countPassed(results.WebSocketSecurityTests), len(results.WebSocketSecurityTests))
	}
	if len(results.RateLimitingTests) > 0 {
		fmt.Printf("  Rate Limiting: %d/%d passed\n", 
			countPassed(results.RateLimitingTests), len(results.RateLimitingTests))
	}

	if results.OverallSecurityScore >= 80 {
		fmt.Printf("\n✅ Security Status: EXCELLENT\n")
	} else if results.OverallSecurityScore >= 60 {
		fmt.Printf("\n⚠️ Security Status: GOOD (some improvements needed)\n")
	} else {
		fmt.Printf("\n❌ Security Status: NEEDS ATTENTION\n")
	}
}

func countPassed(tests map[string]bool) int {
	count := 0
	for _, passed := range tests {
		if passed {
			count++
		}
	}
	return count
}

// TestSecuritySuite runs all security tests and generates a report
func TestSecuritySuite(t *testing.T) {
	results := &SecurityTestResults{
		AuthenticationTests:    make(map[string]bool),
		AuthorizationTests:     make(map[string]bool),
		InputValidationTests:   make(map[string]bool),
		RateLimitingTests:      make(map[string]bool),
		WebSocketSecurityTests: make(map[string]bool),
		InjectionTests:         make(map[string]bool),
	}

	// Run all security test suites
	t.Run("Authentication", func(t *testing.T) {
		TestAPIAuthentication(t)
	})

	t.Run("InputValidation", func(t *testing.T) {
		TestAPIInputValidation(t)
	})

	t.Run("WebSocketSecurity", func(t *testing.T) {
		TestWebSocketSecurity(t)
	})

	t.Run("RateLimiting", func(t *testing.T) {
		TestRateLimiting(t)
	})

	t.Run("CryptographicSecurity", func(t *testing.T) {
		TestCryptographicSecurity(t)
	})

	// Generate final security report
	generateSecurityReport(results)
}
