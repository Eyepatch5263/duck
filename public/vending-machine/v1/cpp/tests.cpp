#include <gtest/gtest.h>
#include "vendingmachine/VendingMachine.hpp"

TEST(VendingMachineSample, StatusReady) {
  vendingmachine::VendingMachine app;
  EXPECT_EQ(app.status(), "READY");
}
