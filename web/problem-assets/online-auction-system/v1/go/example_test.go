package onlineauctionsystem_test

import (
	"testing"

	"duck/onlineauctionsystem/onlineauctionsystem"
)

func TestOnlineAuctionSystemSample(t *testing.T) {
	app := onlineauctionsystem.NewOnlineAuctionSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
