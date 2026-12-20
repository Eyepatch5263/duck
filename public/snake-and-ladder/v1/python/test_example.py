from snakeandladdergame.snake_and_ladder import SnakeAndLadderGame


def test_sample_status() -> None:
    app = SnakeAndLadderGame()
    assert app.status() == "READY"
