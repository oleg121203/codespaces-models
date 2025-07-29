package cache

import (
	"errors"
	"time"
)

var (
	ErrKeyNotFound = errors.New("key not found")
	ErrCacheMiss   = errors.New("cache miss")
)

// Cache interface defines the basic cache operations
type Cache interface {
	Set(key string, value interface{}, ttl time.Duration) error
	Get(key string, target interface{}) error
	Delete(key string) error
	Exists(key string) (bool, error)
	Clear() error
	Health() error
}
