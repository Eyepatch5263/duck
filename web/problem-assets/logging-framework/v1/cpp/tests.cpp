#include <gtest/gtest.h>
#include "loggingframework/LoggingFramework.hpp"

TEST(LoggingFrameworkSample, StatusReady) {
  loggingframework::LoggingFramework app;
  EXPECT_EQ(app.status(), "READY");
}
