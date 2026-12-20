package ridesharingservice_test

import (
	"testing"

	"duck/ridesharingservice/ridesharingservice"
)

func TestRideSharingServiceSample(t *testing.T) {
	app := ridesharingservice.NewRideSharingService()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
