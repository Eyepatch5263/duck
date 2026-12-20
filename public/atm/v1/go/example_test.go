package atm_test

import (
	"testing"

	"duck/atm/atm"
)

func TestATMSample(t *testing.T) {
	app := atm.NewATM()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
