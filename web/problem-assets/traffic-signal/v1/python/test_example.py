from trafficsignalsystem.traffic_signal import TrafficSignalSystem


def test_sample_status() -> None:
    app = TrafficSignalSystem()
    assert app.status() == "READY"
