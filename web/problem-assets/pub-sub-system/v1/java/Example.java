import pubsubsystem.PubSubService;

public class Example {
  public static void main(String[] args) {
    PubSubService app = new PubSubService();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("PubSubSystem sample checks passed.");
  }
}
