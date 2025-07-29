// Package security provides anomaly detection and automated threat response
// for the Models MCP Server, with machine learning-based detection algorithms.
package security

import (
	"fmt"
	"math"
	"sort"
	"sync"
	"time"
)

// AnomalyType represents different types of anomalies that can be detected
type AnomalyType string

const (
	AnomalyTypeTrafficSpike      AnomalyType = "traffic_spike"
	AnomalyTypeUnusualPattern    AnomalyType = "unusual_pattern"
	AnomalyTypeCanvasFlood       AnomalyType = "canvas_flood"
	AnomalyTypeBruteForce        AnomalyType = "brute_force"
	AnomalyTypeModelAbuse        AnomalyType = "model_abuse"
	AnomalyTypePipelineFlooding  AnomalyType = "pipeline_flooding"
	AnomalyTypeWebSocketFlooding AnomalyType = "websocket_flooding"
	AnomalyTypeDataExfiltration  AnomalyType = "data_exfiltration"
)

// ThreatLevel represents the severity of a detected threat
type ThreatLevel string

const (
	ThreatLevelLow      ThreatLevel = "low"
	ThreatLevelMedium   ThreatLevel = "medium"
	ThreatLevelHigh     ThreatLevel = "high"
	ThreatLevelCritical ThreatLevel = "critical"
)

// Anomaly represents a detected anomaly
type Anomaly struct {
	ID          string                 `json:"id"`
	Type        AnomalyType            `json:"type"`
	Level       ThreatLevel            `json:"level"`
	Source      string                 `json:"source"`      // IP, UserID, etc.
	Description string                 `json:"description"`
	Confidence  float64                `json:"confidence"`  // 0.0 - 1.0
	Timestamp   time.Time              `json:"timestamp"`
	Metadata    map[string]interface{} `json:"metadata"`
	Resolved    bool                   `json:"resolved"`
	Actions     []string               `json:"actions"` // Actions taken
}

// AnomalyDetectorConfig configures the anomaly detection system
type AnomalyDetectorConfig struct {
	// Detection thresholds
	TrafficSpikeThreshold       float64       `yaml:"traffic_spike_threshold"`
	UnusualPatternThreshold     float64       `yaml:"unusual_pattern_threshold"`
	CanvasFloodThreshold        int           `yaml:"canvas_flood_threshold"`
	BruteForceThreshold         int           `yaml:"brute_force_threshold"`
	ModelAbuseThreshold         int           `yaml:"model_abuse_threshold"`
	PipelineFloodingThreshold   int           `yaml:"pipeline_flooding_threshold"`
	WebSocketFloodingThreshold  int           `yaml:"websocket_flooding_threshold"`
	DataExfiltrationThreshold   int64         `yaml:"data_exfiltration_threshold"`
	
	// Detection windows
	AnalysisWindowDuration      time.Duration `yaml:"analysis_window_duration"`
	HistoryRetentionDuration    time.Duration `yaml:"history_retention_duration"`
	
	// Machine learning parameters
	EnableMLDetection           bool          `yaml:"enable_ml_detection"`
	ModelUpdateInterval         time.Duration `yaml:"model_update_interval"`
	MinSamplesForML             int           `yaml:"min_samples_for_ml"`
	AnomalyScoreThreshold       float64       `yaml:"anomaly_score_threshold"`
	
	// Response configuration
	EnableAutomaticResponse     bool          `yaml:"enable_automatic_response"`
	ResponseEscalationEnabled   bool          `yaml:"response_escalation_enabled"`
	NotificationWebhookURL      string        `yaml:"notification_webhook_url"`
	
	// Feature extraction
	ExtractUserBehaviorFeatures bool          `yaml:"extract_user_behavior_features"`
	ExtractNetworkFeatures      bool          `yaml:"extract_network_features"`
	ExtractCanvasFeatures       bool          `yaml:"extract_canvas_features"`
}

// AnomalyDetector provides ML-based anomaly detection with automated response
type AnomalyDetector struct {
	config      AnomalyDetectorConfig
	anomalies   []Anomaly
	patterns    map[string]*BehaviorPattern
	baselines   map[string]*Baseline
	features    map[string]*FeatureExtractor
	responder   *ThreatResponder
	mutex       sync.RWMutex
}

