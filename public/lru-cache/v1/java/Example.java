import lrucache.LRUCache;

public class Example {
  public static void main(String[] args) {
    LRUCache app = new LRUCache();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("LRUCache sample checks passed.");
  }
}
