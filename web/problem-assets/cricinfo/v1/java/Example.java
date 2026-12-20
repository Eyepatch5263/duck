import cricinfo.CommentaryManager;

public class Example {
  public static void main(String[] args) {
    CommentaryManager app = new CommentaryManager();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("Cricinfo sample checks passed.");
  }
}
