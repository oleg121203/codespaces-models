package rating

import (
	"context"
	"encoding/json"
	"fmt"
	"io/ioutil"
	"os"
	"sort"
	"sync"
	"time"

	"github.com/oleg121203/models-mcp-server/pkg/models"
)

// RatingStore represents a rating record
type RatingStore struct {
	ModelID     string                 `json:"model_id"`
	Ratings     []Rating               `json:"ratings"`
	Performance PerformanceMetrics     `json:"performance"`
	UpdatedAt   time.Time              `json:"updated_at"`
}

// Rating represents a single rating
type Rating struct {
	ID          string                 `json:"id"`
	UserRating  float64                `json:"user_rating"`   // 1-5 scale
	AutoRating  float64                `json:"auto_rating"`   // calculated rating
	Task        string                 `json:"task"`          // type of task
	Prompt      string                 `json:"prompt"`
	Response    string                 `json:"response"`
	Metrics     map[string]float64     `json:"metrics"`       // latency, cost, quality scores
	Feedback    string                 `json:"feedback"`
	Timestamp   time.Time              `json:"timestamp"`
	Tags        []string               `json:"tags"`
}

// PerformanceMetrics represents aggregated performance metrics
type PerformanceMetrics struct {
	AverageLatency    time.Duration      `json:"average_latency"`
	AverageCost       float64            `json:"average_cost"`
	AverageRating     float64            `json:"average_rating"`
	TotalInferences   int                `json:"total_inferences"`
	SuccessRate       float64            `json:"success_rate"`
	TaskPerformance   map[string]float64 `json:"task_performance"`   // performance by task type
	QualityScores     QualityMetrics     `json:"quality_scores"`
}

// QualityMetrics represents quality assessment metrics
type QualityMetrics struct {
	Accuracy      float64 `json:"accuracy"`
	Relevance     float64 `json:"relevance"`
	Coherence     float64 `json:"coherence"`
	Helpfulness   float64 `json:"helpfulness"`
	Factuality    float64 `json:"factuality"`
	Creativity    float64 `json:"creativity"`
}

// FileRatingSystem implements RatingSystem using file storage
type FileRatingSystem struct {
	filePath string
	data     map[string]*RatingStore
	mutex    sync.RWMutex
}

// NewFileRatingSystem creates a new file-based rating system
func NewFileRatingSystem(filePath string) *FileRatingSystem {
	rs := &FileRatingSystem{
		filePath: filePath,
		data:     make(map[string]*RatingStore),
	}
	rs.load()
	return rs
}

// RateResponse adds a new rating for a model response
func (frs *FileRatingSystem) RateResponse(ctx context.Context, modelID string, request models.InferenceRequest, response models.InferenceResponse, userRating float64) error {
	frs.mutex.Lock()
	defer frs.mutex.Unlock()

	if frs.data[modelID] == nil {
		frs.data[modelID] = &RatingStore{
			ModelID:     modelID,
			Ratings:     []Rating{},
			Performance: PerformanceMetrics{
				TaskPerformance: make(map[string]float64),
				QualityScores:   QualityMetrics{},
			},
		}
	}

	store := frs.data[modelID]

	// Calculate automatic rating based on objective metrics
	autoRating := frs.calculateAutoRating(request, response)

	// Determine task type
	taskType := frs.determineTaskType(request)

	rating := Rating{
		ID:         fmt.Sprintf("%s_%d", modelID, time.Now().Unix()),
		UserRating: userRating,
		AutoRating: autoRating,
		Task:       taskType,
		Prompt:     frs.extractPrompt(request),
		Response:   response.Content,
		Metrics: map[string]float64{
			"latency_ms": float64(response.Latency.Milliseconds()),
			"cost":       response.Cost,
			"tokens":     float64(response.Usage.TotalTokens),
		},
		Timestamp: time.Now(),
		Tags:      frs.extractTags(request),
	}

	store.Ratings = append(store.Ratings, rating)
	store.UpdatedAt = time.Now()

	// Update aggregated metrics
	frs.updatePerformanceMetrics(store)

	return frs.save()
}

// GetModelRating returns the average rating for a model
func (frs *FileRatingSystem) GetModelRating(ctx context.Context, modelID string) (float64, error) {
	frs.mutex.RLock()
	defer frs.mutex.RUnlock()

	store := frs.data[modelID]
	if store == nil {
		return 0, fmt.Errorf("no ratings found for model %s", modelID)
	}

	return store.Performance.AverageRating, nil
}

