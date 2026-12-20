#include <gtest/gtest.h>
#include "elevatorsystem/ElevatorSystem.hpp"

TEST(ElevatorSystemSample, StatusReady) {
  elevatorsystem::ElevatorSystem app;
  EXPECT_EQ(app.status(), "READY");
}
