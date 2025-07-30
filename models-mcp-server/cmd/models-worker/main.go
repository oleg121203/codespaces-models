package main

import (
	"context"
	"fmt"
	"log"
	"os"
	"os/signal"
	"sync"
	"syscall"
	"time"

	"github.com/your-org/models-mcp-server/internal/worker"
	"github.com/your-org/models-mcp-server/pkg/config"
	"github.com/your-org/models-mcp-server/pkg/observability"
	"github.com/your-org/models-mcp-server/pkg/cache"
	"github.com/your-org/models-mcp-server/pkg/vectordb"
	"github.com/your-org/models-mcp-server/pkg/models"
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	"net/http"
)

const (
	defaultWorkerPoolSize = 10
	defaultJobTimeout     = 300 * time.Second
	defaultHealthPort     = 9090
)

// WorkerConfig represents the configuration for the background worker
type WorkerConfig struct {
	WorkerPoolSize int           `yaml:"worker_pool_size" env:"PIPELINE_WORKER_POOL_SIZE" default:"10"`
	JobTimeout     time.Duration `yaml:"job_timeout" env:"PIPELINE_JOB_TIMEOUT" default:"300s"`
	HealthPort     int           `yaml:"health_port" env:"HEALTH_PORT" default:"9090"`
	
	// Redis configuration for job queue
	RedisURL      string `yaml:"redis_url" env:"REDIS_URL" default:"redis://localhost:6379"`
	RedisPassword string `yaml:"redis_password" env:"REDIS_PASSWORD"`
	
	// Qdrant configuration for vector operations
	QdrantURL string `yaml:"qdrant_url" env:"QDRANT_URL" default:"http://localhost:6333"`
	
	// GitHub configuration
	GitHubToken string `yaml:"github_token" env:"GITHUB_TOKEN"`
	
	// Observability
	MetricsEnabled bool   `yaml:"metrics_enabled" env:"METRICS_ENABLED" default:"true"`
	LogLevel       string `yaml:"log_level" env:"LOG_LEVEL" default:"info"`
}

// WorkerMetrics contains Prometheus metrics for the worker
type WorkerMetrics struct {
	JobsProcessed    prometheus.Counter
	JobsInProgress   prometheus.Gauge
	JobDuration      prometheus.Histogram
	JobErrors        prometheus.Counter
	WorkerHealth     prometheus.Gauge
	QueueSize        prometheus.Gauge
	WorkerPoolUtilization prometheus.Gauge
}

// NewWorkerMetrics creates new worker metrics
func NewWorkerMetrics() *WorkerMetrics {
	return &WorkerMetrics{
		JobsProcessed: prometheus.NewCounter(prometheus.CounterOpts{
			Name: "worker_jobs_processed_total",
			Help: "Total number of jobs processed by worker",
		}),
		JobsInProgress: prometheus.NewGauge(prometheus.GaugeOpts{
			Name: "worker_jobs_in_progress",
			Help: "Number of jobs currently being processed",
		}),
		JobDuration: prometheus.NewHistogram(prometheus.HistogramOpts{
			Name: "worker_job_duration_seconds",
			Help: "Duration of job processing in seconds",
			Buckets: prometheus.ExponentialBuckets(0.1, 2, 10),
		}),
		JobErrors: prometheus.NewCounter(prometheus.CounterOpts{
			Name: "worker_job_errors_total",
			Help: "Total number of job processing errors",
		}),
		WorkerHealth: prometheus.NewGauge(prometheus.GaugeOpts{
			Name: "worker_health_status",
			Help: "Worker health status (1 = healthy, 0 = unhealthy)",
		}),
		QueueSize: prometheus.NewGauge(prometheus.GaugeOpts{
			Name: "worker_queue_size",
			Help: "Current size of the job queue",
		}),
		WorkerPoolUtilization: prometheus.NewGauge(prometheus.GaugeOpts{
			Name: "worker_pool_utilization",
			Help: "Current worker pool utilization percentage",
		}),
	}
}

// Register registers all metrics with Prometheus
func (m *WorkerMetrics) Register() {
	prometheus.MustRegister(
		m.JobsProcessed,
		m.JobsInProgress,
		m.JobDuration,
		m.JobErrors,
		m.WorkerHealth,
		m.QueueSize,
		m.WorkerPoolUtilization,
	)
}

// WorkerManager manages the background worker processes
type WorkerManager struct {
	config        *WorkerConfig
	processor     *worker.Processor
	scheduler     *worker.Scheduler
	metrics       *WorkerMetrics
	observability *observability.Manager
	cache         cache.Cache
	vectorDB      vectordb.VectorDB
	modelRegistry *models.Registry
	
	ctx    context.Context
	cancel context.CancelFunc
	wg     sync.WaitGroup
}

