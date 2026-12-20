import onlinestockbrokeragesystem.BuyOrder;

public class Example {
  public static void main(String[] args) {
    BuyOrder app = new BuyOrder();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("OnlineStockBrokerageSystem sample checks passed.");
  }
}
