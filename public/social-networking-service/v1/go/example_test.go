package socialnetworkingservice_test

import (
	"testing"

	"duck/socialnetworkingservice/socialnetworkingservice"
)

func TestSocialNetworkingServiceSample(t *testing.T) {
	app := socialnetworkingservice.NewSocialNetworkingService()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