// NewWorkerManager creates a new worker manager
func NewWorkerManager(cfg *WorkerConfig) (*WorkerManager, error) {
	ctx, cancel := context.WithCancel(context.Background())
	
	// Initialize metrics
	metrics := NewWorkerMetrics()
	metrics.Register()
	
	// Initialize observability
	obsManager, err := observability.NewManager(&observability.Config{
		MetricsEnabled: cfg.MetricsEnabled,
		TracingEnabled: true,
		ServiceName:    "models-worker",
		ServiceVersion: "1.0.0",
	})
	if err != nil {
		cancel()
		return nil, fmt.Errorf("failed to initialize observability: %w", err)
	}
	
	// Initialize cache
	cacheClient, err := cache.NewRedisCache(&cache.RedisConfig{
		URL:      cfg.RedisURL,
		Password: cfg.RedisPassword,
		DB:       1, // Use different DB for worker
	})
	if err != nil {
		cancel()
		return nil, fmt.Errorf("failed to initialize cache: %w", err)
	}
	
	// Initialize vector database
	vectorClient, err := vectordb.NewQdrantClient(&vectordb.Config{
		URL: cfg.QdrantURL,
	})
	if err != nil {
		cancel()
		return nil, fmt.Errorf("failed to initialize vector database: %w", err)
	}
	
	// Initialize model registry
	modelRegistry := models.NewRegistry()
	
	// Initialize processor
	processor := worker.NewProcessor(&worker.ProcessorConfig{
		WorkerPoolSize: cfg.WorkerPoolSize,
		JobTimeout:     cfg.JobTimeout,
		Cache:          cacheClient,
		VectorDB:       vectorClient,
		ModelRegistry:  modelRegistry,
		GitHubToken:    cfg.GitHubToken,
		Metrics:        metrics,
	})
	
	// Initialize scheduler
	scheduler := worker.NewScheduler(&worker.SchedulerConfig{
		RedisURL:      cfg.RedisURL,
		RedisPassword: cfg.RedisPassword,
		Processor:     processor,
		Metrics:       metrics,
	})
	
	return &WorkerManager{
		config:        cfg,
		processor:     processor,
		scheduler:     scheduler,
		metrics:       metrics,
		observability: obsManager,
		cache:         cacheClient,
		vectorDB:      vectorClient,
		modelRegistry: modelRegistry,
		ctx:           ctx,
		cancel:        cancel,
	}, nil
}

// Start starts the worker manager
func (wm *WorkerManager) Start() error {
	log.Printf("Starting Models MCP Worker Manager...")
	
	// Start observability
	if err := wm.observability.Start(wm.ctx); err != nil {
		return fmt.Errorf("failed to start observability: %w", err)
	}
	
	// Start health check server
	wm.wg.Add(1)
	go wm.startHealthServer()
	
	// Start processor
	wm.wg.Add(1)
	go func() {
		defer wm.wg.Done()
		if err := wm.processor.Start(wm.ctx); err != nil {
			log.Printf("Processor error: %v", err)
		}
	}()
	
	// Start scheduler
	wm.wg.Add(1)
	go func() {
		defer wm.wg.Done()
		if err := wm.scheduler.Start(wm.ctx); err != nil {
			log.Printf("Scheduler error: %v", err)
		}
	}()
	
	// Set initial health status
	wm.metrics.WorkerHealth.Set(1)
	
	log.Printf("Worker Manager started successfully")
	log.Printf("- Worker Pool Size: %d", wm.config.WorkerPoolSize)
	log.Printf("- Job Timeout: %v", wm.config.JobTimeout)
	log.Printf("- Health Port: %d", wm.config.HealthPort)
	log.Printf("- Metrics Enabled: %v", wm.config.MetricsEnabled)
	
	return nil
}

// Stop stops the worker manager gracefully
func (wm *WorkerManager) Stop() error {
	log.Printf("Stopping Models MCP Worker Manager...")
	
	// Set health status to unhealthy
	wm.metrics.WorkerHealth.Set(0)
	
	// Cancel context to signal shutdown
	wm.cancel()
	
	// Wait for all goroutines to finish
	done := make(chan struct{})
	go func() {
		wm.wg.Wait()
		close(done)
	}()
	
	// Wait for graceful shutdown or timeout
	select {
	case <-done:
		log.Printf("Worker Manager stopped gracefully")
	case <-time.After(30 * time.Second):
		log.Printf("Worker Manager shutdown timeout, forcing exit")
	}
	
	// Stop observability
	if err := wm.observability.Stop(); err != nil {
		log.Printf("Error stopping observability: %v", err)
	}
	
	return nil
}

