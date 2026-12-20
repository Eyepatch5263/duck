package carrentalsystem

import "errors"

type CarRentalSystem struct{}

func NewCarRentalSystem() *CarRentalSystem {
	return &CarRentalSystem{}
}

func (s *CarRentalSystem) Status() string {
	return "READY"
}

func (s *CarRentalSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
