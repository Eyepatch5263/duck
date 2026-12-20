#include <gtest/gtest.h>
#include "librarymanagementsystem/LibraryManagementSystem.hpp"

TEST(LibraryManagementSystemSample, StatusReady) {
  librarymanagementsystem::LibraryManagementSystem app;
  EXPECT_EQ(app.status(), "READY");
}
