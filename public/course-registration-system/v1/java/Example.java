import courseregistrationsystem.CourseRegistrationService;

public class Example {
  public static void main(String[] args) {
    CourseRegistrationService app = new CourseRegistrationService();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("CourseRegistrationSystem sample checks passed.");
  }
}
