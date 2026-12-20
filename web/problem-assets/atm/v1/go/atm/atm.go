package atm

import "errors"

type ATM struct{}

func NewATM() *ATM {
	return &ATM{}
}

func (s *ATM) Status() string {
	return "READY"
}

func (s *ATM) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
