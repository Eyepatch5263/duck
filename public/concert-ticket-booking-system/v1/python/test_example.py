from concertticketbookingsystem.concert_ticket_booking_system import ConcertTicketBookingSystem


def test_sample_status() -> None:
    app = ConcertTicketBookingSystem()
    assert app.status() == "READY"
