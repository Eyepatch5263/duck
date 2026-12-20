import splitwise.SplitwiseService;

public class Example {
  public static void main(String[] args) {
    SplitwiseService app = new SplitwiseService();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("Splitwise sample checks passed.");
  }
}