// BehaviorPattern tracks normal behavior patterns for entities
type BehaviorPattern struct {
	EntityID       string                 `json:"entity_id"`
	EntityType     string                 `json:"entity_type"` // ip, user, etc.
	Features       map[string][]float64   `json:"features"`
	Statistics     map[string]*Statistics `json:"statistics"`
	LastUpdated    time.Time              `json:"last_updated"`
	SampleCount    int                    `json:"sample_count"`
}

// Baseline represents normal behavior baseline
type Baseline struct {
	Metric      string    `json:"metric"`
	Mean        float64   `json:"mean"`
	StdDev      float64   `json:"std_dev"`
	Min         float64   `json:"min"`
	Max         float64   `json:"max"`
	Samples     []float64 `json:"samples"`
	LastUpdated time.Time `json:"last_updated"`
}

// Statistics holds statistical measures for a feature
type Statistics struct {
	Mean      float64   `json:"mean"`
	StdDev    float64   `json:"std_dev"`
	Min       float64   `json:"min"`
	Max       float64   `json:"max"`
	Median    float64   `json:"median"`
	Percentiles map[int]float64 `json:"percentiles"`
}

// FeatureExtractor extracts features from events for ML analysis
type FeatureExtractor struct {
	Name        string
	ExtractFunc func(event *SecurityEvent) map[string]float64
}

// SecurityEvent represents a security-relevant event
type SecurityEvent struct {
	ID         string                 `json:"id"`
	Type       string                 `json:"type"`
	Source     string                 `json:"source"`
	Target     string                 `json:"target"`
	Timestamp  time.Time              `json:"timestamp"`
	Metadata   map[string]interface{} `json:"metadata"`
	UserAgent  string                 `json:"user_agent"`
	IP         string                 `json:"ip"`
	UserID     string                 `json:"user_id"`
	Success    bool                   `json:"success"`
	Size       int64                  `json:"size"`
}

// ThreatResponder provides automated threat response
type ThreatResponder struct {
	config      AnomalyDetectorConfig
	actions     map[ThreatLevel][]ResponseAction
	rateLimiter *RateLimiter
	authManager *AuthManager
}

// ResponseAction represents an automated response action
type ResponseAction struct {
	Type        string                 `json:"type"`
	Parameters  map[string]interface{} `json:"parameters"`
	Description string                 `json:"description"`
}

// NewAnomalyDetector creates a new anomaly detector
func NewAnomalyDetector(config AnomalyDetectorConfig, rl *RateLimiter, am *AuthManager) *AnomalyDetector {
	// Set default values
	if config.TrafficSpikeThreshold == 0 {
		config.TrafficSpikeThreshold = 3.0 // 3 standard deviations
	}
	if config.UnusualPatternThreshold == 0 {
		config.UnusualPatternThreshold = 2.5
	}
	if config.CanvasFloodThreshold == 0 {
		config.CanvasFloodThreshold = 1000 // operations per minute
	}
	if config.BruteForceThreshold == 0 {
		config.BruteForceThreshold = 10 // failed attempts
	}
	if config.ModelAbuseThreshold == 0 {
		config.ModelAbuseThreshold = 500 // requests per hour
	}
	if config.PipelineFloodingThreshold == 0 {
		config.PipelineFloodingThreshold = 100 // pipelines per hour
	}
	if config.WebSocketFloodingThreshold == 0 {
		config.WebSocketFloodingThreshold = 10000 // messages per minute
	}
	if config.DataExfiltrationThreshold == 0 {
		config.DataExfiltrationThreshold = 1024 * 1024 * 100 // 100MB
	}
	if config.AnalysisWindowDuration == 0 {
		config.AnalysisWindowDuration = 5 * time.Minute
	}
	if config.HistoryRetentionDuration == 0 {
		config.HistoryRetentionDuration = 24 * time.Hour
	}
	if config.ModelUpdateInterval == 0 {
		config.ModelUpdateInterval = 1 * time.Hour
	}
	if config.MinSamplesForML == 0 {
		config.MinSamplesForML = 100
	}
	if config.AnomalyScoreThreshold == 0 {
		config.AnomalyScoreThreshold = 0.8
	}

	detector := &AnomalyDetector{
		config:    config,
		anomalies: make([]Anomaly, 0),
		patterns:  make(map[string]*BehaviorPattern),
		baselines: make(map[string]*Baseline),
		features:  make(map[string]*FeatureExtractor),
		responder: NewThreatResponder(config, rl, am),
	}

	detector.initializeFeatureExtractors()
	
	// Start background analysis
	go detector.continuousAnalysis()

	return detector
}

