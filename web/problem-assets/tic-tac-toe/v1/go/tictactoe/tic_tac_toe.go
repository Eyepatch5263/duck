package tictactoe

import "errors"

type TicTacToe struct{}

func NewTicTacToe() *TicTacToe {
	return &TicTacToe{}
}

func (s *TicTacToe) Status() string {
	return "READY"
}

func (s *TicTacToe) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
