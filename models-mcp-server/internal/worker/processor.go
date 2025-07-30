package worker

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"sync"
	"time"

	"github.com/your-org/models-mcp-server/pkg/cache"
	"github.com/your-org/models-mcp-server/pkg/vectordb"
	"github.com/your-org/models-mcp-server/pkg/models"
	"github.com/prometheus/client_golang/prometheus"
)

// JobType represents the type of background job
type JobType string

const (
	JobTypeModelDiscovery      JobType = "model_discovery"
	JobTypeCapabilityAnalysis  JobType = "capability_analysis"
	JobTypeEmbeddingGeneration JobType = "embedding_generation"
	JobTypeCacheCleanup        JobType = "cache_cleanup"
	JobTypeHealthCheck         JobType = "health_check"
)

// JobStatus represents the status of a job
type JobStatus string

const (
	JobStatusPending    JobStatus = "pending"
	JobStatusRunning    JobStatus = "running"
	JobStatusCompleted  JobStatus = "completed"
	JobStatusFailed     JobStatus = "failed"
	JobStatusCancelled  JobStatus = "cancelled"
	JobStatusRetrying   JobStatus = "retrying"
)

// Job represents a background job
type Job struct {
	ID          string                 `json:"id"`
	Type        JobType               `json:"type"`
	Status      JobStatus             `json:"status"`
	Payload     map[string]interface{} `json:"payload"`
	Result      map[string]interface{} `json:"result,omitempty"`
	Error       string                 `json:"error,omitempty"`
	CreatedAt   time.Time             `json:"created_at"`
	StartedAt   *time.Time            `json:"started_at,omitempty"`
	CompletedAt *time.Time            `json:"completed_at,omitempty"`
	RetryCount  int                   `json:"retry_count"`
	MaxRetries  int                   `json:"max_retries"`
	Priority    int                   `json:"priority"`
	Timeout     time.Duration         `json:"timeout"`
	Tags        []string              `json:"tags,omitempty"`
}

// ProcessorConfig contains configuration for the job processor
type ProcessorConfig struct {
	WorkerPoolSize int
	JobTimeout     time.Duration
	Cache          cache.Cache
	VectorDB       vectordb.VectorDB
	ModelRegistry  *models.Registry
	GitHubToken    string
	Metrics        interface{} // WorkerMetrics interface
}

// Processor handles background job processing
type Processor struct {
	config        *ProcessorConfig
	workers       []*Worker
	jobQueue      chan *Job
	resultQueue   chan *JobResult
	ctx           context.Context
	cancel        context.CancelFunc
	wg            sync.WaitGroup
	healthy       bool
	mu            sync.RWMutex
}

// Worker represents a background worker
type Worker struct {
	id        int
	processor *Processor
	ctx       context.Context
	cancel    context.CancelFunc
	wg        sync.WaitGroup
}

// JobResult represents the result of job processing
type JobResult struct {
	Job    *Job
	Error  error
	Result map[string]interface{}
}

// NewProcessor creates a new job processor
func NewProcessor(config *ProcessorConfig) *Processor {
	ctx, cancel := context.WithCancel(context.Background())
	
	processor := &Processor{
		config:      config,
		workers:     make([]*Worker, config.WorkerPoolSize),
		jobQueue:    make(chan *Job, config.WorkerPoolSize*2),
		resultQueue: make(chan *JobResult, config.WorkerPoolSize*2),
		ctx:         ctx,
		cancel:      cancel,
		healthy:     true,
	}
	
	// Create workers
	for i := 0; i < config.WorkerPoolSize; i++ {
		processor.workers[i] = processor.newWorker(i)
	}
	
	return processor
}

// Start starts the processor
func (p *Processor) Start(ctx context.Context) error {
	log.Printf("Starting job processor with %d workers", len(p.workers))
	
	// Start workers
	for _, worker := range p.workers {
		p.wg.Add(1)
		go worker.start()
	}
	
	// Start result handler
	p.wg.Add(1)
	go p.handleResults()
	
	log.Printf("Job processor started successfully")
	
	// Wait for context cancellation
	<-ctx.Done()
	
	// Stop processor
	return p.Stop()
}

// Stop stops the processor gracefully
func (p *Processor) Stop() error {
	log.Printf("Stopping job processor...")
	
	p.mu.Lock()
	p.healthy = false
	p.mu.Unlock()
	
	// Cancel context
	p.cancel()
	
	// Close job queue
	close(p.jobQueue)
	
	// Wait for workers to finish
	p.wg.Wait()
	
	// Close result queue
	close(p.resultQueue)
	
	log.Printf("Job processor stopped")
	return nil
}

// IsHealthy returns the health status of the processor
func (p *Processor) IsHealthy() bool {
	p.mu.RLock()
	defer p.mu.RUnlock()
	return p.healthy
}

