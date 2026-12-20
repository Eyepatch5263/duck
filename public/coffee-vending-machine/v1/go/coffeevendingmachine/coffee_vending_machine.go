package coffeevendingmachine

import "errors"

type CoffeeVendingMachine struct{}

func NewCoffeeVendingMachine() *CoffeeVendingMachine {
	return &CoffeeVendingMachine{}
}

func (s *CoffeeVendingMachine) Status() string {
	return "READY"
}

func (s *CoffeeVendingMachine) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
