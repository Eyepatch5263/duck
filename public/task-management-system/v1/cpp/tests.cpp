#include <gtest/gtest.h>
#include "taskmanagementsystem/TaskManagementSystem.hpp"

TEST(TaskManagementSystemSample, StatusReady) {
  taskmanagementsystem::TaskManagementSystem app;
  EXPECT_EQ(app.status(), "READY");
}
