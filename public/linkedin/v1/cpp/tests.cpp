#include <gtest/gtest.h>
#include "linkedin/Linkedin.hpp"

TEST(LinkedinSample, StatusReady) {
  linkedin::Linkedin app;
  EXPECT_EQ(app.status(), "READY");
}
