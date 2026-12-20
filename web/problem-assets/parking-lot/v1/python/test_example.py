from parkinglot.parking_lot import ParkingLot, VehicleType


def test_sample_park_and_unpark() -> None:
    lot = ParkingLot()
    lot.add_floor(1, 2, 3, 1)
    assert lot.available(VehicleType.CAR) == 3
    ticket = lot.park("KA-01-HH-1234", VehicleType.CAR)
    assert isinstance(ticket, str) and len(ticket) > 0
    assert lot.available(VehicleType.CAR) == 2
    assert lot.unpark(ticket) is True
    assert lot.available(VehicleType.CAR) == 3
