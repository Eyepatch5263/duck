package restaurantmanagementsystem_test

import (
	"testing"

	"duck/restaurantmanagementsystem/restaurantmanagementsystem"
)

func TestRestaurantManagementSystemSample(t *testing.T) {
	app := restaurantmanagementsystem.NewRestaurantManagementSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
