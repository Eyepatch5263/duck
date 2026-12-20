from chessgame.chess_game import ChessGame


def test_sample_status() -> None:
    app = ChessGame()
    assert app.status() == "READY"
