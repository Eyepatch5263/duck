#include <gtest/gtest.h>
#include "stackoverflow/StackOverflow.hpp"

TEST(StackOverflowSample, StatusReady) {
  stackoverflow::StackOverflow app;
  EXPECT_EQ(app.status(), "READY");
}
