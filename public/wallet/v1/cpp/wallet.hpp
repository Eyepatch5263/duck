#pragma once
#include <cstdint>
#include <stdexcept>
#include <string>
#include <vector>

using Money = std::int64_t;
using Id = const std::string&;
struct Rejected : std::runtime_error { using std::runtime_error::runtime_error; };

struct Wallet {
    virtual ~Wallet() = default;
    virtual void create(Id id) = 0;
    virtual void deposit(Id id, Money amount) = 0;
    virtual void withdraw(Id id, Money amount) = 0;
    virtual void transfer(Id from, Id to, Money amount) = 0;
    virtual Money balance(Id id) = 0;
    virtual std::vector<Money> history(Id id) = 0;
};
