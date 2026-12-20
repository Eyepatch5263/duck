from movieticketbookingsystem.movie_ticket_booking_system import MovieTicketBookingSystem


def test_sample_status() -> None:
    app = MovieTicketBookingSystem()
    assert app.status() == "READY"
