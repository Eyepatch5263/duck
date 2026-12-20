package digitalwalletservice;

/**
 * DigitalWalletService — main entry point.
 * Implement your multi-package OOP solution in `digitalwalletservice/`.
 */
public class Account {
  public Account() {}

  public String status() {
    return "READY";
  }

  public String execute(String command, String... args) {
    throw new UnsupportedOperationException("Implement execute() for DigitalWalletService");
  }
}
