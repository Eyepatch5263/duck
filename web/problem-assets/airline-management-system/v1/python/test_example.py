from airlinemanagementsystem.airline_management_system import AirlineManagementSystem


def test_sample_status() -> None:
    app = AirlineManagementSystem()
    assert app.status() == "READY"
