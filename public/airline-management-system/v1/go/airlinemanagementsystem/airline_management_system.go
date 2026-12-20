package airlinemanagementsystem

import "errors"

type AirlineManagementSystem struct{}

func NewAirlineManagementSystem() *AirlineManagementSystem {
	return &AirlineManagementSystem{}
}

func (s *AirlineManagementSystem) Status() string {
	return "READY"
}

func (s *AirlineManagementSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
