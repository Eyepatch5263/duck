#include <gtest/gtest.h>
#include "ridesharingservice/RideSharingService.hpp"

TEST(RideSharingServiceSample, StatusReady) {
  ridesharingservice::RideSharingService app;
  EXPECT_EQ(app.status(), "READY");
}
