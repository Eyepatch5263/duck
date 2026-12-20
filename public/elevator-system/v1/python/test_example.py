from elevatorsystem.elevator_system import ElevatorSystem


def test_sample_status() -> None:
    app = ElevatorSystem()
    assert app.status() == "READY"
