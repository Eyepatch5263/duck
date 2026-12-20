package pubsubsystem

import "errors"

type PubSubSystem struct{}

func NewPubSubSystem() *PubSubSystem {
	return &PubSubSystem{}
}

func (s *PubSubSystem) Status() string {
	return "READY"
}

func (s *PubSubSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
