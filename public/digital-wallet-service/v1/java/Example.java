import digitalwalletservice.Account;

public class Example {
  public static void main(String[] args) {
    Account app = new Account();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("DigitalWalletService sample checks passed.");
  }
}
