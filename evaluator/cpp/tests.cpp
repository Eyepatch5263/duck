#include <algorithm>
#include "solution.hpp"
#include <gtest/gtest.h>
#include <filesystem>
#include <fstream>
#include <sstream>

class Scenario : public testing::TestWithParam<std::string> {};

static std::vector<std::string> scenarios() {
    std::vector<std::string> files;
    for (auto& entry : std::filesystem::directory_iterator("cases"))
        files.push_back(entry.path().string());
    std::sort(files.begin(), files.end());
    return files;
}

TEST_P(Scenario, Replay) {
    Solution w;
    std::ifstream input(GetParam());
    ASSERT_TRUE(input);
    for (std::string line; std::getline(input, line); ) {
        std::istringstream stream(line);
        std::string op, id, to, expected, actual = "OK";
        stream >> op >> id;
        if (op == "transfer") stream >> to;
        Money amount = 0;
        if (op == "deposit" || op == "withdraw" || op == "transfer") stream >> amount;
        ASSERT_TRUE(stream >> expected);
        try {
            if (op == "create") w.create(id);
            else if (op == "deposit") w.deposit(id, amount);
            else if (op == "withdraw") w.withdraw(id, amount);
            else if (op == "transfer") w.transfer(id, to, amount);
            else if (op == "balance") actual = std::to_string(w.balance(id));
            else if (op == "history") {
                actual = "[";
                for (auto n : w.history(id)) {
                    if (actual.size() > 1) actual += ",";
                    actual += std::to_string(n);
                }
                actual += "]";
            } else FAIL() << op;
        } catch (const Rejected& e) { actual = e.what(); }
        EXPECT_EQ(expected, actual) << line;
    }
}

INSTANTIATE_TEST_SUITE_P(Wallet, Scenario, testing::ValuesIn(scenarios()),
    [](const testing::TestParamInfo<std::string>& info) {
        return std::filesystem::path(info.param).stem().string();
    });
