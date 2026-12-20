package onlineshoppingservice

import "errors"

type OnlineShoppingService struct{}

func NewOnlineShoppingService() *OnlineShoppingService {
	return &OnlineShoppingService{}
}

func (s *OnlineShoppingService) Status() string {
	return "READY"
}

func (s *OnlineShoppingService) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
