import hotelmanagementsystem.BookingService;

public class Example {
  public static void main(String[] args) {
    BookingService app = new BookingService();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("HotelManagementSystem sample checks passed.");
  }
}
