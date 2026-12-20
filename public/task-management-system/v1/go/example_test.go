package taskmanagementsystem_test

import (
	"testing"

	"duck/taskmanagementsystem/taskmanagementsystem"
)

func TestTaskManagementSystemSample(t *testing.T) {
	app := taskmanagementsystem.NewTaskManagementSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
