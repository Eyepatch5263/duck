package socialnetworkingservice

import "errors"

type SocialNetworkingService struct{}

func NewSocialNetworkingService() *SocialNetworkingService {
	return &SocialNetworkingService{}
}

func (s *SocialNetworkingService) Status() string {
	return "READY"
}

func (s *SocialNetworkingService) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
