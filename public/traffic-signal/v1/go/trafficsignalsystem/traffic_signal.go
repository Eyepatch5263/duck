package trafficsignalsystem

import "errors"

type TrafficSignalSystem struct{}

func NewTrafficSignalSystem() *TrafficSignalSystem {
	return &TrafficSignalSystem{}
}

func (s *TrafficSignalSystem) Status() string {
	return "READY"
}

func (s *TrafficSignalSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
