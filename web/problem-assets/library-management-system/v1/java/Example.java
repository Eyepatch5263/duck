import librarymanagementsystem.LibraryManagementSystem;

public class Example {
  public static void main(String[] args) {
    LibraryManagementSystem app = new LibraryManagementSystem();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("LibraryManagementSystem sample checks passed.");
  }
}
