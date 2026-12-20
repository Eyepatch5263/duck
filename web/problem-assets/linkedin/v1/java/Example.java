import linkedin.LinkedInSystem;

public class Example {
  public static void main(String[] args) {
    LinkedInSystem app = new LinkedInSystem();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("Linkedin sample checks passed.");
  }
}
