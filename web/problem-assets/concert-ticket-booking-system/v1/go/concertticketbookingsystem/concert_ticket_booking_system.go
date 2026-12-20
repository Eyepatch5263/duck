package concertticketbookingsystem

import "errors"

type ConcertTicketBookingSystem struct{}

func NewConcertTicketBookingSystem() *ConcertTicketBookingSystem {
	return &ConcertTicketBookingSystem{}
}

func (s *ConcertTicketBookingSystem) Status() string {
	return "READY"
}

func (s *ConcertTicketBookingSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
