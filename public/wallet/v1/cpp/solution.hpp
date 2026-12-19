#pragma once
#include "wallet.hpp"
struct Solution : Wallet {
    void create(Id id) override { throw std::logic_error("TODO"); }
    void deposit(Id id, Money amount) override { throw std::logic_error("TODO"); }
    void withdraw(Id id, Money amount) override { throw std::logic_error("TODO"); }
    void transfer(Id from, Id to, Money amount) override { throw std::logic_error("TODO"); }
    Money balance(Id id) override { throw std::logic_error("TODO"); }
    std::vector<Money> history(Id id) override { throw std::logic_error("TODO"); }
};
