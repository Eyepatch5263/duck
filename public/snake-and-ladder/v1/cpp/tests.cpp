#include <gtest/gtest.h>
#include "snakeandladdergame/SnakeAndLadderGame.hpp"

TEST(SnakeAndLadderGameSample, StatusReady) {
  snakeandladdergame::SnakeAndLadderGame app;
  EXPECT_EQ(app.status(), "READY");
}
