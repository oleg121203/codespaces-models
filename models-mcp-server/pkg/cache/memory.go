package cache

import (
	"container/list"
	"fmt"
	"sync"
	"time"
)

// MemoryCache implements an in-memory LRU cache
type MemoryCache struct {
	maxSize int64
	ttl     time.Duration
	items   map[string]*item
	lru     *list.List
	mutex   sync.RWMutex
	size    int64
}

// item represents a cache item
type item struct {
	key        string
	value      interface{}
	size       int64
	expiration time.Time
	element    *list.Element
}

// NewMemoryCache creates a new in-memory cache
func NewMemoryCache(maxSize int64, defaultTTL time.Duration) *MemoryCache {
	return &MemoryCache{
		maxSize: maxSize,
		ttl:     defaultTTL,
		items:   make(map[string]*item),
		lru:     list.New(),
	}
}

// Set stores a value in memory cache
func (m *MemoryCache) Set(key string, value interface{}, ttl time.Duration) error {
	m.mutex.Lock()
	defer m.mutex.Unlock()

	if ttl == 0 {
		ttl = m.ttl
	}

	// Calculate item size (rough estimation)
	itemSize := m.estimateSize(value)

	// Remove existing item if present
	if existing, exists := m.items[key]; exists {
		m.removeItem(existing)
	}

	// Create new item
	newItem := &item{
		key:        key,
		value:      value,
		size:       itemSize,
		expiration: time.Now().Add(ttl),
	}

	// Add to front of LRU list
	newItem.element = m.lru.PushFront(newItem)
	m.items[key] = newItem
	m.size += itemSize

	// Evict items if necessary
	m.evictIfNeeded()

	return nil
}

// Get retrieves a value from memory cache
// GetRaw returns raw value and existence flag (legacy method)
func (m *MemoryCache) GetRaw(key string) (interface{}, bool) {
	m.mutex.Lock()
	defer m.mutex.Unlock()

	item, exists := m.items[key]
	if !exists {
		return nil, false
	}

	// Check if item has expired
	if time.Now().After(item.expiration) {
		m.removeItem(item)
		return nil, false
	}

	// Move to front (most recently used)
	m.lru.MoveToFront(item.element)

	return item.value, true
}

// Get retrieves a value from memory cache (implements Cache interface)
func (m *MemoryCache) Get(key string, target interface{}) error {
	value, exists := m.GetRaw(key)
	if !exists {
		return ErrKeyNotFound
	}

	// Use reflection to set the target value
	// For simplicity, we'll use type assertion for common types
	switch v := target.(type) {
	case *string:
		if str, ok := value.(string); ok {
			*v = str
		} else {
			return fmt.Errorf("value is not a string")
		}
	case *[]byte:
		if bytes, ok := value.([]byte); ok {
			*v = bytes
		} else {
			return fmt.Errorf("value is not []byte")
		}
	case *interface{}:
		*v = value
	default:
		return fmt.Errorf("unsupported target type")
	}

	return nil
}

// Delete removes a key from memory cache
func (m *MemoryCache) Delete(key string) error {
	m.mutex.Lock()
	defer m.mutex.Unlock()

	if item, exists := m.items[key]; exists {
		m.removeItem(item)
	}
	return nil
}

// Exists checks if a key exists in memory cache
func (m *MemoryCache) Exists(key string) (bool, error) {
	m.mutex.RLock()
	defer m.mutex.RUnlock()

	item, exists := m.items[key]
	if !exists {
		return false, nil
	}

	// Check if item has expired
	return !time.Now().After(item.expiration), nil
}

// Size returns the current cache size in bytes
func (m *MemoryCache) Size() int64 {
	m.mutex.RLock()
	defer m.mutex.RUnlock()
	return m.size
}

// Count returns the number of items in cache
func (m *MemoryCache) Count() int {
	m.mutex.RLock()
	defer m.mutex.RUnlock()
	return len(m.items)
}

// Clear removes all items from cache
func (m *MemoryCache) Clear() error {
	m.mutex.Lock()
	defer m.mutex.Unlock()

	m.items = make(map[string]*item)
	m.lru = list.New()
	m.size = 0
	return nil
}

// Health checks the health of the memory cache
func (m *MemoryCache) Health() error {
	// Memory cache is always healthy if it exists
	return nil
}

// Keys returns all keys in cache
func (m *MemoryCache) Keys() []string {
	m.mutex.RLock()
	defer m.mutex.RUnlock()

	keys := make([]string, 0, len(m.items))
	for key, item := range m.items {
		// Only include non-expired items
		if !time.Now().After(item.expiration) {
			keys = append(keys, key)
		}
	}

	return keys
}

// ExpiredKeys returns all expired keys
func (m *MemoryCache) ExpiredKeys() []string {
	m.mutex.RLock()
	defer m.mutex.RUnlock()

	now := time.Now()
	keys := make([]string, 0)

	for key, item := range m.items {
		if now.After(item.expiration) {
			keys = append(keys, key)
		}
	}

	return keys
}

// CleanupExpired removes all expired items
func (m *MemoryCache) CleanupExpired() int {
	m.mutex.Lock()
	defer m.mutex.Unlock()

	now := time.Now()
	expiredItems := make([]*item, 0)

	for _, item := range m.items {
		if now.After(item.expiration) {
			expiredItems = append(expiredItems, item)
		}
	}

	for _, item := range expiredItems {
		m.removeItem(item)
	}

	return len(expiredItems)
}

// StartCleanupRoutine starts a background goroutine to clean up expired items
func (m *MemoryCache) StartCleanupRoutine(interval time.Duration) {
	ticker := time.NewTicker(interval)
	go func() {
		for range ticker.C {
			m.CleanupExpired()
		}
	}()
}

// removeItem removes an item from cache (internal method, not thread-safe)
func (m *MemoryCache) removeItem(item *item) {
	delete(m.items, item.key)
	m.lru.Remove(item.element)
	m.size -= item.size
}

// evictIfNeeded evicts items if cache size exceeds limit
func (m *MemoryCache) evictIfNeeded() {
	for m.size > m.maxSize && m.lru.Len() > 0 {
		// Remove least recently used item
		oldest := m.lru.Back()
		if oldest != nil {
			item := oldest.Value.(*item)
			m.removeItem(item)
		}
	}
}

// estimateSize provides a rough estimation of item size in bytes
func (m *MemoryCache) estimateSize(value interface{}) int64 {
	switch v := value.(type) {
	case string:
		return int64(len(v))
	case []byte:
		return int64(len(v))
	case int, int32, float32:
		return 4
	case int64, float64:
		return 8
	case bool:
		return 1
	default:
		// For complex types, use a rough estimate
		return 128
	}
}
