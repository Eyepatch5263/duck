#include <gtest/gtest.h>
#include "movieticketbookingsystem/MovieTicketBookingSystem.hpp"

TEST(MovieTicketBookingSystemSample, StatusReady) {
  movieticketbookingsystem::MovieTicketBookingSystem app;
  EXPECT_EQ(app.status(), "READY");
}
