package lrucache

import "errors"

type LRUCache struct{}

func NewLRUCache() *LRUCache {
	return &LRUCache{}
}

func (s *LRUCache) Status() string {
	return "READY"
}

func (s *LRUCache) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
