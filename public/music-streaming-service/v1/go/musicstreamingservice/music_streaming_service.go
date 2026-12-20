package musicstreamingservice

import "errors"

type MusicStreamingService struct{}

func NewMusicStreamingService() *MusicStreamingService {
	return &MusicStreamingService{}
}

func (s *MusicStreamingService) Status() string {
	return "READY"
}

func (s *MusicStreamingService) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
