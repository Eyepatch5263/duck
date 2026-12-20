public final class Errors {
  private Errors() {}
  public static final class Rejected extends RuntimeException {
    public Rejected(String message) { super(message); }
  }
}
