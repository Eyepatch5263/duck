package stackoverflow_test

import (
	"testing"

	"duck/stackoverflow/stackoverflow"
)

func TestStackOverflowSample(t *testing.T) {
	app := stackoverflow.NewStackOverflow()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
