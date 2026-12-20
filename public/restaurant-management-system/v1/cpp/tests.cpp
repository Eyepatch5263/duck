#include <gtest/gtest.h>
#include "restaurantmanagementsystem/RestaurantManagementSystem.hpp"

TEST(RestaurantManagementSystemSample, StatusReady) {
  restaurantmanagementsystem::RestaurantManagementSystem app;
  EXPECT_EQ(app.status(), "READY");
}
