import java.util.Optional;
import parkinglot.ParkingLot;
import parkinglot.entities.ParkingFloor;
import parkinglot.entities.ParkingSpot;
import parkinglot.entities.ParkingTicket;
import parkinglot.strategy.fee.VehicleBasedFeeStrategy;
import parkinglot.vehicle.*;

public class Example {
  public static void main(String[] args) {
    ParkingLot parkingLot = ParkingLot.getInstance();

    ParkingFloor floor1 = new ParkingFloor(1);
    floor1.addSpot(new ParkingSpot("F1-S1", VehicleSize.SMALL));
    floor1.addSpot(new ParkingSpot("F1-M1", VehicleSize.MEDIUM));
    floor1.addSpot(new ParkingSpot("F1-L1", VehicleSize.LARGE));

    ParkingFloor floor2 = new ParkingFloor(2);
    floor2.addSpot(new ParkingSpot("F2-M1", VehicleSize.MEDIUM));

    parkingLot.addFloor(floor1);
    parkingLot.addFloor(floor2);
    parkingLot.setFeeStrategy(new VehicleBasedFeeStrategy());

    Optional<ParkingTicket> carTicket = parkingLot.parkVehicle(new Car("C-456"));
    if (carTicket.isEmpty()) {
      throw new AssertionError("Expected car C-456 to park successfully");
    }

    Optional<Double> fee = parkingLot.unparkVehicle("C-456");
    if (fee.isEmpty() || fee.get() < 0) {
      throw new AssertionError("Expected valid fee on unpark");
    }

    System.out.println("Parking Lot sample checks passed.");
  }
}
