import loggingframework.AsyncLogProcessor;

public class Example {
  public static void main(String[] args) {
    AsyncLogProcessor app = new AsyncLogProcessor();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("LoggingFramework sample checks passed.");
  }
}
