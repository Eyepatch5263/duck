package onlineshoppingservice_test

import (
	"testing"

	"duck/onlineshoppingservice/onlineshoppingservice"
)

func TestOnlineShoppingServiceSample(t *testing.T) {
	app := onlineshoppingservice.NewOnlineShoppingService()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
