import coffeevendingmachine.CoffeeVendingMachine;

public class Example {
  public static void main(String[] args) {
    CoffeeVendingMachine app = new CoffeeVendingMachine();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("CoffeeVendingMachine sample checks passed.");
  }
}
