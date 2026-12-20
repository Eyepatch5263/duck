#include <gtest/gtest.h>
#include "digitalwalletservice/DigitalWalletService.hpp"

TEST(DigitalWalletServiceSample, StatusReady) {
  digitalwalletservice::DigitalWalletService app;
  EXPECT_EQ(app.status(), "READY");
}
