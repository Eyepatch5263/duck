package hotelmanagementsystem

import "errors"

type HotelManagementSystem struct{}

func NewHotelManagementSystem() *HotelManagementSystem {
	return &HotelManagementSystem{}
}

func (s *HotelManagementSystem) Status() string {
	return "READY"
}

func (s *HotelManagementSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
