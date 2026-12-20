#include <gtest/gtest.h>
#include "parkinglot/ParkingLot.hpp"

TEST(ParkingLotSample, ParkAndUnpark) {
  parkinglot::ParkingLot lot;
  lot.addFloor(1, 2, 3, 1);
  EXPECT_EQ(lot.available(parkinglot::VehicleType::CAR), 3);
  auto ticket = lot.park("KA-01-HH-1234", parkinglot::VehicleType::CAR);
  EXPECT_FALSE(ticket.empty());
  EXPECT_EQ(lot.available(parkinglot::VehicleType::CAR), 2);
  EXPECT_TRUE(lot.unpark(ticket));
  EXPECT_EQ(lot.available(parkinglot::VehicleType::CAR), 3);
}
