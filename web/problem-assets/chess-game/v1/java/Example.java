import chessgame.ChessGame;

public class Example {
  public static void main(String[] args) {
    ChessGame app = new ChessGame();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("ChessGame sample checks passed.");
  }
}
