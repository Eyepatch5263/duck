#include <gtest/gtest.h>
#include "onlinestockbrokeragesystem/OnlineStockBrokerageSystem.hpp"

TEST(OnlineStockBrokerageSystemSample, StatusReady) {
  onlinestockbrokeragesystem::OnlineStockBrokerageSystem app;
  EXPECT_EQ(app.status(), "READY");
}
