#include <gtest/gtest.h>
#include "courseregistrationsystem/CourseRegistrationSystem.hpp"

TEST(CourseRegistrationSystemSample, StatusReady) {
  courseregistrationsystem::CourseRegistrationSystem app;
  EXPECT_EQ(app.status(), "READY");
}
