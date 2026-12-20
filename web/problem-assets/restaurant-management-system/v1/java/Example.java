import restaurantmanagementsystem.RestaurantManagementSystem;

public class Example {
  public static void main(String[] args) {
    RestaurantManagementSystem app = new RestaurantManagementSystem();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("RestaurantManagementSystem sample checks passed.");
  }
}
