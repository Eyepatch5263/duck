package fooddeliveryservice_test

import (
	"testing"

	"duck/fooddeliveryservice/fooddeliveryservice"
)

func TestFoodDeliveryServiceSample(t *testing.T) {
	app := fooddeliveryservice.NewFoodDeliveryService()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
