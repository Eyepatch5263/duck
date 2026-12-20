#include <gtest/gtest.h>
#include "splitwise/Splitwise.hpp"

TEST(SplitwiseSample, StatusReady) {
  splitwise::Splitwise app;
  EXPECT_EQ(app.status(), "READY");
}
