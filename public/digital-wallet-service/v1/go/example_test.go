package digitalwalletservice_test

import (
	"testing"

	"duck/digitalwalletservice/digitalwalletservice"
)

func TestDigitalWalletServiceSample(t *testing.T) {
	app := digitalwalletservice.NewDigitalWalletService()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
