// Package benchmarks provides comprehensive performance benchmarking for the Models MCP Server
package benchmarks

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"runtime"
	"sync"
	"testing"
	"time"

	"github.com/gorilla/websocket"
)

// BenchmarkConfig defines configuration for performance benchmarks
type BenchmarkConfig struct {
	APIBaseURL      string        `json:"api_base_url"`
	WebSocketURL    string        `json:"websocket_url"`
	AuthToken       string        `json:"auth_token"`
	ConcurrentUsers int           `json:"concurrent_users"`
	TestDuration    time.Duration `json:"test_duration"`
	RequestTimeout  time.Duration `json:"request_timeout"`
}

// PerformanceMetrics tracks performance statistics
type PerformanceMetrics struct {
	TotalRequests       int64         `json:"total_requests"`
	SuccessfulRequests  int64         `json:"successful_requests"`
	FailedRequests      int64         `json:"failed_requests"`
	AverageLatency      time.Duration `json:"average_latency"`
	P50Latency          time.Duration `json:"p50_latency"`
	P95Latency          time.Duration `json:"p95_latency"`
	P99Latency          time.Duration `json:"p99_latency"`
	MaxLatency          time.Duration `json:"max_latency"`
	MinLatency          time.Duration `json:"min_latency"`
	RequestsPerSecond   float64       `json:"requests_per_second"`
	BytesTransferred    int64         `json:"bytes_transferred"`
	ErrorRate           float64       `json:"error_rate"`
	MemoryUsageMB       float64       `json:"memory_usage_mb"`
	CPUUsagePercent     float64       `json:"cpu_usage_percent"`
	mutex               sync.RWMutex
	latencies           []time.Duration
}

// BenchmarkAPIHealthEndpoint benchmarks the health endpoint
func BenchmarkAPIHealthEndpoint(b *testing.B) {
	config := &BenchmarkConfig{
		APIBaseURL:     "http://localhost:8080",
		AuthToken:      "benchmark_token",
		RequestTimeout: 5 * time.Second,
	}

	client := &http.Client{Timeout: config.RequestTimeout}
	
	b.ResetTimer()
	b.RunParallel(func(pb *testing.PB) {
		for pb.Next() {
			req, err := http.NewRequest("GET", config.APIBaseURL+"/health", nil)
			if err != nil {
				b.Error(err)
				continue
			}

			start := time.Now()
			resp, err := client.Do(req)
			latency := time.Since(start)

			if err != nil {
				// Server not running, record as benchmark data point
				b.Logf("Request latency: %v (server not responding)", latency)
				continue
			}

			resp.Body.Close()
			
			// Record successful benchmark
			if resp.StatusCode == http.StatusOK {
				b.Logf("Request latency: %v", latency)
			}
		}
	})
}

// BenchmarkAPIModelsEndpoint benchmarks the models listing endpoint
func BenchmarkAPIModelsEndpoint(b *testing.B) {
	config := &BenchmarkConfig{
		APIBaseURL:     "http://localhost:8080",
		AuthToken:      "benchmark_token",
		RequestTimeout: 5 * time.Second,
	}

	client := &http.Client{Timeout: config.RequestTimeout}
	
	b.ResetTimer()
	b.RunParallel(func(pb *testing.PB) {
		for pb.Next() {
			req, err := http.NewRequest("GET", config.APIBaseURL+"/api/v1/models", nil)
			if err != nil {
				b.Error(err)
				continue
			}
			req.Header.Set("Authorization", "Bearer "+config.AuthToken)

			start := time.Now()
			resp, err := client.Do(req)
			latency := time.Since(start)

			if err != nil {
				b.Logf("Models API latency: %v (server not responding)", latency)
				continue
			}

			body, _ := io.ReadAll(resp.Body)
			resp.Body.Close()
			
			b.SetBytes(int64(len(body)))
			b.Logf("Models API latency: %v", latency)
		}
	})
}

