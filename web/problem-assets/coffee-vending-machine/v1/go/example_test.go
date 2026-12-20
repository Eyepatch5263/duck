package coffeevendingmachine_test

import (
	"testing"

	"duck/coffeevendingmachine/coffeevendingmachine"
)

func TestCoffeeVendingMachineSample(t *testing.T) {
	app := coffeevendingmachine.NewCoffeeVendingMachine()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
