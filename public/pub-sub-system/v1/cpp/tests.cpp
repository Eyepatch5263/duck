#include <gtest/gtest.h>
#include "pubsubsystem/PubSubSystem.hpp"

TEST(PubSubSystemSample, StatusReady) {
  pubsubsystem::PubSubSystem app;
  EXPECT_EQ(app.status(), "READY");
}
