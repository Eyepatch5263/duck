import carrentalsystem.CarRentalSystem;

public class Example {
  public static void main(String[] args) {
    CarRentalSystem app = new CarRentalSystem();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("CarRentalSystem sample checks passed.");
  }
}
