from tictactoe.tic_tac_toe import TicTacToe


def test_sample_status() -> None:
    app = TicTacToe()
    assert app.status() == "READY"
