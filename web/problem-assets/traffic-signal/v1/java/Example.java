import trafficsignalsystem.TrafficSignalSystem;

public class Example {
  public static void main(String[] args) {
    TrafficSignalSystem app = new TrafficSignalSystem();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("TrafficSignalSystem sample checks passed.");
  }
}
