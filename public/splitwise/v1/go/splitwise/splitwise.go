package splitwise

import "errors"

type Splitwise struct{}

func NewSplitwise() *Splitwise {
	return &Splitwise{}
}

func (s *Splitwise) Status() string {
	return "READY"
}

func (s *Splitwise) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
