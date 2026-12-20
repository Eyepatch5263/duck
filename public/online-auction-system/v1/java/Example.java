import onlineauctionsystem.AuctionService;

public class Example {
  public static void main(String[] args) {
    AuctionService app = new AuctionService();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("OnlineAuctionSystem sample checks passed.");
  }
}
