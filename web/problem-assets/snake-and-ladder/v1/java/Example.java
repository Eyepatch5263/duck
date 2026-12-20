import snakeandladdergame.Game;

public class Example {
  public static void main(String[] args) {
    Game app = new Game();
    if (!"READY".equals(app.status())) {
      throw new AssertionError("Unexpected status");
    }
    System.out.println("SnakeAndLadderGame sample checks passed.");
  }
}
