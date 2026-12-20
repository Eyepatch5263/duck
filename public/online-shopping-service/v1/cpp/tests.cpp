#include <gtest/gtest.h>
#include "onlineshoppingservice/OnlineShoppingService.hpp"

TEST(OnlineShoppingServiceSample, StatusReady) {
  onlineshoppingservice::OnlineShoppingService app;
  EXPECT_EQ(app.status(), "READY");
}
