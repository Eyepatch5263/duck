package onlinestockbrokeragesystem

import "errors"

type OnlineStockBrokerageSystem struct{}

func NewOnlineStockBrokerageSystem() *OnlineStockBrokerageSystem {
	return &OnlineStockBrokerageSystem{}
}

func (s *OnlineStockBrokerageSystem) Status() string {
	return "READY"
}

func (s *OnlineStockBrokerageSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
