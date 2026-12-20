package lrucache_test

import (
	"testing"

	"duck/lrucache/lrucache"
)

func TestLRUCacheSample(t *testing.T) {
	app := lrucache.NewLRUCache()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
