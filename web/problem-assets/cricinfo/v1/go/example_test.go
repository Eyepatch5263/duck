package cricinfo_test

import (
	"testing"

	"duck/cricinfo/cricinfo"
)

func TestCricinfoSample(t *testing.T) {
	app := cricinfo.NewCricinfo()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