// ProcessEvent processes a security event for anomaly detection
func (ad *AnomalyDetector) ProcessEvent(event *SecurityEvent) []Anomaly {
	ad.mutex.Lock()
	defer ad.mutex.Unlock()

	var detectedAnomalies []Anomaly

	// Rule-based detection
	ruleAnomalies := ad.detectRuleBasedAnomalies(event)
	detectedAnomalies = append(detectedAnomalies, ruleAnomalies...)

	// ML-based detection (if enabled)
	if ad.config.EnableMLDetection {
		mlAnomalies := ad.detectMLBasedAnomalies(event)
		detectedAnomalies = append(detectedAnomalies, mlAnomalies...)
	}

	// Update behavior patterns
	ad.updateBehaviorPattern(event)

	// Process detected anomalies
	for _, anomaly := range detectedAnomalies {
		ad.anomalies = append(ad.anomalies, anomaly)
		
		// Trigger automated response if enabled
		if ad.config.EnableAutomaticResponse {
			ad.responder.RespondToAnomaly(&anomaly)
		}
	}

	return detectedAnomalies
}

// detectRuleBasedAnomalies detects anomalies using rule-based approaches
func (ad *AnomalyDetector) detectRuleBasedAnomalies(event *SecurityEvent) []Anomaly {
	var anomalies []Anomaly

	// Canvas flooding detection
	if event.Type == "canvas_operation" {
		if ad.detectCanvasFlooding(event) {
			anomalies = append(anomalies, Anomaly{
				ID:          generateID(),
				Type:        AnomalyTypeCanvasFlood,
				Level:       ThreatLevelMedium,
				Source:      event.Source,
				Description: "Excessive canvas operations detected",
				Confidence:  0.9,
				Timestamp:   time.Now(),
				Metadata: map[string]interface{}{
					"event_id": event.ID,
					"rate":     ad.getCanvasOperationRate(event.Source),
				},
			})
		}
	}

	// Brute force detection
	if event.Type == "authentication" && !event.Success {
		if ad.detectBruteForce(event) {
			anomalies = append(anomalies, Anomaly{
				ID:          generateID(),
				Type:        AnomalyTypeBruteForce,
				Level:       ThreatLevelHigh,
				Source:      event.Source,
				Description: "Brute force authentication attempt detected",
				Confidence:  0.95,
				Timestamp:   time.Now(),
				Metadata: map[string]interface{}{
					"event_id":       event.ID,
					"failed_attempts": ad.getFailedAuthAttempts(event.Source),
				},
			})
		}
	}

	// Model abuse detection
	if event.Type == "model_inference" {
		if ad.detectModelAbuse(event) {
			anomalies = append(anomalies, Anomaly{
				ID:          generateID(),
				Type:        AnomalyTypeModelAbuse,
				Level:       ThreatLevelMedium,
				Source:      event.Source,
				Description: "Excessive model inference requests detected",
				Confidence:  0.8,
				Timestamp:   time.Now(),
				Metadata: map[string]interface{}{
					"event_id":      event.ID,
					"request_count": ad.getModelRequestCount(event.Source),
				},
			})
		}
	}

	// WebSocket flooding detection
	if event.Type == "websocket_message" {
		if ad.detectWebSocketFlooding(event) {
			anomalies = append(anomalies, Anomaly{
				ID:          generateID(),
				Type:        AnomalyTypeWebSocketFlooding,
				Level:       ThreatLevelMedium,
				Source:      event.Source,
				Description: "WebSocket message flooding detected",
				Confidence:  0.85,
				Timestamp:   time.Now(),
				Metadata: map[string]interface{}{
					"event_id":      event.ID,
					"message_rate":  ad.getWebSocketMessageRate(event.Source),
				},
			})
		}
	}

	// Data exfiltration detection
	if event.Size > ad.config.DataExfiltrationThreshold {
		anomalies = append(anomalies, Anomaly{
			ID:          generateID(),
			Type:        AnomalyTypeDataExfiltration,
			Level:       ThreatLevelCritical,
			Source:      event.Source,
			Description: "Potential data exfiltration detected",
			Confidence:  0.7,
			Timestamp:   time.Now(),
			Metadata: map[string]interface{}{
				"event_id":   event.ID,
				"data_size":  event.Size,
				"threshold":  ad.config.DataExfiltrationThreshold,
			},
		})
	}

	return anomalies
}

