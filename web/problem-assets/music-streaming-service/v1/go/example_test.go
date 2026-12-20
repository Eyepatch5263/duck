package musicstreamingservice_test

import (
	"testing"

	"duck/musicstreamingservice/musicstreamingservice"
)

func TestMusicStreamingServiceSample(t *testing.T) {
	app := musicstreamingservice.NewMusicStreamingService()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
