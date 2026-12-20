package splitwise_test

import (
	"testing"

	"duck/splitwise/splitwise"
)

func TestSplitwiseSample(t *testing.T) {
	app := splitwise.NewSplitwise()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
