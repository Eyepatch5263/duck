export enum VehicleType {
  MOTORCYCLE = "MOTORCYCLE",
  CAR = "CAR",
  TRUCK = "TRUCK",
}

export class ParkingLot {
  addFloor(
    _floorNumber: number,
    _motorcycleSpots: number,
    _carSpots: number,
    _truckSpots: number,
  ): void {
    throw new Error("Implement addFloor()");
  }

  park(_licensePlate: string, _type: VehicleType): string {
    throw new Error("Implement park()");
  }

  unpark(_ticketId: string): boolean {
    throw new Error("Implement unpark()");
  }

  available(_type: VehicleType): number {
    throw new Error("Implement available()");
  }
}