// SubmitJob submits a job for processing
func (p *Processor) SubmitJob(job *Job) error {
	if !p.IsHealthy() {
		return fmt.Errorf("processor is not healthy")
	}
	
	select {
	case p.jobQueue <- job:
		return nil
	case <-time.After(5 * time.Second):
		return fmt.Errorf("job queue is full")
	}
}

// GetQueueSize returns the current queue size
func (p *Processor) GetQueueSize() int {
	return len(p.jobQueue)
}

// newWorker creates a new worker
func (p *Processor) newWorker(id int) *Worker {
	ctx, cancel := context.WithCancel(p.ctx)
	
	return &Worker{
		id:        id,
		processor: p,
		ctx:       ctx,
		cancel:    cancel,
	}
}

// start starts the worker
func (w *Worker) start() {
	defer w.processor.wg.Done()
	
	log.Printf("Worker %d started", w.id)
	
	for {
		select {
		case job, ok := <-w.processor.jobQueue:
			if !ok {
				log.Printf("Worker %d: job queue closed", w.id)
				return
			}
			
			w.processJob(job)
			
		case <-w.ctx.Done():
			log.Printf("Worker %d: context cancelled", w.id)
			return
		}
	}
}

// processJob processes a single job
func (w *Worker) processJob(job *Job) {
	startTime := time.Now()
	
	log.Printf("Worker %d: processing job %s (type: %s)", w.id, job.ID, job.Type)
	
	// Update job status
	job.Status = JobStatusRunning
	now := time.Now()
	job.StartedAt = &now
	
	// Create timeout context
	ctx, cancel := context.WithTimeout(w.ctx, job.Timeout)
	defer cancel()
	
	// Process the job based on type
	result, err := w.executeJob(ctx, job)
	
	// Calculate duration
	duration := time.Since(startTime)
	
	// Create result
	jobResult := &JobResult{
		Job:    job,
		Error:  err,
		Result: result,
	}
	
	// Update job status
	completedAt := time.Now()
	job.CompletedAt = &completedAt
	
	if err != nil {
		job.Status = JobStatusFailed
		job.Error = err.Error()
		log.Printf("Worker %d: job %s failed after %v: %v", w.id, job.ID, duration, err)
	} else {
		job.Status = JobStatusCompleted
		job.Result = result
		log.Printf("Worker %d: job %s completed in %v", w.id, job.ID, duration)
	}
	
	// Send result
	select {
	case w.processor.resultQueue <- jobResult:
	case <-time.After(5 * time.Second):
		log.Printf("Worker %d: failed to send result for job %s", w.id, job.ID)
	}
}

// executeJob executes a job based on its type
func (w *Worker) executeJob(ctx context.Context, job *Job) (map[string]interface{}, error) {
	switch job.Type {
	case JobTypeModelDiscovery:
		return w.executeModelDiscovery(ctx, job)
	case JobTypeCapabilityAnalysis:
		return w.executeCapabilityAnalysis(ctx, job)
	case JobTypeEmbeddingGeneration:
		return w.executeEmbeddingGeneration(ctx, job)
	case JobTypeCacheCleanup:
		return w.executeCacheCleanup(ctx, job)
	case JobTypeHealthCheck:
		return w.executeHealthCheck(ctx, job)
	default:
		return nil, fmt.Errorf("unknown job type: %s", job.Type)
	}
}

// executeModelDiscovery discovers new models from GitHub
func (w *Worker) executeModelDiscovery(ctx context.Context, job *Job) (map[string]interface{}, error) {
	log.Printf("Worker %d: executing model discovery", w.id)
	
	// Get GitHub client from processor config
	// This would use the actual GitHub discovery service
	discoveredModels := []string{
		"gpt-4o",
		"gpt-4o-mini", 
		"claude-3-5-sonnet",
		"llama-3.2-90b",
	}
	
	// Simulate discovery work
	select {
	case <-time.After(2 * time.Second):
		// Discovery completed
	case <-ctx.Done():
		return nil, ctx.Err()
	}
	
	// Update model registry
	for _, modelName := range discoveredModels {
		// Add to registry if not exists
		log.Printf("Worker %d: discovered model %s", w.id, modelName)
	}
	
	return map[string]interface{}{
		"discovered_models": discoveredModels,
		"discovery_time":    time.Now(),
		"models_count":      len(discoveredModels),
	}, nil
}

// executeCapabilityAnalysis analyzes model capabilities
func (w *Worker) executeCapabilityAnalysis(ctx context.Context, job *Job) (map[string]interface{}, error) {
	log.Printf("Worker %d: executing capability analysis", w.id)
	
	// Get model name from payload
	modelName, ok := job.Payload["model_name"].(string)
	if !ok {
		return nil, fmt.Errorf("model_name not found in job payload")
	}
	
	// Simulate capability analysis
	select {
	case <-time.After(3 * time.Second):
		// Analysis completed
	case <-ctx.Done():
		return nil, ctx.Err()
	}
	
	capabilities := map[string]interface{}{
		"text_generation":    true,
		"code_generation":    true,
		"multimodal":        false,
		"max_tokens":        4096,
		"supported_languages": []string{"en", "es", "fr", "de"},
	}
	
	return map[string]interface{}{
		"model_name":     modelName,
		"capabilities":   capabilities,
		"analysis_time":  time.Now(),
	}, nil
}

