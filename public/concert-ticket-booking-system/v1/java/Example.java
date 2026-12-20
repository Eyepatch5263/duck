import concertticketbookingsystem.ConcertTicketBookingSystem;

public class Example {
  public static void main(String[] args) {
    ConcertTicketBookingSystem app = new ConcertTicketBookingSystem();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("ConcertTicketBookingSystem sample checks passed.");
  }
}
