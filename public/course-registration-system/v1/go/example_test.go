package courseregistrationsystem_test

import (
	"testing"

	"duck/courseregistrationsystem/courseregistrationsystem"
)

func TestCourseRegistrationSystemSample(t *testing.T) {
	app := courseregistrationsystem.NewCourseRegistrationSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
