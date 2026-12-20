package linkedin_test

import (
	"testing"

	"duck/linkedin/linkedin"
)

func TestLinkedinSample(t *testing.T) {
	app := linkedin.NewLinkedin()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
