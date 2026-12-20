import taskmanagementsystem.TaskManagementSystem;

public class Example {
  public static void main(String[] args) {
    TaskManagementSystem app = new TaskManagementSystem();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("TaskManagementSystem sample checks passed.");
  }
}