// detectMLBasedAnomalies detects anomalies using machine learning approaches
func (ad *AnomalyDetector) detectMLBasedAnomalies(event *SecurityEvent) []Anomaly {
	var anomalies []Anomaly

	// Extract features from the event
	features := ad.extractFeatures(event)
	
	// Calculate anomaly score using various methods
	score := ad.calculateAnomalyScore(event.Source, features)
	
	if score > ad.config.AnomalyScoreThreshold {
		confidence := math.Min(score, 1.0)
		level := ad.determineTheatLevel(score)
		
		anomalies = append(anomalies, Anomaly{
			ID:          generateID(),
			Type:        AnomalyTypeUnusualPattern,
			Level:       level,
			Source:      event.Source,
			Description: fmt.Sprintf("Unusual behavior pattern detected (score: %.2f)", score),
			Confidence:  confidence,
			Timestamp:   time.Now(),
			Metadata: map[string]interface{}{
				"event_id":      event.ID,
				"anomaly_score": score,
				"features":      features,
			},
		})
	}

	return anomalies
}

// Helper methods for rule-based detection

func (ad *AnomalyDetector) detectCanvasFlooding(event *SecurityEvent) bool {
	rate := ad.getCanvasOperationRate(event.Source)
	return rate > float64(ad.config.CanvasFloodThreshold)
}

func (ad *AnomalyDetector) detectBruteForce(event *SecurityEvent) bool {
	attempts := ad.getFailedAuthAttempts(event.Source)
	return attempts > ad.config.BruteForceThreshold
}

func (ad *AnomalyDetector) detectModelAbuse(event *SecurityEvent) bool {
	count := ad.getModelRequestCount(event.Source)
	return count > ad.config.ModelAbuseThreshold
}

func (ad *AnomalyDetector) detectWebSocketFlooding(event *SecurityEvent) bool {
	rate := ad.getWebSocketMessageRate(event.Source)
	return rate > float64(ad.config.WebSocketFloodingThreshold)
}

// Helper methods for rate calculation (simplified implementation)
func (ad *AnomalyDetector) getCanvasOperationRate(source string) float64 {
	// Count canvas operations in the last minute
	count := 0
	cutoff := time.Now().Add(-1 * time.Minute)
	
	for _, anomaly := range ad.anomalies {
		if anomaly.Source == source && anomaly.Type == AnomalyTypeCanvasFlood && anomaly.Timestamp.After(cutoff) {
			count++
		}
	}
	
	return float64(count)
}

func (ad *AnomalyDetector) getFailedAuthAttempts(source string) int {
	count := 0
	cutoff := time.Now().Add(-15 * time.Minute) // 15-minute window
	
	for _, anomaly := range ad.anomalies {
		if anomaly.Source == source && anomaly.Type == AnomalyTypeBruteForce && anomaly.Timestamp.After(cutoff) {
			count++
		}
	}
	
	return count
}

func (ad *AnomalyDetector) getModelRequestCount(source string) int {
	count := 0
	cutoff := time.Now().Add(-1 * time.Hour)
	
	for _, anomaly := range ad.anomalies {
		if anomaly.Source == source && anomaly.Type == AnomalyTypeModelAbuse && anomaly.Timestamp.After(cutoff) {
			count++
		}
	}
	
	return count
}

