#pragma once
#include <stdexcept>
#include <string>
#include <vector>

namespace stackoverflow {

class StackOverflow {
public:
  StackOverflow() = default;

  std::string status() const {
    return "READY";
  }

  std::string execute(const std::string& command, const std::vector<std::string>& args = {}) {
    (void)command;
    (void)args;
    throw std::logic_error("Implement execute()");
  }
};

}  // namespace stackoverflow
