package fooddeliveryservice

import "errors"

type FoodDeliveryService struct{}

func NewFoodDeliveryService() *FoodDeliveryService {
	return &FoodDeliveryService{}
}

func (s *FoodDeliveryService) Status() string {
	return "READY"
}

func (s *FoodDeliveryService) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
