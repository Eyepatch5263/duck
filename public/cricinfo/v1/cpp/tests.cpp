#include <gtest/gtest.h>
#include "cricinfo/Cricinfo.hpp"

TEST(CricinfoSample, StatusReady) {
  cricinfo::Cricinfo app;
  EXPECT_EQ(app.status(), "READY");
}
