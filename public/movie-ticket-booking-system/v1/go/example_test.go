package movieticketbookingsystem_test

import (
	"testing"

	"duck/movieticketbookingsystem/movieticketbookingsystem"
)

func TestMovieTicketBookingSystemSample(t *testing.T) {
	app := movieticketbookingsystem.NewMovieTicketBookingSystem()
	if app.Status() != "READY" {
		t.Fatalf("expected READY, got %s", app.Status())
	}
}