func (ad *AnomalyDetector) getWebSocketMessageRate(source string) float64 {
	count := 0
	cutoff := time.Now().Add(-1 * time.Minute)
	
	for _, anomaly := range ad.anomalies {
		if anomaly.Source == source && anomaly.Type == AnomalyTypeWebSocketFlooding && anomaly.Timestamp.After(cutoff) {
			count++
		}
	}
	
	return float64(count)
}

// Feature extraction methods
func (ad *AnomalyDetector) initializeFeatureExtractors() {
	if ad.config.ExtractUserBehaviorFeatures {
		ad.features["user_behavior"] = &FeatureExtractor{
			Name: "user_behavior",
			ExtractFunc: func(event *SecurityEvent) map[string]float64 {
				features := make(map[string]float64)
				
				// Time-based features
				hour := float64(event.Timestamp.Hour())
				dayOfWeek := float64(event.Timestamp.Weekday())
				
				features["hour_of_day"] = hour
				features["day_of_week"] = dayOfWeek
				features["is_weekend"] = 0
				if dayOfWeek == 0 || dayOfWeek == 6 {
					features["is_weekend"] = 1
				}
				
				// Request size feature
				features["request_size"] = float64(event.Size)
				
				return features
			},
		}
	}

	if ad.config.ExtractNetworkFeatures {
		ad.features["network"] = &FeatureExtractor{
			Name: "network",
			ExtractFunc: func(event *SecurityEvent) map[string]float64 {
				features := make(map[string]float64)
				
				// User agent entropy (simplified)
				features["user_agent_length"] = float64(len(event.UserAgent))
				
				// IP-based features would go here
				features["is_internal_ip"] = 0 // Simplified
				
				return features
			},
		}
	}

	if ad.config.ExtractCanvasFeatures {
		ad.features["canvas"] = &FeatureExtractor{
			Name: "canvas",
			ExtractFunc: func(event *SecurityEvent) map[string]float64 {
				features := make(map[string]float64)
				
				if event.Type == "canvas_operation" {
					// Canvas-specific features
					if opType, ok := event.Metadata["operation_type"].(string); ok {
						features["is_create_operation"] = 0
						features["is_update_operation"] = 0
						features["is_delete_operation"] = 0
						
						switch opType {
						case "create":
							features["is_create_operation"] = 1
						case "update":
							features["is_update_operation"] = 1
						case "delete":
							features["is_delete_operation"] = 1
						}
					}
				}
				
				return features
			},
		}
	}
}

func (ad *AnomalyDetector) extractFeatures(event *SecurityEvent) map[string]float64 {
	allFeatures := make(map[string]float64)
	
	for _, extractor := range ad.features {
		features := extractor.ExtractFunc(event)
		for k, v := range features {
			allFeatures[fmt.Sprintf("%s_%s", extractor.Name, k)] = v
		}
	}
	
	return allFeatures
}

// ML-based anomaly detection methods
func (ad *AnomalyDetector) calculateAnomalyScore(source string, features map[string]float64) float64 {
	pattern := ad.patterns[source]
	if pattern == nil || pattern.SampleCount < ad.config.MinSamplesForML {
		return 0.0 // Not enough data for ML detection
	}
	
	score := 0.0
	featureCount := 0
	
	for featureName, value := range features {
		if stats, exists := pattern.Statistics[featureName]; exists {
			// Calculate z-score based anomaly
			if stats.StdDev > 0 {
				zScore := math.Abs((value - stats.Mean) / stats.StdDev)
				featureScore := math.Min(zScore/3.0, 1.0) // Normalize to 0-1
				score += featureScore
				featureCount++
			}
		}
	}
	
	if featureCount > 0 {
		score = score / float64(featureCount)
	}
	
	return score
}

