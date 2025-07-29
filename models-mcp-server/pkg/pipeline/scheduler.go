package pipeline

import (
	"context"
	"fmt"
	"sort"
	"sync"
	"time"
)

// Scheduler manages pipeline scheduling and execution order
type Scheduler struct {
	orchestrator *Orchestrator
	queue        *PriorityQueue
	workers      []*Worker
	workerPool   chan *Worker
	mutex        sync.RWMutex
	running      bool
	metrics      *SchedulerMetrics
}

// PriorityQueue implements a priority queue for pipeline executions
type PriorityQueue struct {
	items []*QueueItem
	mutex sync.Mutex
}

// QueueItem represents an item in the scheduling queue
type QueueItem struct {
	ExecutionID string
	Pipeline    *Pipeline
	Priority    int
	QueueTime   time.Time
	Context     context.Context
	Cancel      context.CancelFunc
}

// Worker represents a pipeline execution worker
type Worker struct {
	ID       string
	Status   WorkerStatus
	Current  *QueueItem
	Started  time.Time
	Executor *Executor
}

// WorkerStatus represents the status of a worker
type WorkerStatus string

const (
	WorkerStatusIdle    WorkerStatus = "idle"
	WorkerStatusBusy    WorkerStatus = "busy"
	WorkerStatusStopped WorkerStatus = "stopped"
)

// SchedulerMetrics tracks scheduler performance metrics
type SchedulerMetrics struct {
	QueuedPipelines    int64
	RunningPipelines   int64
	CompletedPipelines int64
	FailedPipelines    int64
	AvgWaitTime        time.Duration
	AvgExecutionTime   time.Duration
	ThroughputPerHour  float64
	WorkerUtilization  float64
	mutex              sync.RWMutex
}

// SchedulingPolicy defines how pipelines should be scheduled
type SchedulingPolicy struct {
	MaxConcurrent   int            `json:"max_concurrent" yaml:"max_concurrent"`
	DefaultPriority int            `json:"default_priority" yaml:"default_priority"`
	TimeoutDuration time.Duration  `json:"timeout_duration" yaml:"timeout_duration"`
	WorkerConfig    WorkerConfig   `json:"worker_config" yaml:"worker_config"`
	ResourceLimits  ResourceLimits `json:"resource_limits" yaml:"resource_limits"`
	QueuePolicy     QueuePolicy    `json:"queue_policy" yaml:"queue_policy"`
}

// WorkerConfig defines worker configuration
type WorkerConfig struct {
	MinWorkers     int           `json:"min_workers" yaml:"min_workers"`
	MaxWorkers     int           `json:"max_workers" yaml:"max_workers"`
	IdleTimeout    time.Duration `json:"idle_timeout" yaml:"idle_timeout"`
	ScaleUpDelay   time.Duration `json:"scale_up_delay" yaml:"scale_up_delay"`
	ScaleDownDelay time.Duration `json:"scale_down_delay" yaml:"scale_down_delay"`
}

// QueuePolicy defines queueing behavior
type QueuePolicy struct {
	MaxQueueSize     int           `json:"max_queue_size" yaml:"max_queue_size"`
	MaxWaitTime      time.Duration `json:"max_wait_time" yaml:"max_wait_time"`
	PriorityStrategy string        `json:"priority_strategy" yaml:"priority_strategy"` // "fifo", "priority", "fair"
	DropPolicy       string        `json:"drop_policy" yaml:"drop_policy"`             // "oldest", "newest", "lowest_priority"
}

// NewScheduler creates a new pipeline scheduler
func NewScheduler(orchestrator *Orchestrator, policy SchedulingPolicy) *Scheduler {
	scheduler := &Scheduler{
		orchestrator: orchestrator,
		queue:        NewPriorityQueue(),
		workers:      make([]*Worker, 0),
		workerPool:   make(chan *Worker, policy.WorkerConfig.MaxWorkers),
		metrics:      &SchedulerMetrics{},
	}

	// Initialize workers
	scheduler.initializeWorkers(policy.WorkerConfig)

	return scheduler
}

