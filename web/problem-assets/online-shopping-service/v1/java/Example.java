import onlineshoppingservice.OnlineShoppingSystem;

public class Example {
  public static void main(String[] args) {
    OnlineShoppingSystem app = new OnlineShoppingSystem();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("OnlineShoppingService sample checks passed.");
  }
}
