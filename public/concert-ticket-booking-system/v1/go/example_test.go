package concertticketbookingsystem_test

import (
	"testing"

	"duck/concertticketbookingsystem/concertticketbookingsystem"
)

func TestConcertTicketBookingSystemSample(t *testing.T) {
	app := concertticketbookingsystem.NewConcertTicketBookingSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
