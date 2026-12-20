#include <gtest/gtest.h>
#include "coffeevendingmachine/CoffeeVendingMachine.hpp"

TEST(CoffeeVendingMachineSample, StatusReady) {
  coffeevendingmachine::CoffeeVendingMachine app;
  EXPECT_EQ(app.status(), "READY");
}
