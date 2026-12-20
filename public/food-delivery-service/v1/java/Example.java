import fooddeliveryservice.FoodDeliveryService;

public class Example {
  public static void main(String[] args) {
    FoodDeliveryService app = new FoodDeliveryService();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("FoodDeliveryService sample checks passed.");
  }
}
