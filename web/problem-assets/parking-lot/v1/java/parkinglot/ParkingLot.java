package parkinglot;

import java.util.Optional;
import parkinglot.entities.ParkingFloor;
import parkinglot.entities.ParkingTicket;
import parkinglot.strategy.fee.FeeStrategy;
import parkinglot.strategy.parking.ParkingStrategy;
import parkinglot.vehicle.Vehicle;

/**
 * Parking Lot — implement your multi-package OOP solution in `parkinglot/`.
 *
 * Expected public API:
 * - ParkingLot.getInstance()
 * - addFloor(ParkingFloor floor)
 * - setFeeStrategy(FeeStrategy feeStrategy)
 * - setParkingStrategy(ParkingStrategy parkingStrategy)
 * - parkVehicle(Vehicle vehicle) -> Optional<ParkingTicket>
 * - unparkVehicle(String licenseNumber) -> Optional<Double>
 */
public class ParkingLot {
  private ParkingLot() {}

  public static synchronized ParkingLot getInstance() {
    throw new UnsupportedOperationException("Implement getInstance()");
  }

  public void addFloor(ParkingFloor floor) {
    throw new UnsupportedOperationException("Implement addFloor()");
  }

  public void setFeeStrategy(FeeStrategy feeStrategy) {
    throw new UnsupportedOperationException("Implement setFeeStrategy()");
  }

  public void setParkingStrategy(ParkingStrategy parkingStrategy) {
    throw new UnsupportedOperationException("Implement setParkingStrategy()");
  }

  public Optional<ParkingTicket> parkVehicle(Vehicle vehicle) {
    throw new UnsupportedOperationException("Implement parkVehicle()");
  }

  public Optional<Double> unparkVehicle(String licenseNumber) {
    throw new UnsupportedOperationException("Implement unparkVehicle()");
  }
}