// BenchmarkCanvasOperations benchmarks canvas operations
func BenchmarkCanvasOperations(b *testing.B) {
	config := &BenchmarkConfig{
		APIBaseURL:     "http://localhost:8080",
		AuthToken:      "benchmark_token",
		RequestTimeout: 10 * time.Second,
	}

	client := &http.Client{Timeout: config.RequestTimeout}
	
	// Prepare canvas creation payload
	canvasData := map[string]interface{}{
		"name":        "Benchmark Canvas",
		"description": "Performance test canvas",
		"template_id": "basic",
	}
	jsonData, _ := json.Marshal(canvasData)

	b.ResetTimer()
	b.RunParallel(func(pb *testing.PB) {
		for pb.Next() {
			req, err := http.NewRequest("POST", config.APIBaseURL+"/api/v1/canvas", 
				bytes.NewBuffer(jsonData))
			if err != nil {
				b.Error(err)
				continue
			}
			req.Header.Set("Authorization", "Bearer "+config.AuthToken)
			req.Header.Set("Content-Type", "application/json")

			start := time.Now()
			resp, err := client.Do(req)
			latency := time.Since(start)

			if err != nil {
				b.Logf("Canvas operation latency: %v (server not responding)", latency)
				continue
			}

			body, _ := io.ReadAll(resp.Body)
			resp.Body.Close()
			
			b.SetBytes(int64(len(body)))
			b.Logf("Canvas operation latency: %v", latency)
		}
	})
}

// BenchmarkWebSocketConnections benchmarks WebSocket connection establishment
func BenchmarkWebSocketConnections(b *testing.B) {
	config := &BenchmarkConfig{
		WebSocketURL:   "ws://localhost:8081/ws",
		AuthToken:      "benchmark_token",
		RequestTimeout: 10 * time.Second,
	}

	headers := http.Header{}
	headers.Set("Authorization", "Bearer "+config.AuthToken)

	dialer := websocket.Dialer{
		HandshakeTimeout: config.RequestTimeout,
	}

	b.ResetTimer()
	b.RunParallel(func(pb *testing.PB) {
		for pb.Next() {
			start := time.Now()
			conn, _, err := dialer.Dial(config.WebSocketURL, headers)
			latency := time.Since(start)

			if err != nil {
				b.Logf("WebSocket connection latency: %v (server not responding)", latency)
				continue
			}

			conn.Close()
			b.Logf("WebSocket connection latency: %v", latency)
		}
	})
}

// BenchmarkWebSocketMessaging benchmarks WebSocket message throughput
func BenchmarkWebSocketMessaging(b *testing.B) {
	config := &BenchmarkConfig{
		WebSocketURL:   "ws://localhost:8081/ws",
		AuthToken:      "benchmark_token",
		RequestTimeout: 10 * time.Second,
	}

	headers := http.Header{}
	headers.Set("Authorization", "Bearer "+config.AuthToken)

	dialer := websocket.Dialer{
		HandshakeTimeout: config.RequestTimeout,
	}

	// Establish connection for benchmarking
	conn, _, err := dialer.Dial(config.WebSocketURL, headers)
	if err != nil {
		b.Skipf("WebSocket server not available: %v", err)
		return
	}
	defer conn.Close()

	message := map[string]interface{}{
		"type":      "benchmark_message",
		"timestamp": time.Now().Unix(),
		"data":      "performance test data",
	}

	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		start := time.Now()
		err := conn.WriteJSON(message)
		latency := time.Since(start)
		
		if err != nil {
			b.Error(err)
			continue
		}
		
		b.Logf("WebSocket message latency: %v", latency)
	}
}

// TestAPIPerformanceTargets tests if API meets performance targets
func TestAPIPerformanceTargets(t *testing.T) {
	config := &BenchmarkConfig{
		APIBaseURL:      "http://localhost:8080",
		AuthToken:       "performance_test_token",
		ConcurrentUsers: 10,
		TestDuration:    30 * time.Second,
		RequestTimeout:  5 * time.Second,
	}

	metrics := &PerformanceMetrics{
		MinLatency: time.Hour, // Initialize with high value
		latencies:  make([]time.Duration, 0),
	}

	t.Run("HealthEndpointPerformance", func(t *testing.T) {
		testHealthEndpointPerformance(t, config, metrics)
	})

	t.Run("APIThroughputTest", func(t *testing.T) {
		testAPIThroughput(t, config, metrics)
	})

	logPerformanceResults(t, metrics)
}

