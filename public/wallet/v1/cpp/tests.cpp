#include "solution.hpp"
#include <gtest/gtest.h>

TEST(Example, Movement) {
    Solution w;
    w.create("A");
    w.deposit("A", 10);
    w.withdraw("A", 3);
    EXPECT_EQ(w.balance("A"), 7);
    EXPECT_EQ(w.history("A"), (std::vector<Money>{10, -3}));
}
