package hotelmanagementsystem_test

import (
	"testing"

	"duck/hotelmanagementsystem/hotelmanagementsystem"
)

func TestHotelManagementSystemSample(t *testing.T) {
	app := hotelmanagementsystem.NewHotelManagementSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