func (ad *AnomalyDetector) updateBehaviorPattern(event *SecurityEvent) {
	pattern := ad.patterns[event.Source]
	if pattern == nil {
		pattern = &BehaviorPattern{
			EntityID:    event.Source,
			EntityType:  "user", // Could be determined dynamically
			Features:    make(map[string][]float64),
			Statistics:  make(map[string]*Statistics),
			LastUpdated: time.Now(),
			SampleCount: 0,
		}
		ad.patterns[event.Source] = pattern
	}
	
	// Extract and store features
	features := ad.extractFeatures(event)
	for name, value := range features {
		pattern.Features[name] = append(pattern.Features[name], value)
		
		// Keep only recent samples (sliding window)
		maxSamples := 1000
		if len(pattern.Features[name]) > maxSamples {
			pattern.Features[name] = pattern.Features[name][len(pattern.Features[name])-maxSamples:]
		}
		
		// Update statistics
		pattern.Statistics[name] = ad.calculateStatistics(pattern.Features[name])
	}
	
	pattern.SampleCount++
	pattern.LastUpdated = time.Now()
}

func (ad *AnomalyDetector) calculateStatistics(values []float64) *Statistics {
	if len(values) == 0 {
		return &Statistics{}
	}
	
	// Sort for percentile calculations
	sorted := make([]float64, len(values))
	copy(sorted, values)
	sort.Float64s(sorted)
	
	// Calculate mean
	sum := 0.0
	for _, v := range values {
		sum += v
	}
	mean := sum / float64(len(values))
	
	// Calculate standard deviation
	variance := 0.0
	for _, v := range values {
		variance += math.Pow(v-mean, 2)
	}
	stdDev := math.Sqrt(variance / float64(len(values)))
	
	// Calculate percentiles
	percentiles := make(map[int]float64)
	for _, p := range []int{25, 50, 75, 90, 95, 99} {
		index := int(float64(len(sorted)-1) * float64(p) / 100.0)
		percentiles[p] = sorted[index]
	}
	
	return &Statistics{
		Mean:        mean,
		StdDev:      stdDev,
		Min:         sorted[0],
		Max:         sorted[len(sorted)-1],
		Median:      percentiles[50],
		Percentiles: percentiles,
	}
}

func (ad *AnomalyDetector) determineTheatLevel(score float64) ThreatLevel {
	if score >= 0.9 {
		return ThreatLevelCritical
	} else if score >= 0.8 {
		return ThreatLevelHigh
	} else if score >= 0.6 {
		return ThreatLevelMedium
	}
	return ThreatLevelLow
}

// Background analysis
func (ad *AnomalyDetector) continuousAnalysis() {
	ticker := time.NewTicker(ad.config.ModelUpdateInterval)
	defer ticker.Stop()
	
	for range ticker.C {
		ad.performPeriodicAnalysis()
		ad.cleanupOldData()
	}
}

func (ad *AnomalyDetector) performPeriodicAnalysis() {
	ad.mutex.Lock()
	defer ad.mutex.Unlock()
	
	// Update baselines
	ad.updateBaselines()
	
	// Perform batch anomaly detection on recent patterns
	ad.detectBatchAnomalies()
}

func (ad *AnomalyDetector) updateBaselines() {
	// This would typically update ML models or statistical baselines
	// Implementation depends on the specific ML framework used
}

func (ad *AnomalyDetector) detectBatchAnomalies() {
	// Perform batch analysis on accumulated data
	// Look for trends and patterns that might not be visible in individual events
}

func (ad *AnomalyDetector) cleanupOldData() {
	cutoff := time.Now().Add(-ad.config.HistoryRetentionDuration)
	
	// Clean up old anomalies
	filtered := make([]Anomaly, 0)
	for _, anomaly := range ad.anomalies {
		if anomaly.Timestamp.After(cutoff) {
			filtered = append(filtered, anomaly)
		}
	}
	ad.anomalies = filtered
}

// Public methods for querying anomalies
func (ad *AnomalyDetector) GetAnomalies(since time.Time) []Anomaly {
	ad.mutex.RLock()
	defer ad.mutex.RUnlock()
	
	var result []Anomaly
	for _, anomaly := range ad.anomalies {
		if anomaly.Timestamp.After(since) {
			result = append(result, anomaly)
		}
	}
	return result
}

func (ad *AnomalyDetector) GetAnomaliesBySource(source string) []Anomaly {
	ad.mutex.RLock()
	defer ad.mutex.RUnlock()
	
	var result []Anomaly
	for _, anomaly := range ad.anomalies {
		if anomaly.Source == source {
			result = append(result, anomaly)
		}
	}
	return result
}