// GetTopModels returns the top-rated models based on criteria
func (frs *FileRatingSystem) GetTopModels(ctx context.Context, criteria string, limit int) ([]models.Model, error) {
	frs.mutex.RLock()
	defer frs.mutex.RUnlock()

	type modelScore struct {
		ModelID string
		Score   float64
	}

	var scores []modelScore

	for modelID, store := range frs.data {
		var score float64
		switch criteria {
		case "rating":
			score = store.Performance.AverageRating
		case "latency":
			score = 1.0 / float64(store.Performance.AverageLatency.Milliseconds()) * 1000
		case "cost":
			score = 1.0 / store.Performance.AverageCost
		case "success_rate":
			score = store.Performance.SuccessRate
		default:
			// Composite score
			score = frs.calculateCompositeScore(store)
		}

		scores = append(scores, modelScore{ModelID: modelID, Score: score})
	}

	// Sort by score (descending)
	sort.Slice(scores, func(i, j int) bool {
		return scores[i].Score > scores[j].Score
	})

	// Convert to models (simplified - in practice you'd fetch full model info)
	var topModels []models.Model
	for i, score := range scores {
		if i >= limit {
			break
		}
		
		store := frs.data[score.ModelID]
		model := models.Model{
			ID:       score.ModelID,
			Name:     score.ModelID,
			Rating:   store.Performance.AverageRating,
			Latency:  store.Performance.AverageLatency,
		}
		topModels = append(topModels, model)
	}

	return topModels, nil
}

// GetModelAnalytics returns detailed analytics for a model
func (frs *FileRatingSystem) GetModelAnalytics(ctx context.Context, modelID string) (*ModelAnalytics, error) {
	frs.mutex.RLock()
	defer frs.mutex.RUnlock()

	store := frs.data[modelID]
	if store == nil {
		return nil, fmt.Errorf("no data found for model %s", modelID)
	}

	analytics := &ModelAnalytics{
		ModelID:     modelID,
		TotalRatings: len(store.Ratings),
		Performance: store.Performance,
		Trends:      frs.calculateTrends(store),
		TaskBreakdown: frs.getTaskBreakdown(store),
	}

	return analytics, nil
}

// ModelAnalytics represents detailed model analytics
type ModelAnalytics struct {
	ModelID       string                    `json:"model_id"`
	TotalRatings  int                       `json:"total_ratings"`
	Performance   PerformanceMetrics        `json:"performance"`
	Trends        TrendAnalysis             `json:"trends"`
	TaskBreakdown map[string]TaskMetrics    `json:"task_breakdown"`
}

// TrendAnalysis represents performance trends over time
type TrendAnalysis struct {
	RatingTrend   []float64 `json:"rating_trend"`    // last 30 days
	LatencyTrend  []float64 `json:"latency_trend"`   // last 30 days
	CostTrend     []float64 `json:"cost_trend"`      // last 30 days
}

// TaskMetrics represents metrics for a specific task type
type TaskMetrics struct {
	Count         int     `json:"count"`
	AverageRating float64 `json:"average_rating"`
	AverageLatency time.Duration `json:"average_latency"`
	SuccessRate   float64 `json:"success_rate"`
}

func (frs *FileRatingSystem) calculateAutoRating(request models.InferenceRequest, response models.InferenceResponse) float64 {
	score := 5.0 // Start with perfect score

	// Penalize high latency
	latencyMs := float64(response.Latency.Milliseconds())
	if latencyMs > 5000 {
		score -= 1.0
	} else if latencyMs > 2000 {
		score -= 0.5
	}

	// Penalize high cost
	if response.Cost > 0.1 {
		score -= 1.0
	} else if response.Cost > 0.05 {
		score -= 0.5
	}

	// Check for errors (simplified)
	if response.Content == "" {
		score -= 2.0
	}

	// Ensure score is between 1-5
	if score < 1.0 {
		score = 1.0
	}

	return score
}

func (frs *FileRatingSystem) determineTaskType(request models.InferenceRequest) string {
	// Analyze the request to determine task type
	if len(request.Messages) > 0 {
		content := request.Messages[len(request.Messages)-1].Content
		
		// Simple keyword-based classification
		switch {
		case contains(content, "code") || contains(content, "function") || contains(content, "programming"):
			return "code_generation"
		case contains(content, "image") || len(request.Messages[len(request.Messages)-1].Images) > 0:
			return "vision"
		case contains(content, "summarize") || contains(content, "summary"):
			return "summarization"
		case contains(content, "translate"):
			return "translation"
		case contains(content, "explain") || contains(content, "what is"):
			return "explanation"
		case len(request.Tools) > 0:
			return "function_calling"
		default:
			return "general_chat"
		}
	}
	
	return "unknown"
}

func (frs *FileRatingSystem) extractPrompt(request models.InferenceRequest) string {
	if len(request.Messages) > 0 {
		return request.Messages[len(request.Messages)-1].Content
	}
	return ""
}

