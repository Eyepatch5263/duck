package elevatorsystem_test

import (
	"testing"

	"duck/elevatorsystem/elevatorsystem"
)

func TestElevatorSystemSample(t *testing.T) {
	app := elevatorsystem.NewElevatorSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
