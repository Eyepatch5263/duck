#include <gtest/gtest.h>
#include "airlinemanagementsystem/AirlineManagementSystem.hpp"

TEST(AirlineManagementSystemSample, StatusReady) {
  airlinemanagementsystem::AirlineManagementSystem app;
  EXPECT_EQ(app.status(), "READY");
}
