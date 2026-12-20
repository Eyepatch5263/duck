package airlinemanagementsystem_test

import (
	"testing"

	"duck/airlinemanagementsystem/airlinemanagementsystem"
)

func TestAirlineManagementSystemSample(t *testing.T) {
	app := airlinemanagementsystem.NewAirlineManagementSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
