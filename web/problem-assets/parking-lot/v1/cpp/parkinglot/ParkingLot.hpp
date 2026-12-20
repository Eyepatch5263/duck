#pragma once
#include <stdexcept>
#include <string>

namespace parkinglot {

enum class VehicleType {
  MOTORCYCLE,
  CAR,
  TRUCK
};

class ParkingLot {
public:
  ParkingLot() = default;

  void addFloor(int floorNumber, int motorcycleSpots, int carSpots, int truckSpots) {
    (void)floorNumber;
    (void)motorcycleSpots;
    (void)carSpots;
    (void)truckSpots;
    throw std::logic_error("Implement addFloor()");
  }

  std::string park(const std::string& licensePlate, VehicleType type) {
    (void)licensePlate;
    (void)type;
    throw std::logic_error("Implement park()");
  }

  bool unpark(const std::string& ticketId) {
    (void)ticketId;
    throw std::logic_error("Implement unpark()");
  }

  int available(VehicleType type) const {
    (void)type;
    throw std::logic_error("Implement available()");
  }
};

}  // namespace parkinglot
