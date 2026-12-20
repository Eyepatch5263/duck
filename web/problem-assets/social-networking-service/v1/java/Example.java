import socialnetworkingservice.SocialNetworkFacade;

public class Example {
  public static void main(String[] args) {
    SocialNetworkFacade app = new SocialNetworkFacade();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("SocialNetworkingService sample checks passed.");
  }
}
