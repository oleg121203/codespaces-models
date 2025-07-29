package pipeline

import (
	"fmt"
	"math"
	"math/rand"
	"sync"
	"time"
)

// ABTestManager manages A/B tests for pipeline and model comparison
type ABTestManager struct {
	tests       map[string]*ABTest
	experiments map[string]*Experiment
	results     map[string]*TestResult
	traffic     *TrafficSplitter
	metrics     *ABMetricsCollector
	analyzer    *StatisticalAnalyzer
	mutex       sync.RWMutex
}

// ABTest represents an A/B test configuration
type ABTest struct {
	ID               string                 `json:"id"`
	Name             string                 `json:"name"`
	Description      string                 `json:"description"`
	Status           string                 `json:"status"` // "draft", "running", "paused", "completed"
	Type             string                 `json:"type"`   // "model_comparison", "pipeline_comparison", "parameter_tuning"
	Variants         []*TestVariant         `json:"variants"`
	TrafficSplit     map[string]float64     `json:"traffic_split"` // variant_id -> percentage
	Hypothesis       string                 `json:"hypothesis"`
	SuccessMetrics   []string               `json:"success_metrics"`
	GuardrailMetrics []string               `json:"guardrail_metrics"`
	StartTime        time.Time              `json:"start_time"`
	EndTime          *time.Time             `json:"end_time,omitempty"`
	Duration         time.Duration          `json:"duration"`
	MinSampleSize    int                    `json:"min_sample_size"`
	MaxSampleSize    int                    `json:"max_sample_size"`
	Confidence       float64                `json:"confidence"`  // e.g., 0.95 for 95%
	PowerLevel       float64                `json:"power_level"` // e.g., 0.8 for 80%
	CreatedBy        string                 `json:"created_by"`
	Tags             []string               `json:"tags"`
	Metadata         map[string]interface{} `json:"metadata"`
}

// TestVariant represents a variant in an A/B test
type TestVariant struct {
	ID             string                 `json:"id"`
	Name           string                 `json:"name"`
	Description    string                 `json:"description"`
	IsControl      bool                   `json:"is_control"`
	Configuration  map[string]interface{} `json:"configuration"`
	PipelineConfig *PipelineConfiguration `json:"pipeline_config,omitempty"`
	ModelConfig    *ModelConfiguration    `json:"model_config,omitempty"`
	Parameters     map[string]interface{} `json:"parameters"`
}

// ModelConfiguration represents model-specific configuration for a variant
type ModelConfiguration struct {
	ModelID          string                 `json:"model_id"`
	ModelName        string                 `json:"model_name"`
	Provider         string                 `json:"provider"`
	Version          string                 `json:"version"`
	Parameters       map[string]interface{} `json:"parameters"`
	Temperature      float64                `json:"temperature,omitempty"`
	MaxTokens        int                    `json:"max_tokens,omitempty"`
	TopP             float64                `json:"top_p,omitempty"`
	FrequencyPenalty float64                `json:"frequency_penalty,omitempty"`
	PresencePenalty  float64                `json:"presence_penalty,omitempty"`
}

// Experiment represents a running experiment instance
type Experiment struct {
	ID               string                    `json:"id"`
	TestID           string                    `json:"test_id"`
	StartTime        time.Time                 `json:"start_time"`
	CurrentSamples   map[string]int            `json:"current_samples"` // variant_id -> count
	Results          map[string]*VariantResult `json:"results"`
	Status           string                    `json:"status"`
	LastUpdated      time.Time                 `json:"last_updated"`
	EarlyStopChecked bool                      `json:"early_stop_checked"`
	Metadata         map[string]interface{}    `json:"metadata"`
}

// VariantResult stores results for a specific variant
type VariantResult struct {
	VariantID   string              `json:"variant_id"`
	SampleCount int                 `json:"sample_count"`
	Metrics     map[string]float64  `json:"metrics"`
	SuccessRate float64             `json:"success_rate"`
	ErrorRate   float64             `json:"error_rate"`
	AvgLatency  time.Duration       `json:"avg_latency"`
	AvgCost     float64             `json:"avg_cost"`
	Confidence  float64             `json:"confidence"`
	StatSummary *StatisticalSummary `json:"statistical_summary"`
}

// StatisticalSummary provides statistical analysis of results
type StatisticalSummary struct {
	Mean       float64 `json:"mean"`
	Median     float64 `json:"median"`
	StdDev     float64 `json:"std_dev"`
	Min        float64 `json:"min"`
	Max        float64 `json:"max"`
	P25        float64 `json:"p25"`
	P75        float64 `json:"p75"`
	P95        float64 `json:"p95"`
	P99        float64 `json:"p99"`
	SampleSize int     `json:"sample_size"`
}

