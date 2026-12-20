package stackoverflow

import "errors"

type StackOverflow struct{}

func NewStackOverflow() *StackOverflow {
	return &StackOverflow{}
}

func (s *StackOverflow) Status() string {
	return "READY"
}

func (s *StackOverflow) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
