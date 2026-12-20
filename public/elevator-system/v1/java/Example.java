import elevatorsystem.ElevatorSystem;

public class Example {
  public static void main(String[] args) {
    ElevatorSystem app = new ElevatorSystem();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("ElevatorSystem sample checks passed.");
  }
}
