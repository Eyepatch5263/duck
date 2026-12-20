package vendingmachine

import "errors"

type VendingMachine struct{}

func NewVendingMachine() *VendingMachine {
	return &VendingMachine{}
}

func (s *VendingMachine) Status() string {
	return "READY"
}

func (s *VendingMachine) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
