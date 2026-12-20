package carrentalsystem_test

import (
	"testing"

	"duck/carrentalsystem/carrentalsystem"
)

func TestCarRentalSystemSample(t *testing.T) {
	app := carrentalsystem.NewCarRentalSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
