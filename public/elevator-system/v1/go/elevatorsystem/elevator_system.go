package elevatorsystem

import "errors"

type ElevatorSystem struct{}

func NewElevatorSystem() *ElevatorSystem {
	return &ElevatorSystem{}
}

func (s *ElevatorSystem) Status() string {
	return "READY"
}

func (s *ElevatorSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
