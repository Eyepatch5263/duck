package vendingmachine_test

import (
	"testing"

	"duck/vendingmachine/vendingmachine"
)

func TestVendingMachineSample(t *testing.T) {
	app := vendingmachine.NewVendingMachine()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