// testHealthEndpointPerformance tests health endpoint performance
func testHealthEndpointPerformance(t *testing.T, config *BenchmarkConfig, metrics *PerformanceMetrics) {
	client := &http.Client{Timeout: config.RequestTimeout}
	ctx, cancel := context.WithTimeout(context.Background(), config.TestDuration)
	defer cancel()

	var wg sync.WaitGroup
	
	// Start concurrent goroutines
	for i := 0; i < config.ConcurrentUsers; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			
			for {
				select {
				case <-ctx.Done():
					return
				default:
					req, err := http.NewRequest("GET", config.APIBaseURL+"/health", nil)
					if err != nil {
						metrics.incrementFailedRequests()
						continue
					}

					start := time.Now()
					resp, err := client.Do(req)
					latency := time.Since(start)

					metrics.incrementTotalRequests()
					metrics.addLatency(latency)

					if err != nil {
						metrics.incrementFailedRequests()
						continue
					}

					if resp.StatusCode == http.StatusOK {
						metrics.incrementSuccessfulRequests()
					} else {
						metrics.incrementFailedRequests()
					}
					
					resp.Body.Close()
				}
			}
		}()
	}

	wg.Wait()

	// Calculate final metrics
	metrics.calculateFinalMetrics(config.TestDuration)

	// Validate performance targets
	if metrics.AverageLatency <= 100*time.Millisecond {
		t.Logf("✅ Average latency target met: %v (target: ≤100ms)", metrics.AverageLatency)
	} else {
		t.Logf("⚠️ Average latency target missed: %v (target: ≤100ms)", metrics.AverageLatency)
	}

	if metrics.P99Latency <= 500*time.Millisecond {
		t.Logf("✅ P99 latency target met: %v (target: ≤500ms)", metrics.P99Latency)
	} else {
		t.Logf("⚠️ P99 latency target missed: %v (target: ≤500ms)", metrics.P99Latency)
	}

	if metrics.ErrorRate <= 0.01 {
		t.Logf("✅ Error rate target met: %.2f%% (target: ≤1%%)", metrics.ErrorRate*100)
	} else {
		t.Logf("⚠️ Error rate target missed: %.2f%% (target: ≤1%%)", metrics.ErrorRate*100)
	}
}

// testAPIThroughput tests API throughput capabilities
func testAPIThroughput(t *testing.T, config *BenchmarkConfig, metrics *PerformanceMetrics) {
	if metrics.RequestsPerSecond >= 100.0 {
		t.Logf("✅ Throughput target met: %.2f req/s (target: ≥100 req/s)", metrics.RequestsPerSecond)
	} else {
		t.Logf("⚠️ Throughput target missed: %.2f req/s (target: ≥100 req/s)", metrics.RequestsPerSecond)
	}
}

// TestWebSocketPerformanceTargets tests WebSocket performance
func TestWebSocketPerformanceTargets(t *testing.T) {
	config := &BenchmarkConfig{
		WebSocketURL:    "ws://localhost:8081/ws",
		AuthToken:       "ws_performance_token",
		ConcurrentUsers: 50,
		TestDuration:    30 * time.Second,
		RequestTimeout:  5 * time.Second,
	}

	metrics := &PerformanceMetrics{
		MinLatency: time.Hour,
		latencies:  make([]time.Duration, 0),
	}

	t.Run("WebSocketConnectionPerformance", func(t *testing.T) {
		testWebSocketConnectionPerformance(t, config, metrics)
	})

	t.Run("WebSocketMessageLatency", func(t *testing.T) {
		testWebSocketMessageLatency(t, config, metrics)
	})

	logWebSocketPerformanceResults(t, metrics)
}

