import atm.ATMSystem;

public class Example {
  public static void main(String[] args) {
    ATMSystem app = new ATMSystem();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("ATM sample checks passed.");
  }
}
