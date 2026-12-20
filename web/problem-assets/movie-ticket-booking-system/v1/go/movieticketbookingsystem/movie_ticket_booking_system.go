package movieticketbookingsystem

import "errors"

type MovieTicketBookingSystem struct{}

func NewMovieTicketBookingSystem() *MovieTicketBookingSystem {
	return &MovieTicketBookingSystem{}
}

func (s *MovieTicketBookingSystem) Status() string {
	return "READY"
}

func (s *MovieTicketBookingSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
