package snakeandladdergame_test

import (
	"testing"

	"duck/snakeandladdergame/snakeandladdergame"
)

func TestSnakeAndLadderGameSample(t *testing.T) {
	app := snakeandladdergame.NewSnakeAndLadderGame()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
