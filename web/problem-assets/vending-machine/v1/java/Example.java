import vendingmachine.VendingMachine;

public class Example {
  public static void main(String[] args) {
    VendingMachine app = new VendingMachine();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("VendingMachine sample checks passed.");
  }
}
