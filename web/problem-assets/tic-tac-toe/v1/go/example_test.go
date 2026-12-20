package tictactoe_test

import (
	"testing"

	"duck/tictactoe/tictactoe"
)

func TestTicTacToeSample(t *testing.T) {
	app := tictactoe.NewTicTacToe()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
