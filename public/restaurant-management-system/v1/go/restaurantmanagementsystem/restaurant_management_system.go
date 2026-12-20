package restaurantmanagementsystem

import "errors"

type RestaurantManagementSystem struct{}

func NewRestaurantManagementSystem() *RestaurantManagementSystem {
	return &RestaurantManagementSystem{}
}

func (s *RestaurantManagementSystem) Status() string {
	return "READY"
}

func (s *RestaurantManagementSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
