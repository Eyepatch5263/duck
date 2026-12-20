#include <gtest/gtest.h>
#include "concertticketbookingsystem/ConcertTicketBookingSystem.hpp"

TEST(ConcertTicketBookingSystemSample, StatusReady) {
  concertticketbookingsystem::ConcertTicketBookingSystem app;
  EXPECT_EQ(app.status(), "READY");
}
