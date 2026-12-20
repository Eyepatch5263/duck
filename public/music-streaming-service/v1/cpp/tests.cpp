#include <gtest/gtest.h>
#include "musicstreamingservice/MusicStreamingService.hpp"

TEST(MusicStreamingServiceSample, StatusReady) {
  musicstreamingservice::MusicStreamingService app;
  EXPECT_EQ(app.status(), "READY");
}