// NewPriorityQueue creates a new priority queue
func NewPriorityQueue() *PriorityQueue {
	return &PriorityQueue{
		items: make([]*QueueItem, 0),
	}
}

// Schedule schedules a pipeline for execution
func (s *Scheduler) Schedule(ctx context.Context, pipeline *Pipeline, priority int) (string, error) {
	s.mutex.Lock()
	defer s.mutex.Unlock()

	if !s.running {
		return "", fmt.Errorf("scheduler is not running")
	}

	// Create execution context with default timeout
	defaultTimeout := 30 * time.Minute // Default 30 minute timeout
	execCtx, cancel := context.WithTimeout(ctx, defaultTimeout)

	// Create queue item
	executionID := s.generateExecutionID()
	item := &QueueItem{
		ExecutionID: executionID,
		Pipeline:    pipeline,
		Priority:    priority,
		QueueTime:   time.Now(),
		Context:     execCtx,
		Cancel:      cancel,
	}

	// Add to queue
	if err := s.queue.Push(item); err != nil {
		cancel()
		return "", fmt.Errorf("failed to queue pipeline: %w", err)
	}

	// Update metrics
	s.metrics.mutex.Lock()
	s.metrics.QueuedPipelines++
	s.metrics.mutex.Unlock()

	// Try to assign immediately if worker available
	s.tryAssignWork()

	return executionID, nil
}

// Start starts the scheduler
func (s *Scheduler) Start(ctx context.Context) error {
	s.mutex.Lock()
	defer s.mutex.Unlock()

	if s.running {
		return fmt.Errorf("scheduler is already running")
	}

	s.running = true

	// Start worker management goroutine
	go s.manageWorkers(ctx)

	// Start metrics collection goroutine
	go s.collectMetrics(ctx)

	return nil
}

// Stop stops the scheduler
func (s *Scheduler) Stop(ctx context.Context) error {
	s.mutex.Lock()
	defer s.mutex.Unlock()

	if !s.running {
		return nil
	}

	s.running = false

	// Cancel all queued items
	s.queue.Clear()

	// Stop all workers
	for _, worker := range s.workers {
		if worker.Current != nil {
			worker.Current.Cancel()
		}
		worker.Status = WorkerStatusStopped
	}

	return nil
}

// GetStatus returns the current scheduler status
func (s *Scheduler) GetStatus() SchedulerStatus {
	s.mutex.RLock()
	defer s.mutex.RUnlock()

	activeWorkers := 0
	idleWorkers := 0

	for _, worker := range s.workers {
		switch worker.Status {
		case WorkerStatusBusy:
			activeWorkers++
		case WorkerStatusIdle:
			idleWorkers++
		}
	}

	return SchedulerStatus{
		Running:         s.running,
		QueuedPipelines: s.queue.Size(),
		ActiveWorkers:   activeWorkers,
		IdleWorkers:     idleWorkers,
		TotalWorkers:    len(s.workers),
		Metrics:         s.getMetricsSnapshot(),
	}
}

// SchedulerStatus represents the current status of the scheduler
type SchedulerStatus struct {
	Running         bool             `json:"running"`
	QueuedPipelines int              `json:"queued_pipelines"`
	ActiveWorkers   int              `json:"active_workers"`
	IdleWorkers     int              `json:"idle_workers"`
	TotalWorkers    int              `json:"total_workers"`
	Metrics         SchedulerMetrics `json:"metrics"`
}

// initializeWorkers initializes the worker pool
func (s *Scheduler) initializeWorkers(config WorkerConfig) {
	for i := 0; i < config.MinWorkers; i++ {
		worker := &Worker{
			ID:       fmt.Sprintf("worker-%d", i),
			Status:   WorkerStatusIdle,
			Executor: NewExecutor(s.orchestrator),
		}
		s.workers = append(s.workers, worker)
		s.workerPool <- worker
	}
}

// manageWorkers manages the worker pool lifecycle
func (s *Scheduler) manageWorkers(ctx context.Context) {
	ticker := time.NewTicker(5 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			s.tryAssignWork()
			s.scaleWorkers()
		}
	}
}

