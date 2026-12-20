#pragma once
#include <stdexcept>
#include <string>
#include <vector>

namespace taskmanagementsystem {

class TaskManagementSystem {
public:
  TaskManagementSystem() = default;

  std::string status() const {
    return "READY";
  }

  std::string execute(const std::string& command, const std::vector<std::string>& args = {}) {
    (void)command;
    (void)args;
    throw std::logic_error("Implement execute()");
  }
};

}  // namespace taskmanagementsystem
