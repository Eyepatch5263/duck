package ridesharingservice

import "errors"

type RideSharingService struct{}

func NewRideSharingService() *RideSharingService {
	return &RideSharingService{}
}

func (s *RideSharingService) Status() string {
	return "READY"
}

func (s *RideSharingService) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