// TestResult represents the final result of an A/B test
type TestResult struct {
	TestID         string                     `json:"test_id"`
	Winner         string                     `json:"winner"` // variant_id or "inconclusive"
	Confidence     float64                    `json:"confidence"`
	PValue         float64                    `json:"p_value"`
	EffectSize     float64                    `json:"effect_size"`
	Recommendation string                     `json:"recommendation"`
	Summary        string                     `json:"summary"`
	VariantResults map[string]*VariantResult  `json:"variant_results"`
	CompletedAt    time.Time                  `json:"completed_at"`
	Duration       time.Duration              `json:"duration"`
	TotalSamples   int                        `json:"total_samples"`
	StatTests      map[string]*StatTestResult `json:"statistical_tests"`
}

// StatTestResult represents the result of a statistical test
type StatTestResult struct {
	TestName      string  `json:"test_name"`
	PValue        float64 `json:"p_value"`
	TestStat      float64 `json:"test_statistic"`
	CriticalValue float64 `json:"critical_value"`
	IsSignificant bool    `json:"is_significant"`
	EffectSize    float64 `json:"effect_size"`
}

// TrafficSplitter handles traffic allocation for A/B tests
type TrafficSplitter struct {
	rules  map[string]*SplitRule
	random *rand.Rand
	mutex  sync.RWMutex
}

// SplitRule defines how to split traffic for a test
type SplitRule struct {
	TestID   string             `json:"test_id"`
	Variants []string           `json:"variants"`
	Weights  map[string]float64 `json:"weights"`
	Criteria *SplitCriteria     `json:"criteria,omitempty"`
	IsActive bool               `json:"is_active"`
}

// SplitCriteria defines criteria for traffic splitting
type SplitCriteria struct {
	UserGroups        []string `json:"user_groups,omitempty"`
	GeographicRegions []string `json:"geographic_regions,omitempty"`
	TimeWindows       []string `json:"time_windows,omitempty"`
	CustomRules       []string `json:"custom_rules,omitempty"`
}

// ABMetricsCollector collects metrics for A/B tests
type ABMetricsCollector struct {
	metrics map[string]*MetricDefinition
	data    map[string][]*MetricData
	mutex   sync.RWMutex
}

// MetricDefinition defines a metric to track
type MetricDefinition struct {
	Name        string `json:"name"`
	Type        string `json:"type"` // "counter", "gauge", "histogram", "timer"
	Unit        string `json:"unit"`
	Description string `json:"description"`
	Aggregation string `json:"aggregation"` // "sum", "avg", "count", "rate"
}

// MetricData represents a metric data point
type MetricData struct {
	TestID     string                 `json:"test_id"`
	VariantID  string                 `json:"variant_id"`
	MetricName string                 `json:"metric_name"`
	Value      float64                `json:"value"`
	Timestamp  time.Time              `json:"timestamp"`
	Tags       map[string]string      `json:"tags,omitempty"`
	Context    map[string]interface{} `json:"context,omitempty"`
}

// StatisticalAnalyzer performs statistical analysis on test results
type StatisticalAnalyzer struct {
	tests map[string]StatisticalTest
}

// StatisticalTest interface for different statistical tests
type StatisticalTest interface {
	RunTest(control, variant []float64) (*StatTestResult, error)
	GetName() string
}

// NewABTestManager creates a new A/B test manager
func NewABTestManager() *ABTestManager {
	return &ABTestManager{
		tests:       make(map[string]*ABTest),
		experiments: make(map[string]*Experiment),
		results:     make(map[string]*TestResult),
		traffic:     NewTrafficSplitter(),
		metrics:     NewABMetricsCollector(),
		analyzer:    NewStatisticalAnalyzer(),
	}
}

// CreateTest creates a new A/B test
func (abm *ABTestManager) CreateTest(test *ABTest) error {
	abm.mutex.Lock()
	defer abm.mutex.Unlock()

	// Validate test configuration
	if err := abm.validateTest(test); err != nil {
		return fmt.Errorf("test validation failed: %w", err)
	}

	// Generate ID if not provided
	if test.ID == "" {
		test.ID = fmt.Sprintf("test_%d", time.Now().Unix())
	}

	test.Status = "draft"
	abm.tests[test.ID] = test

	return nil
}

