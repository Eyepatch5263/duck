package loggingframework_test

import (
	"testing"

	"duck/loggingframework/loggingframework"
)

func TestLoggingFrameworkSample(t *testing.T) {
	app := loggingframework.NewLoggingFramework()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
