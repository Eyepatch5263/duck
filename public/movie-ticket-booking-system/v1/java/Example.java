import movieticketbookingsystem.BookingManager;

public class Example {
  public static void main(String[] args) {
    BookingManager app = new BookingManager();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("MovieTicketBookingSystem sample checks passed.");
  }
}