// StartTest starts an A/B test
func (abm *ABTestManager) StartTest(testID string) error {
	abm.mutex.Lock()
	defer abm.mutex.Unlock()

	test, exists := abm.tests[testID]
	if !exists {
		return fmt.Errorf("test not found: %s", testID)
	}

	if test.Status != "draft" && test.Status != "paused" {
		return fmt.Errorf("test is not in a startable state: %s", test.Status)
	}

	// Create experiment
	experiment := &Experiment{
		ID:             fmt.Sprintf("exp_%s_%d", testID, time.Now().Unix()),
		TestID:         testID,
		StartTime:      time.Now(),
		CurrentSamples: make(map[string]int),
		Results:        make(map[string]*VariantResult),
		Status:         "running",
		LastUpdated:    time.Now(),
	}

	// Initialize results for each variant
	for _, variant := range test.Variants {
		experiment.Results[variant.ID] = &VariantResult{
			VariantID:   variant.ID,
			SampleCount: 0,
			Metrics:     make(map[string]float64),
		}
	}

	abm.experiments[experiment.ID] = experiment

	// Configure traffic splitting
	rule := &SplitRule{
		TestID:   testID,
		Variants: make([]string, len(test.Variants)),
		Weights:  test.TrafficSplit,
		IsActive: true,
	}

	for i, variant := range test.Variants {
		rule.Variants[i] = variant.ID
	}

	abm.traffic.AddRule(testID, rule)

	// Update test status
	test.Status = "running"
	test.StartTime = time.Now()

	return nil
}

// GetVariantForRequest determines which variant to use for a request
func (abm *ABTestManager) GetVariantForRequest(testID string, requestContext map[string]interface{}) (string, error) {
	abm.mutex.RLock()
	defer abm.mutex.RUnlock()

	test, exists := abm.tests[testID]
	if !exists {
		return "", fmt.Errorf("test not found: %s", testID)
	}

	if test.Status != "running" {
		return "", fmt.Errorf("test is not running: %s", test.Status)
	}

	return abm.traffic.GetVariant(testID, requestContext)
}

// RecordMetric records a metric for an A/B test
func (abm *ABTestManager) RecordMetric(testID, variantID, metricName string, value float64, context map[string]interface{}) error {
	return abm.metrics.RecordMetric(&MetricData{
		TestID:     testID,
		VariantID:  variantID,
		MetricName: metricName,
		Value:      value,
		Timestamp:  time.Now(),
		Context:    context,
	})
}

// AnalyzeTest analyzes current test results
func (abm *ABTestManager) AnalyzeTest(testID string) (*TestResult, error) {
	abm.mutex.RLock()
	defer abm.mutex.RUnlock()

	test, exists := abm.tests[testID]
	if !exists {
		return nil, fmt.Errorf("test not found: %s", testID)
	}

	experiment := abm.getLatestExperiment(testID)
	if experiment == nil {
		return nil, fmt.Errorf("no running experiment found for test: %s", testID)
	}

	// Collect current metrics
	results := make(map[string]*VariantResult)
	for variantID, result := range experiment.Results {
		// Get latest metrics from collector
		metrics := abm.metrics.GetMetrics(testID, variantID)
		result.Metrics = metrics
		results[variantID] = result
	}

	// Perform statistical analysis
	winner, confidence, pValue := abm.analyzer.AnalyzeResults(results, test.Confidence)

	// Create test result
	testResult := &TestResult{
		TestID:         testID,
		Winner:         winner,
		Confidence:     confidence,
		PValue:         pValue,
		VariantResults: results,
		CompletedAt:    time.Now(),
		Duration:       time.Since(test.StartTime),
		TotalSamples:   abm.getTotalSamples(results),
	}

	// Generate recommendation
	testResult.Recommendation = abm.generateRecommendation(testResult)

	return testResult, nil
}

// StopTest stops a running test
func (abm *ABTestManager) StopTest(testID string) error {
	abm.mutex.Lock()
	defer abm.mutex.Unlock()

	test, exists := abm.tests[testID]
	if !exists {
		return fmt.Errorf("test not found: %s", testID)
	}

	if test.Status != "running" {
		return fmt.Errorf("test is not running: %s", test.Status)
	}

	// Analyze final results
	result, err := abm.AnalyzeTest(testID)
	if err != nil {
		return fmt.Errorf("failed to analyze test results: %w", err)
	}

	// Store final results
	abm.results[testID] = result

	// Update test status
	test.Status = "completed"
	now := time.Now()
	test.EndTime = &now

	// Deactivate traffic rule
	abm.traffic.DeactivateRule(testID)

	return nil
}

// Helper methods

func (abm *ABTestManager) validateTest(test *ABTest) error {
	if test.Name == "" {
		return fmt.Errorf("test name is required")
	}

	if len(test.Variants) < 2 {
		return fmt.Errorf("at least 2 variants are required")
	}

	// Validate traffic split sums to 1.0
	total := 0.0
	for _, weight := range test.TrafficSplit {
		total += weight
	}
	if math.Abs(total-1.0) > 0.001 {
		return fmt.Errorf("traffic split weights must sum to 1.0, got %.3f", total)
	}

	return nil
}

func (abm *ABTestManager) getLatestExperiment(testID string) *Experiment {
	var latest *Experiment
	for _, exp := range abm.experiments {
		if exp.TestID == testID && (latest == nil || exp.StartTime.After(latest.StartTime)) {
			latest = exp
		}
	}
	return latest
}

