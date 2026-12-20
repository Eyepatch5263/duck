#include <gtest/gtest.h>
#include "socialnetworkingservice/SocialNetworkingService.hpp"

TEST(SocialNetworkingServiceSample, StatusReady) {
  socialnetworkingservice::SocialNetworkingService app;
  EXPECT_EQ(app.status(), "READY");
}