// startHealthServer starts the health check HTTP server
func (wm *WorkerManager) startHealthServer() {
	defer wm.wg.Done()
	
	mux := http.NewServeMux()
	
	// Health check endpoint
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		// Check if processor and scheduler are healthy
		if wm.processor.IsHealthy() && wm.scheduler.IsHealthy() {
			w.WriteHeader(http.StatusOK)
			w.Write([]byte(`{"status":"healthy","component":"worker"}`))
		} else {
			w.WriteHeader(http.StatusServiceUnavailable)
			w.Write([]byte(`{"status":"unhealthy","component":"worker"}`))
		}
	})
	
	// Readiness check endpoint
	mux.HandleFunc("/ready", func(w http.ResponseWriter, r *http.Request) {
		// Check if all dependencies are ready
		if wm.cache != nil && wm.vectorDB != nil && wm.modelRegistry != nil {
			w.WriteHeader(http.StatusOK)
			w.Write([]byte(`{"status":"ready","component":"worker"}`))
		} else {
			w.WriteHeader(http.StatusServiceUnavailable)
			w.Write([]byte(`{"status":"not_ready","component":"worker"}`))
		}
	})
	
	// Metrics endpoint
	if wm.config.MetricsEnabled {
		mux.Handle("/metrics", promhttp.Handler())
	}
	
	// Job status endpoint
	mux.HandleFunc("/jobs/status", func(w http.ResponseWriter, r *http.Request) {
		status := map[string]interface{}{
			"queue_size":        int(wm.metrics.QueueSize.Get()),
			"jobs_in_progress":  int(wm.metrics.JobsInProgress.Get()),
			"pool_utilization":  wm.metrics.WorkerPoolUtilization.Get(),
			"worker_pool_size":  wm.config.WorkerPoolSize,
		}
		
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		fmt.Fprintf(w, `{"status":%+v}`, status)
	})
	
	server := &http.Server{
		Addr:    fmt.Sprintf(":%d", wm.config.HealthPort),
		Handler: mux,
	}
	
	log.Printf("Health server listening on :%d", wm.config.HealthPort)
	
	// Start server in goroutine
	go func() {
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Printf("Health server error: %v", err)
		}
	}()
	
	// Wait for context cancellation
	<-wm.ctx.Done()
	
	// Graceful shutdown
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	
	if err := server.Shutdown(shutdownCtx); err != nil {
		log.Printf("Health server shutdown error: %v", err)
	}
}

func main() {
	// Load configuration
	cfg := &WorkerConfig{}
	
	// Set defaults
	cfg.WorkerPoolSize = defaultWorkerPoolSize
	cfg.JobTimeout = defaultJobTimeout
	cfg.HealthPort = defaultHealthPort
	cfg.MetricsEnabled = true
	cfg.LogLevel = "info"
	
	// Override with environment variables
	if poolSize := os.Getenv("PIPELINE_WORKER_POOL_SIZE"); poolSize != "" {
		if size, err := parseIntEnv(poolSize); err == nil {
			cfg.WorkerPoolSize = size
		}
	}
	
	if timeout := os.Getenv("PIPELINE_JOB_TIMEOUT"); timeout != "" {
		if duration, err := time.ParseDuration(timeout); err == nil {
			cfg.JobTimeout = duration
		}
	}
	
	if port := os.Getenv("HEALTH_PORT"); port != "" {
		if p, err := parseIntEnv(port); err == nil {
			cfg.HealthPort = p
		}
	}
	
	if redisURL := os.Getenv("REDIS_URL"); redisURL != "" {
		cfg.RedisURL = redisURL
	}
	
	if redisPassword := os.Getenv("REDIS_PASSWORD"); redisPassword != "" {
		cfg.RedisPassword = redisPassword
	}
	
	if qdrantURL := os.Getenv("QDRANT_URL"); qdrantURL != "" {
		cfg.QdrantURL = qdrantURL
	}
	
	if githubToken := os.Getenv("GITHUB_TOKEN"); githubToken != "" {
		cfg.GitHubToken = githubToken
	}
	
	if logLevel := os.Getenv("LOG_LEVEL"); logLevel != "" {
		cfg.LogLevel = logLevel
	}
	
	// Validate required configuration
	if cfg.GitHubToken == "" {
		log.Fatal("GITHUB_TOKEN environment variable is required")
	}
	
	// Create worker manager
	manager, err := NewWorkerManager(cfg)
	if err != nil {
		log.Fatalf("Failed to create worker manager: %v", err)
	}
	
	// Handle graceful shutdown
	sigChan := make(chan os.Signal, 1)
	signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)
	
	// Start worker manager
	if err := manager.Start(); err != nil {
		log.Fatalf("Failed to start worker manager: %v", err)
	}
	
	// Wait for shutdown signal
	sig := <-sigChan
	log.Printf("Received signal: %v, initiating graceful shutdown...", sig)
	
	// Stop worker manager
	if err := manager.Stop(); err != nil {
		log.Printf("Error during shutdown: %v", err)
		os.Exit(1)
	}
	
	log.Printf("Worker Manager shutdown complete")
}

// parseIntEnv parses an integer from an environment variable
func parseIntEnv(s string) (int, error) {
	var result int
	if _, err := fmt.Sscanf(s, "%d", &result); err != nil {
		return 0, err
	}
	return result, nil
}
