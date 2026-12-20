from hotelmanagementsystem.hotel_management_system import HotelManagementSystem


def test_sample_status() -> None:
    app = HotelManagementSystem()
    assert app.status() == "READY"
