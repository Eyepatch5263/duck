package pubsubsystem_test

import (
	"testing"

	"duck/pubsubsystem/pubsubsystem"
)

func TestPubSubSystemSample(t *testing.T) {
	app := pubsubsystem.NewPubSubSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
