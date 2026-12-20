import airlinemanagementsystem.AirlineManagementSystem;

public class Example {
  public static void main(String[] args) {
    AirlineManagementSystem app = new AirlineManagementSystem();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("AirlineManagementSystem sample checks passed.");
  }
}
