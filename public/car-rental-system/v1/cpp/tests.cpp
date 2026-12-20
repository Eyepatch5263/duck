#include <gtest/gtest.h>
#include "carrentalsystem/CarRentalSystem.hpp"

TEST(CarRentalSystemSample, StatusReady) {
  carrentalsystem::CarRentalSystem app;
  EXPECT_EQ(app.status(), "READY");
}