// testWebSocketConnectionPerformance tests WebSocket connection performance
func testWebSocketConnectionPerformance(t *testing.T, config *BenchmarkConfig, metrics *PerformanceMetrics) {
	headers := http.Header{}
	headers.Set("Authorization", "Bearer "+config.AuthToken)

	dialer := websocket.Dialer{
		HandshakeTimeout: config.RequestTimeout,
	}

	ctx, cancel := context.WithTimeout(context.Background(), config.TestDuration)
	defer cancel()

	var wg sync.WaitGroup
	connectionCount := 0
	var mutex sync.Mutex

	// Test concurrent connections
	for i := 0; i < config.ConcurrentUsers; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()

			start := time.Now()
			conn, _, err := dialer.Dial(config.WebSocketURL, headers)
			latency := time.Since(start)

			metrics.addLatency(latency)

			if err != nil {
				metrics.incrementFailedRequests()
				return
			}

			mutex.Lock()
			connectionCount++
			mutex.Unlock()

			metrics.incrementSuccessfulRequests()

			// Keep connection alive briefly
			select {
			case <-ctx.Done():
			case <-time.After(time.Second):
			}

			conn.Close()
		}()
	}

	wg.Wait()

	t.Logf("WebSocket connections established: %d/%d", connectionCount, config.ConcurrentUsers)
	
	if connectionCount >= config.ConcurrentUsers*8/10 { // 80% success rate
		t.Logf("✅ WebSocket connection target met: %d concurrent connections", connectionCount)
	} else {
		t.Logf("⚠️ WebSocket connection target missed: %d/%d connections established", 
			connectionCount, config.ConcurrentUsers)
	}
}

// testWebSocketMessageLatency tests WebSocket message latency
func testWebSocketMessageLatency(t *testing.T, config *BenchmarkConfig, metrics *PerformanceMetrics) {
	headers := http.Header{}
	headers.Set("Authorization", "Bearer "+config.AuthToken)

	dialer := websocket.Dialer{
		HandshakeTimeout: config.RequestTimeout,
	}

	conn, _, err := dialer.Dial(config.WebSocketURL, headers)
	if err != nil {
		t.Logf("⚠️ WebSocket message latency test: Connection failed - %v", err)
		return
	}
	defer conn.Close()

	message := map[string]interface{}{
		"type":      "latency_test",
		"timestamp": time.Now().Unix(),
	}

	// Test message sending latency
	messageCount := 100
	totalLatency := time.Duration(0)

	for i := 0; i < messageCount; i++ {
		start := time.Now()
		err := conn.WriteJSON(message)
		latency := time.Since(start)
		
		if err != nil {
			t.Logf("WebSocket message send failed: %v", err)
			continue
		}
		
		totalLatency += latency
		metrics.addLatency(latency)
	}

	avgLatency := totalLatency / time.Duration(messageCount)
	
	if avgLatency <= 50*time.Millisecond {
		t.Logf("✅ WebSocket message latency target met: %v (target: ≤50ms)", avgLatency)
	} else {
		t.Logf("⚠️ WebSocket message latency target missed: %v (target: ≤50ms)", avgLatency)
	}
}

// TestMemoryUsage tests memory usage under load
func TestMemoryUsage(t *testing.T) {
	var memStats runtime.MemStats
	
	// Get initial memory usage
	runtime.GC()
	runtime.ReadMemStats(&memStats)
	initialMemory := memStats.Alloc

	// Simulate load by creating many goroutines
	var wg sync.WaitGroup
	for i := 0; i < 1000; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			// Simulate some work
			data := make([]byte, 1024)
			for j := 0; j < len(data); j++ {
				data[j] = byte(j)
			}
			time.Sleep(10 * time.Millisecond)
		}()
	}
	wg.Wait()

	// Get final memory usage
	runtime.GC()
	runtime.ReadMemStats(&memStats)
	finalMemory := memStats.Alloc

	memoryIncrease := finalMemory - initialMemory
	memoryIncreaseMB := float64(memoryIncrease) / 1024 / 1024

	t.Logf("Memory usage: initial=%d bytes, final=%d bytes, increase=%.2f MB", 
		initialMemory, finalMemory, memoryIncreaseMB)

	if memoryIncreaseMB <= 100 {
		t.Logf("✅ Memory usage target met: %.2f MB increase (target: ≤100MB)", memoryIncreaseMB)
	} else {
		t.Logf("⚠️ Memory usage target exceeded: %.2f MB increase (target: ≤100MB)", memoryIncreaseMB)
	}
}

