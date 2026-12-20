#include <gtest/gtest.h>
#include "tictactoe/TicTacToe.hpp"

TEST(TicTacToeSample, StatusReady) {
  tictactoe::TicTacToe app;
  EXPECT_EQ(app.status(), "READY");
}
