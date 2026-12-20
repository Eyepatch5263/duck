package snakeandladdergame

import "errors"

type SnakeAndLadderGame struct{}

func NewSnakeAndLadderGame() *SnakeAndLadderGame {
	return &SnakeAndLadderGame{}
}

func (s *SnakeAndLadderGame) Status() string {
	return "READY"
}

func (s *SnakeAndLadderGame) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
