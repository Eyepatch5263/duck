#include <gtest/gtest.h>
#include "onlineauctionsystem/OnlineAuctionSystem.hpp"

TEST(OnlineAuctionSystemSample, StatusReady) {
  onlineauctionsystem::OnlineAuctionSystem app;
  EXPECT_EQ(app.status(), "READY");
}