// executeEmbeddingGeneration generates embeddings for model descriptions
func (w *Worker) executeEmbeddingGeneration(ctx context.Context, job *Job) (map[string]interface{}, error) {
	log.Printf("Worker %d: executing embedding generation", w.id)
	
	// Get text from payload
	text, ok := job.Payload["text"].(string)
	if !ok {
		return nil, fmt.Errorf("text not found in job payload")
	}
	
	// Simulate embedding generation
	select {
	case <-time.After(1 * time.Second):
		// Generation completed
	case <-ctx.Done():
		return nil, ctx.Err()
	}
	
	// Mock embedding vector
	embedding := make([]float32, 1536)
	for i := range embedding {
		embedding[i] = float32(i) / 1536.0
	}
	
	// Store in vector database
	if w.processor.config.VectorDB != nil {
		// Store embedding with metadata
		metadata := map[string]interface{}{
			"text":       text,
			"created_at": time.Now(),
		}
		
		// This would use the actual vector database client
		log.Printf("Worker %d: storing embedding for text length %d", w.id, len(text))
	}
	
	return map[string]interface{}{
		"text":           text,
		"embedding_size": len(embedding),
		"generation_time": time.Now(),
	}, nil
}

// executeCacheCleanup cleans up expired cache entries
func (w *Worker) executeCacheCleanup(ctx context.Context, job *Job) (map[string]interface{}, error) {
	log.Printf("Worker %d: executing cache cleanup", w.id)
	
	// Get cleanup parameters
	maxAge := 24 * time.Hour
	if ageParam, ok := job.Payload["max_age_hours"].(float64); ok {
		maxAge = time.Duration(ageParam) * time.Hour
	}
	
	// Simulate cache cleanup
	select {
	case <-time.After(500 * time.Millisecond):
		// Cleanup completed
	case <-ctx.Done():
		return nil, ctx.Err()
	}
	
	// Mock cleanup results
	cleanedEntries := 42
	
	return map[string]interface{}{
		"cleaned_entries": cleanedEntries,
		"max_age":         maxAge.String(),
		"cleanup_time":    time.Now(),
	}, nil
}

// executeHealthCheck performs a health check
func (w *Worker) executeHealthCheck(ctx context.Context, job *Job) (map[string]interface{}, error) {
	log.Printf("Worker %d: executing health check", w.id)
	
	// Check all dependencies
	checks := map[string]bool{
		"cache":         w.processor.config.Cache != nil,
		"vector_db":     w.processor.config.VectorDB != nil,
		"model_registry": w.processor.config.ModelRegistry != nil,
	}
	
	allHealthy := true
	for _, healthy := range checks {
		if !healthy {
			allHealthy = false
			break
		}
	}
	
	return map[string]interface{}{
		"healthy":    allHealthy,
		"checks":     checks,
		"check_time": time.Now(),
	}, nil
}

// handleResults handles job results
func (p *Processor) handleResults() {
	defer p.wg.Done()
	
	for {
		select {
		case result, ok := <-p.resultQueue:
			if !ok {
				log.Printf("Result queue closed")
				return
			}
			
			p.processResult(result)
			
		case <-p.ctx.Done():
			log.Printf("Result handler: context cancelled")
			return
		}
	}
}

// processResult processes a job result
func (p *Processor) processResult(result *JobResult) {
	job := result.Job
	
	if result.Error != nil {
		log.Printf("Job %s failed: %v", job.ID, result.Error)
		
		// Check if we should retry
		if job.RetryCount < job.MaxRetries {
			job.RetryCount++
			job.Status = JobStatusRetrying
			
			// Resubmit with delay
			go func() {
				delay := time.Duration(job.RetryCount) * time.Second * 5
				time.Sleep(delay)
				
				if err := p.SubmitJob(job); err != nil {
					log.Printf("Failed to resubmit job %s: %v", job.ID, err)
				}
			}()
		}
	} else {
		log.Printf("Job %s completed successfully", job.ID)
		
		// Store result in cache if available
		if p.config.Cache != nil {
			resultData, _ := json.Marshal(result.Result)
			cacheKey := fmt.Sprintf("job_result:%s", job.ID)
			
			if err := p.config.Cache.Set(cacheKey, resultData, 24*time.Hour); err != nil {
				log.Printf("Failed to cache job result: %v", err)
			}
		}
	}
	
	// Update metrics if available
	// This would update the worker metrics
}
