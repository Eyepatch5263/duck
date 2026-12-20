package vendingmachine;

/**
 * VendingMachine — main entry point.
 * Implement your multi-package OOP solution in `vendingmachine/`.
 */
public class VendingMachine {
  public VendingMachine() {}

  public String status() {
    return "READY";
  }

  public String execute(String command, String... args) {
    throw new UnsupportedOperationException("Implement execute() for VendingMachine");
  }
}
