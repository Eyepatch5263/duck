#include <gtest/gtest.h>
#include "chessgame/ChessGame.hpp"

TEST(ChessGameSample, StatusReady) {
  chessgame::ChessGame app;
  EXPECT_EQ(app.status(), "READY");
}
