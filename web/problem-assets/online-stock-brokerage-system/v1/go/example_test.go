package onlinestockbrokeragesystem_test

import (
	"testing"

	"duck/onlinestockbrokeragesystem/onlinestockbrokeragesystem"
)

func TestOnlineStockBrokerageSystemSample(t *testing.T) {
	app := onlinestockbrokeragesystem.NewOnlineStockBrokerageSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
