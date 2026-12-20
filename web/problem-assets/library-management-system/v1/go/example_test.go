package librarymanagementsystem_test

import (
	"testing"

	"duck/librarymanagementsystem/librarymanagementsystem"
)

func TestLibraryManagementSystemSample(t *testing.T) {
	app := librarymanagementsystem.NewLibraryManagementSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
