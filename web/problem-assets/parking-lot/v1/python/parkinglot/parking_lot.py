from enum import Enum


class VehicleType(str, Enum):
    MOTORCYCLE = "MOTORCYCLE"
    CAR = "CAR"
    TRUCK = "TRUCK"


class ParkingLot:
    def __init__(self) -> None:
        pass

    def add_floor(
        self,
        floor_number: int,
        motorcycle_spots: int,
        car_spots: int,
        truck_spots: int,
    ) -> None:
        raise NotImplementedError("Implement add_floor()")

    def park(self, license_plate: str, vehicle_type: VehicleType) -> str:
        raise NotImplementedError("Implement park()")

    def unpark(self, ticket_id: str) -> bool:
        raise NotImplementedError("Implement unpark()")

    def available(self, vehicle_type: VehicleType) -> int:
        raise NotImplementedError("Implement available()")