// tryAssignWork tries to assign work to available workers
func (s *Scheduler) tryAssignWork() {
	for {
		// Get next item from queue
		item := s.queue.Pop()
		if item == nil {
			break // No more work
		}

		// Get available worker
		select {
		case worker := <-s.workerPool:
			// Assign work to worker
			go s.executeWithWorker(worker, item)
		default:
			// No available workers, put item back in queue
			s.queue.Push(item)
			return
		}
	}
}

// executeWithWorker executes a pipeline with a specific worker
func (s *Scheduler) executeWithWorker(worker *Worker, item *QueueItem) {
	defer func() {
		// Return worker to pool
		worker.Status = WorkerStatusIdle
		worker.Current = nil
		s.workerPool <- worker
	}()

	// Update worker status
	worker.Status = WorkerStatusBusy
	worker.Current = item
	worker.Started = time.Now()

	// Update metrics
	s.metrics.mutex.Lock()
	s.metrics.QueuedPipelines--
	s.metrics.RunningPipelines++
	waitTime := time.Since(item.QueueTime)
	s.updateAvgWaitTime(waitTime)
	s.metrics.mutex.Unlock()

	// Create pipeline execution (simplified)
	execution := &PipelineExecution{
		ID:         item.ExecutionID,
		PipelineID: item.Pipeline.ID,
		Status:     ExecutionStatusRunning,
		StartTime:  time.Now(),
	}

	// Execute pipeline
	startTime := time.Now()
	err := worker.Executor.Execute(item.Context, item.Pipeline, execution)
	duration := time.Since(startTime)

	// Update metrics
	s.metrics.mutex.Lock()
	s.metrics.RunningPipelines--
	s.updateAvgExecutionTime(duration)
	if err != nil {
		s.metrics.FailedPipelines++
		execution.Status = ExecutionStatusFailed
		execution.Error = &ExecutionError{
			Code:      "EXECUTION_FAILED",
			Message:   err.Error(),
			Type:      "execution_error",
			Timestamp: time.Now(),
			Retryable: true,
		}
	} else {
		s.metrics.CompletedPipelines++
		execution.Status = ExecutionStatusCompleted
	}
	s.metrics.mutex.Unlock()

	// Finalize execution
	execution.EndTime = &startTime
	execution.Duration = duration

	// Execution completed successfully
}

// scaleWorkers adjusts the number of workers based on load
func (s *Scheduler) scaleWorkers() {
	queueSize := s.queue.Size()
	availableWorkers := len(s.workerPool)

	// Scale up if queue is growing and we have capacity
	if queueSize > availableWorkers && len(s.workers) < 10 { // Max 10 workers for now
		s.addWorker()
	}

	// Scale down if we have too many idle workers
	if availableWorkers > 3 && queueSize == 0 && len(s.workers) > 2 { // Min 2 workers
		s.removeWorker()
	}
}

// addWorker adds a new worker to the pool
func (s *Scheduler) addWorker() {
	s.mutex.Lock()
	defer s.mutex.Unlock()

	workerID := fmt.Sprintf("worker-%d", len(s.workers))
	worker := &Worker{
		ID:       workerID,
		Status:   WorkerStatusIdle,
		Executor: NewExecutor(s.orchestrator),
	}

	s.workers = append(s.workers, worker)
	s.workerPool <- worker
}

// removeWorker removes an idle worker from the pool
func (s *Scheduler) removeWorker() {
	s.mutex.Lock()
	defer s.mutex.Unlock()

	// Find an idle worker to remove
	for i, worker := range s.workers {
		if worker.Status == WorkerStatusIdle {
			// Remove from slice
			s.workers = append(s.workers[:i], s.workers[i+1:]...)
			worker.Status = WorkerStatusStopped

			// Remove from pool (non-blocking)
			select {
			case <-s.workerPool:
			default:
			}
			break
		}
	}
}

// collectMetrics collects and updates scheduler metrics
func (s *Scheduler) collectMetrics(ctx context.Context) {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			s.updateMetrics()
		}
	}
}

