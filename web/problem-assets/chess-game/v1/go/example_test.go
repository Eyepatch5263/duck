package chessgame_test

import (
	"testing"

	"duck/chessgame/chessgame"
)

func TestChessGameSample(t *testing.T) {
	app := chessgame.NewChessGame()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