func (frs *FileRatingSystem) extractTags(request models.InferenceRequest) []string {
	var tags []string
	
	if len(request.Tools) > 0 {
		tags = append(tags, "function_calling")
	}
	
	if len(request.Messages) > 0 && len(request.Messages[len(request.Messages)-1].Images) > 0 {
		tags = append(tags, "multimodal")
	}
	
	if request.Stream {
		tags = append(tags, "streaming")
	}
	
	return tags
}

func (frs *FileRatingSystem) updatePerformanceMetrics(store *RatingStore) {
	if len(store.Ratings) == 0 {
		return
	}

	var totalRating, totalCost, totalLatency float64
	var totalTokens int
	taskCounts := make(map[string]int)
	taskRatings := make(map[string]float64)

	for _, rating := range store.Ratings {
		totalRating += (rating.UserRating + rating.AutoRating) / 2.0
		totalCost += rating.Metrics["cost"]
		totalLatency += rating.Metrics["latency_ms"]
		totalTokens += int(rating.Metrics["tokens"])

		taskCounts[rating.Task]++
		taskRatings[rating.Task] += (rating.UserRating + rating.AutoRating) / 2.0
	}

	count := float64(len(store.Ratings))
	store.Performance.AverageRating = totalRating / count
	store.Performance.AverageCost = totalCost / count
	store.Performance.AverageLatency = time.Duration(totalLatency/count) * time.Millisecond
	store.Performance.TotalInferences = len(store.Ratings)
	store.Performance.SuccessRate = frs.calculateSuccessRate(store.Ratings)

	// Update task performance
	for task, count := range taskCounts {
		store.Performance.TaskPerformance[task] = taskRatings[task] / float64(count)
	}
}

func (frs *FileRatingSystem) calculateSuccessRate(ratings []Rating) float64 {
	if len(ratings) == 0 {
		return 0
	}

	successCount := 0
	for _, rating := range ratings {
		if rating.UserRating >= 3.0 && rating.AutoRating >= 3.0 {
			successCount++
		}
	}

	return float64(successCount) / float64(len(ratings))
}

func (frs *FileRatingSystem) calculateCompositeScore(store *RatingStore) float64 {
	// Weighted composite score
	ratingWeight := 0.4
	latencyWeight := 0.3
	costWeight := 0.2
	successWeight := 0.1

	ratingScore := store.Performance.AverageRating / 5.0
	latencyScore := 1.0 / (float64(store.Performance.AverageLatency.Milliseconds()) / 1000.0)
	costScore := 1.0 / (store.Performance.AverageCost * 100.0)
	successScore := store.Performance.SuccessRate

	return ratingWeight*ratingScore + latencyWeight*latencyScore + costWeight*costScore + successWeight*successScore
}

func (frs *FileRatingSystem) calculateTrends(store *RatingStore) TrendAnalysis {
	// Calculate trends for the last 30 days (simplified)
	trends := TrendAnalysis{
		RatingTrend:  []float64{},
		LatencyTrend: []float64{},
		CostTrend:    []float64{},
	}

	// This would implement actual trend calculation
	// For now, return empty trends
	return trends
}

func (frs *FileRatingSystem) getTaskBreakdown(store *RatingStore) map[string]TaskMetrics {
	breakdown := make(map[string]TaskMetrics)

	taskData := make(map[string][]Rating)
	for _, rating := range store.Ratings {
		taskData[rating.Task] = append(taskData[rating.Task], rating)
	}

	for task, ratings := range taskData {
		if len(ratings) == 0 {
			continue
		}

		var totalRating, totalLatency float64
		successCount := 0

		for _, rating := range ratings {
			totalRating += (rating.UserRating + rating.AutoRating) / 2.0
			totalLatency += rating.Metrics["latency_ms"]
			if rating.UserRating >= 3.0 {
				successCount++
			}
		}

		breakdown[task] = TaskMetrics{
			Count:          len(ratings),
			AverageRating:  totalRating / float64(len(ratings)),
			AverageLatency: time.Duration(totalLatency/float64(len(ratings))) * time.Millisecond,
			SuccessRate:    float64(successCount) / float64(len(ratings)),
		}
	}

	return breakdown
}

func (frs *FileRatingSystem) load() error {
	if _, err := os.Stat(frs.filePath); os.IsNotExist(err) {
		return nil // File doesn't exist yet
	}

	data, err := ioutil.ReadFile(frs.filePath)
	if err != nil {
		return err
	}

	return json.Unmarshal(data, &frs.data)
}

func (frs *FileRatingSystem) save() error {
	data, err := json.MarshalIndent(frs.data, "", "  ")
	if err != nil {
		return err
	}

	return ioutil.WriteFile(frs.filePath, data, 0644)
}

func contains(s, substr string) bool {
	return len(s) >= len(substr) && (findInString(s, substr) || s == substr)
}

func findInString(s, substr string) bool {
	for i := 0; i <= len(s)-len(substr); i++ {
		if s[i:i+len(substr)] == substr {
			return true
		}
	}
	return false
}
