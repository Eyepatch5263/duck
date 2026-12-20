#include <gtest/gtest.h>
#include "hotelmanagementsystem/HotelManagementSystem.hpp"

TEST(HotelManagementSystemSample, StatusReady) {
  hotelmanagementsystem::HotelManagementSystem app;
  EXPECT_EQ(app.status(), "READY");
}
