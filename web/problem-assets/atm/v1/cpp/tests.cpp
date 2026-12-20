#include <gtest/gtest.h>
#include "atm/ATM.hpp"

TEST(ATMSample, StatusReady) {
  atm::ATM app;
  EXPECT_EQ(app.status(), "READY");
}
