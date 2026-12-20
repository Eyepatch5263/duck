import musicstreamingservice.MusicStreamingSystem;

public class Example {
  public static void main(String[] args) {
    MusicStreamingSystem app = new MusicStreamingSystem();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("MusicStreamingService sample checks passed.");
  }
}