func (abm *ABTestManager) getTotalSamples(results map[string]*VariantResult) int {
	total := 0
	for _, result := range results {
		total += result.SampleCount
	}
	return total
}

func (abm *ABTestManager) generateRecommendation(result *TestResult) string {
	if result.Winner == "inconclusive" {
		return "Results are inconclusive. Consider running the test longer or increasing sample size."
	}

	winnerResult := result.VariantResults[result.Winner]
	recommendation := fmt.Sprintf("Variant %s shows statistically significant improvement. ", result.Winner)

	if winnerResult != nil {
		recommendation += fmt.Sprintf("Confidence: %.1f%%, Effect size: %.3f",
			result.Confidence*100, result.EffectSize)
	}

	return recommendation
}

// TrafficSplitter implementation

func NewTrafficSplitter() *TrafficSplitter {
	return &TrafficSplitter{
		rules:  make(map[string]*SplitRule),
		random: rand.New(rand.NewSource(time.Now().UnixNano())),
	}
}

func (ts *TrafficSplitter) AddRule(testID string, rule *SplitRule) {
	ts.mutex.Lock()
	defer ts.mutex.Unlock()
	ts.rules[testID] = rule
}

func (ts *TrafficSplitter) GetVariant(testID string, context map[string]interface{}) (string, error) {
	ts.mutex.RLock()
	defer ts.mutex.RUnlock()

	rule, exists := ts.rules[testID]
	if !exists || !rule.IsActive {
		return "", fmt.Errorf("no active rule found for test: %s", testID)
	}

	// Simple random assignment based on weights
	randomValue := ts.random.Float64()
	cumulative := 0.0

	for _, variantID := range rule.Variants {
		weight := rule.Weights[variantID]
		cumulative += weight
		if randomValue <= cumulative {
			return variantID, nil
		}
	}

	// Fallback to first variant
	if len(rule.Variants) > 0 {
		return rule.Variants[0], nil
	}

	return "", fmt.Errorf("no variants available for test: %s", testID)
}

func (ts *TrafficSplitter) DeactivateRule(testID string) {
	ts.mutex.Lock()
	defer ts.mutex.Unlock()
	if rule, exists := ts.rules[testID]; exists {
		rule.IsActive = false
	}
}

// ABMetricsCollector implementation

func NewABMetricsCollector() *ABMetricsCollector {
	return &ABMetricsCollector{
		metrics: make(map[string]*MetricDefinition),
		data:    make(map[string][]*MetricData),
	}
}

func (mc *ABMetricsCollector) RecordMetric(data *MetricData) error {
	mc.mutex.Lock()
	defer mc.mutex.Unlock()

	key := fmt.Sprintf("%s:%s", data.TestID, data.VariantID)
	if _, exists := mc.data[key]; !exists {
		mc.data[key] = make([]*MetricData, 0)
	}

	mc.data[key] = append(mc.data[key], data)
	return nil
}

func (mc *ABMetricsCollector) GetMetrics(testID, variantID string) map[string]float64 {
	mc.mutex.RLock()
	defer mc.mutex.RUnlock()

	key := fmt.Sprintf("%s:%s", testID, variantID)
	data, exists := mc.data[key]
	if !exists {
		return make(map[string]float64)
	}

	// Aggregate metrics
	metrics := make(map[string]float64)
	counts := make(map[string]int)

	for _, point := range data {
		if existing, exists := metrics[point.MetricName]; exists {
			metrics[point.MetricName] = existing + point.Value
		} else {
			metrics[point.MetricName] = point.Value
		}
		counts[point.MetricName]++
	}

	// Calculate averages where appropriate
	for metric, total := range metrics {
		if counts[metric] > 1 {
			metrics[metric] = total / float64(counts[metric])
		}
	}

	return metrics
}

// StatisticalAnalyzer implementation

func NewStatisticalAnalyzer() *StatisticalAnalyzer {
	return &StatisticalAnalyzer{
		tests: make(map[string]StatisticalTest),
	}
}

func (sa *StatisticalAnalyzer) AnalyzeResults(results map[string]*VariantResult, confidenceLevel float64) (string, float64, float64) {
	// Simplified analysis - would be more sophisticated in reality
	if len(results) < 2 {
		return "inconclusive", 0.0, 1.0
	}

	var bestVariant string
	var bestMetric float64

	// Find variant with highest success rate
	for variantID, result := range results {
		if result.SuccessRate > bestMetric {
			bestMetric = result.SuccessRate
			bestVariant = variantID
		}
	}

	// Simple confidence calculation (would use proper statistical tests)
	confidence := 0.85 // Placeholder
	pValue := 0.05     // Placeholder

	if confidence >= confidenceLevel {
		return bestVariant, confidence, pValue
	}

	return "inconclusive", confidence, pValue
}
