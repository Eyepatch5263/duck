import stackoverflow.StackOverflowService;

public class Example {
  public static void main(String[] args) {
    StackOverflowService app = new StackOverflowService();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("StackOverflow sample checks passed.");
  }
}
