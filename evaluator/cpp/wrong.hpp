#pragma once
#include "wallet.hpp"
#include <map>
#include <limits>

class Solution : public Wallet {
    struct Account {
        Money balance = 0;
        std::vector<Money> changes;
        void apply(Money n) {
            balance += n;
            changes.push_back(n);
        }
    };
    std::map<std::string, Account> accounts;

    Account& require(Id id) {
        if (!accounts.count(id)) throw Rejected("UNKNOWN");
        return accounts.at(id);
    }

    void move(Id from, Id to, Money amount) {
        if (amount <= 0) throw Rejected("INVALID_AMOUNT");
        auto a = from.empty() ? nullptr : &require(from);
        auto b = to.empty() ? nullptr : &require(to);
        if (a == b) throw Rejected("SAME_ACCOUNT");
        if (a && a->balance < amount) throw Rejected("OVERDRAFT");
        if (a) a->apply(-amount);
        if (b && b->balance > std::numeric_limits<Money>::max() - amount) throw Rejected("OVERFLOW");
        if (b) b->apply(amount);
    }
public:
    void create(Id id) override {
        if (!accounts.try_emplace(id).second) throw Rejected("DUPLICATE");
    }
    void deposit(Id id, Money amount) override { move("", id, amount); }
    void withdraw(Id id, Money amount) override { move(id, "", amount); }
    void transfer(Id from, Id to, Money amount) override { move(from, to, amount); }
    Money balance(Id id) override { return require(id).balance; }
    std::vector<Money> history(Id id) override { return require(id).changes; }
};