func (ad *AnomalyDetector) ResolveAnomaly(anomalyID string) error {
	ad.mutex.Lock()
	defer ad.mutex.Unlock()
	
	for i := range ad.anomalies {
		if ad.anomalies[i].ID == anomalyID {
			ad.anomalies[i].Resolved = true
			return nil
		}
	}
	return fmt.Errorf("anomaly not found: %s", anomalyID)
}

// NewThreatResponder creates a new threat responder
func NewThreatResponder(config AnomalyDetectorConfig, rl *RateLimiter, am *AuthManager) *ThreatResponder {
	responder := &ThreatResponder{
		config:      config,
		actions:     make(map[ThreatLevel][]ResponseAction),
		rateLimiter: rl,
		authManager: am,
	}
	
	responder.initializeResponseActions()
	return responder
}

func (tr *ThreatResponder) initializeResponseActions() {
	// Low threat level actions
	tr.actions[ThreatLevelLow] = []ResponseAction{
		{
			Type:        "log",
			Description: "Log the anomaly for review",
			Parameters: map[string]interface{}{
				"severity": "info",
			},
		},
	}
	
	// Medium threat level actions
	tr.actions[ThreatLevelMedium] = []ResponseAction{
		{
			Type:        "rate_limit",
			Description: "Apply stricter rate limiting",
			Parameters: map[string]interface{}{
				"multiplier": 0.5,
				"duration":   "1h",
			},
		},
		{
			Type:        "notify",
			Description: "Send notification to security team",
			Parameters: map[string]interface{}{
				"channel": "security-alerts",
			},
		},
	}
	
	// High threat level actions
	tr.actions[ThreatLevelHigh] = []ResponseAction{
		{
			Type:        "temporary_ban",
			Description: "Temporarily ban the source",
			Parameters: map[string]interface{}{
				"duration": "1h",
			},
		},
		{
			Type:        "revoke_sessions",
			Description: "Revoke active sessions",
			Parameters: map[string]interface{}{
				"user_sessions": true,
			},
		},
	}
	
	// Critical threat level actions
	tr.actions[ThreatLevelCritical] = []ResponseAction{
		{
			Type:        "immediate_ban",
			Description: "Immediately ban the source",
			Parameters: map[string]interface{}{
				"duration": "24h",
			},
		},
		{
			Type:        "emergency_alert",
			Description: "Send emergency alert",
			Parameters: map[string]interface{}{
				"escalate": true,
			},
		},
	}
}

// RespondToAnomaly executes automated response actions for an anomaly
func (tr *ThreatResponder) RespondToAnomaly(anomaly *Anomaly) {
	actions := tr.actions[anomaly.Level]
	
	for _, action := range actions {
		err := tr.executeAction(anomaly, action)
		if err != nil {
			// Log error but continue with other actions
			continue
		}
		
		// Record action taken
		anomaly.Actions = append(anomaly.Actions, action.Description)
	}
}

func (tr *ThreatResponder) executeAction(anomaly *Anomaly, action ResponseAction) error {
	switch action.Type {
	case "log":
		// Log the anomaly (implementation depends on logging framework)
		return nil
		
	case "rate_limit":
		if tr.rateLimiter != nil {
			// Apply stricter rate limiting
			// Implementation would modify rate limits for the source
		}
		return nil
		
	case "temporary_ban", "immediate_ban":
		if tr.rateLimiter != nil {
			duration := 1 * time.Hour
			if d, ok := action.Parameters["duration"].(string); ok {
				if parsed, err := time.ParseDuration(d); err == nil {
					duration = parsed
				}
			}
			tr.rateLimiter.BanIP(anomaly.Source, duration)
		}
		return nil
		
	case "revoke_sessions":
		if tr.authManager != nil {
			// Revoke user sessions (simplified implementation)
			// Would need to identify and revoke actual sessions
		}
		return nil
		
	case "notify", "emergency_alert":
		// Send notifications (implementation depends on notification system)
		return nil
		
	default:
		return fmt.Errorf("unknown action type: %s", action.Type)
	}
}
