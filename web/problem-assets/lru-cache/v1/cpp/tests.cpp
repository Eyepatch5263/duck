#include <gtest/gtest.h>
#include "lrucache/LRUCache.hpp"

TEST(LRUCacheSample, StatusReady) {
  lrucache::LRUCache app;
  EXPECT_EQ(app.status(), "READY");
}
