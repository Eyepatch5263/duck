package digitalwalletservice

import "errors"

type DigitalWalletService struct{}

func NewDigitalWalletService() *DigitalWalletService {
	return &DigitalWalletService{}
}

func (s *DigitalWalletService) Status() string {
	return "READY"
}

func (s *DigitalWalletService) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
