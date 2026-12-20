#pragma once
#include <stdexcept>
#include <string>
#include <vector>

namespace onlinestockbrokeragesystem {

class OnlineStockBrokerageSystem {
public:
  OnlineStockBrokerageSystem() = default;

  std::string status() const {
    return "READY";
  }

  std::string execute(const std::string& command, const std::vector<std::string>& args = {}) {
    (void)command;
    (void)args;
    throw std::logic_error("Implement execute()");
  }
};

}  // namespace onlinestockbrokeragesystem
