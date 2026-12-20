package onlineauctionsystem

import "errors"

type OnlineAuctionSystem struct{}

func NewOnlineAuctionSystem() *OnlineAuctionSystem {
	return &OnlineAuctionSystem{}
}

func (s *OnlineAuctionSystem) Status() string {
	return "READY"
}

func (s *OnlineAuctionSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
