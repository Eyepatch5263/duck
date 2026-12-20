#include <gtest/gtest.h>
#include "fooddeliveryservice/FoodDeliveryService.hpp"

TEST(FoodDeliveryServiceSample, StatusReady) {
  fooddeliveryservice::FoodDeliveryService app;
  EXPECT_EQ(app.status(), "READY");
}