// updateMetrics updates calculated metrics
func (s *Scheduler) updateMetrics() {
	s.metrics.mutex.Lock()
	defer s.metrics.mutex.Unlock()

	// Calculate throughput (pipelines per hour)
	totalCompleted := s.metrics.CompletedPipelines + s.metrics.FailedPipelines
	if totalCompleted > 0 {
		// This is a simplified calculation
		s.metrics.ThroughputPerHour = float64(totalCompleted)
	}

	// Calculate worker utilization
	busyWorkers := 0
	totalWorkers := len(s.workers)

	s.mutex.RLock()
	for _, worker := range s.workers {
		if worker.Status == WorkerStatusBusy {
			busyWorkers++
		}
	}
	s.mutex.RUnlock()

	if totalWorkers > 0 {
		s.metrics.WorkerUtilization = float64(busyWorkers) / float64(totalWorkers) * 100
	}
}

// updateAvgWaitTime updates the average wait time metric
func (s *Scheduler) updateAvgWaitTime(waitTime time.Duration) {
	// Simplified exponential moving average
	alpha := 0.1
	if s.metrics.AvgWaitTime == 0 {
		s.metrics.AvgWaitTime = waitTime
	} else {
		s.metrics.AvgWaitTime = time.Duration(float64(s.metrics.AvgWaitTime)*(1-alpha) + float64(waitTime)*alpha)
	}
}

// updateAvgExecutionTime updates the average execution time metric
func (s *Scheduler) updateAvgExecutionTime(execTime time.Duration) {
	// Simplified exponential moving average
	alpha := 0.1
	if s.metrics.AvgExecutionTime == 0 {
		s.metrics.AvgExecutionTime = execTime
	} else {
		s.metrics.AvgExecutionTime = time.Duration(float64(s.metrics.AvgExecutionTime)*(1-alpha) + float64(execTime)*alpha)
	}
}

// getMetricsSnapshot returns a snapshot of current metrics
func (s *Scheduler) getMetricsSnapshot() SchedulerMetrics {
	s.metrics.mutex.RLock()
	defer s.metrics.mutex.RUnlock()

	return SchedulerMetrics{
		QueuedPipelines:    s.metrics.QueuedPipelines,
		RunningPipelines:   s.metrics.RunningPipelines,
		CompletedPipelines: s.metrics.CompletedPipelines,
		FailedPipelines:    s.metrics.FailedPipelines,
		AvgWaitTime:        s.metrics.AvgWaitTime,
		AvgExecutionTime:   s.metrics.AvgExecutionTime,
		ThroughputPerHour:  s.metrics.ThroughputPerHour,
		WorkerUtilization:  s.metrics.WorkerUtilization,
	}
}

// generateExecutionID generates a unique execution ID
func (s *Scheduler) generateExecutionID() string {
	return fmt.Sprintf("exec-%d", time.Now().UnixNano())
}

// Priority Queue Implementation

// Push adds an item to the priority queue
func (pq *PriorityQueue) Push(item *QueueItem) error {
	pq.mutex.Lock()
	defer pq.mutex.Unlock()

	pq.items = append(pq.items, item)

	// Sort by priority (higher priority first) and then by queue time (FIFO)
	sort.Slice(pq.items, func(i, j int) bool {
		if pq.items[i].Priority == pq.items[j].Priority {
			return pq.items[i].QueueTime.Before(pq.items[j].QueueTime)
		}
		return pq.items[i].Priority > pq.items[j].Priority
	})

	return nil
}

// Pop removes and returns the highest priority item
func (pq *PriorityQueue) Pop() *QueueItem {
	pq.mutex.Lock()
	defer pq.mutex.Unlock()

	if len(pq.items) == 0 {
		return nil
	}

	item := pq.items[0]
	pq.items = pq.items[1:]

	return item
}

// Size returns the number of items in the queue
func (pq *PriorityQueue) Size() int {
	pq.mutex.Lock()
	defer pq.mutex.Unlock()
	return len(pq.items)
}

// Clear removes all items from the queue
func (pq *PriorityQueue) Clear() {
	pq.mutex.Lock()
	defer pq.mutex.Unlock()

	// Cancel all pending executions
	for _, item := range pq.items {
		item.Cancel()
	}

	pq.items = pq.items[:0]
}