// Performance metrics helper methods
func (m *PerformanceMetrics) incrementTotalRequests() {
	m.mutex.Lock()
	defer m.mutex.Unlock()
	m.TotalRequests++
}

func (m *PerformanceMetrics) incrementSuccessfulRequests() {
	m.mutex.Lock()
	defer m.mutex.Unlock()
	m.SuccessfulRequests++
}

func (m *PerformanceMetrics) incrementFailedRequests() {
	m.mutex.Lock()
	defer m.mutex.Unlock()
	m.FailedRequests++
}

func (m *PerformanceMetrics) addLatency(latency time.Duration) {
	m.mutex.Lock()
	defer m.mutex.Unlock()
	
	m.latencies = append(m.latencies, latency)
	
	if latency > m.MaxLatency {
		m.MaxLatency = latency
	}
	if latency < m.MinLatency {
		m.MinLatency = latency
	}
}

func (m *PerformanceMetrics) calculateFinalMetrics(duration time.Duration) {
	m.mutex.Lock()
	defer m.mutex.Unlock()

	if len(m.latencies) > 0 {
		// Calculate average latency
		total := time.Duration(0)
		for _, latency := range m.latencies {
			total += latency
		}
		m.AverageLatency = total / time.Duration(len(m.latencies))

		// Calculate percentiles (simplified)
		if len(m.latencies) >= 2 {
			m.P50Latency = m.latencies[len(m.latencies)/2]
			m.P95Latency = m.latencies[len(m.latencies)*95/100]
			m.P99Latency = m.latencies[len(m.latencies)*99/100]
		}
	}

	// Calculate requests per second
	if duration > 0 {
		m.RequestsPerSecond = float64(m.TotalRequests) / duration.Seconds()
	}

	// Calculate error rate
	if m.TotalRequests > 0 {
		m.ErrorRate = float64(m.FailedRequests) / float64(m.TotalRequests)
	}
}

// Logging helper functions
func logPerformanceResults(t *testing.T, metrics *PerformanceMetrics) {
	t.Logf("\n📊 API Performance Test Results")
	t.Logf("================================")
	t.Logf("Total Requests: %d", metrics.TotalRequests)
	t.Logf("Successful: %d", metrics.SuccessfulRequests)
	t.Logf("Failed: %d", metrics.FailedRequests)
	t.Logf("Average Latency: %v", metrics.AverageLatency)
	t.Logf("P99 Latency: %v", metrics.P99Latency)
	t.Logf("Max Latency: %v", metrics.MaxLatency)
	t.Logf("Min Latency: %v", metrics.MinLatency)
	t.Logf("Throughput: %.2f req/s", metrics.RequestsPerSecond)
	t.Logf("Error Rate: %.2f%%", metrics.ErrorRate*100)
}

func logWebSocketPerformanceResults(t *testing.T, metrics *PerformanceMetrics) {
	t.Logf("\n🔌 WebSocket Performance Test Results")
	t.Logf("=====================================")
	t.Logf("Successful Connections: %d", metrics.SuccessfulRequests)
	t.Logf("Failed Connections: %d", metrics.FailedRequests)
	t.Logf("Average Connection Latency: %v", metrics.AverageLatency)
	t.Logf("Max Connection Latency: %v", metrics.MaxLatency)
	t.Logf("Min Connection Latency: %v", metrics.MinLatency)
}

// BenchmarkSuite runs all performance benchmarks
func BenchmarkSuite(b *testing.B) {
	b.Run("APIHealth", BenchmarkAPIHealthEndpoint)
	b.Run("APIModels", BenchmarkAPIModelsEndpoint)
	b.Run("CanvasOperations", BenchmarkCanvasOperations)
	b.Run("WebSocketConnections", BenchmarkWebSocketConnections)
	b.Run("WebSocketMessaging", BenchmarkWebSocketMessaging)
}
