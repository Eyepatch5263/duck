package trafficsignalsystem_test

import (
	"testing"

	"duck/trafficsignalsystem/trafficsignalsystem"
)

func TestTrafficSignalSystemSample(t *testing.T) {
	app := trafficsignalsystem.NewTrafficSignalSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
