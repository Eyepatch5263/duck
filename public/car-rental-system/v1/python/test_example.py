from carrentalsystem.car_rental_system import CarRentalSystem


def test_sample_status() -> None:
    app = CarRentalSystem()
    assert app.status() == "READY"
