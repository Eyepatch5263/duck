import ridesharingservice.RideSharingService;

public class Example {
  public static void main(String[] args) {
    RideSharingService app = new RideSharingService();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("RideSharingService sample checks passed.");
  }
}
