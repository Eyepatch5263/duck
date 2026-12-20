#include <gtest/gtest.h>
#include "trafficsignalsystem/TrafficSignalSystem.hpp"

TEST(TrafficSignalSystemSample, StatusReady) {
  trafficsignalsystem::TrafficSignalSystem app;
  EXPECT_EQ(app.status(), "READY");
}
