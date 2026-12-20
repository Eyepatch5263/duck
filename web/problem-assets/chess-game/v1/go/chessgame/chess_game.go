package chessgame

import "errors"

type ChessGame struct{}

func NewChessGame() *ChessGame {
	return &ChessGame{}
}

func (s *ChessGame) Status() string {
	return "READY"
}

func (s *ChessGame) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
