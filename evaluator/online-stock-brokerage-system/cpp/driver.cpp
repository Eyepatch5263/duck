#include <chrono>
#include <fstream>
#include <functional>
#include <iomanip>
#include <random>
#include <stdexcept>
#include <string>
#include <thread>
#include <vector>
#include "onlinestockbrokeragesystem/OnlineStockBrokerageSystem.hpp"

struct CaseResult { std::string layer, name; bool passed; double sec; std::string msg; };
static std::vector<CaseResult> RESULTS;

static void runCase(const std::string& layer, const std::string& name, std::function<void()> fn) {
  auto t0 = std::chrono::steady_clock::now();
  try { fn(); RESULTS.push_back({layer, name, true, std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(), ""}); }
  catch (const std::exception& ex) { RESULTS.push_back({layer, name, false, std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count(), ex.what()}); }
}

int main(int argc, char** argv) {
  std::string out = argc > 1 ? argv[1] : "results.xml";
  runCase("functional", "initialization_and_status", []() {
    onlinestockbrokeragesystem::OnlineStockBrokerageSystem app;
    if (app.status() != "READY") throw std::runtime_error("Expected READY");
  });
  runCase("functional", "invalid_command_handling", []() {
    onlinestockbrokeragesystem::OnlineStockBrokerageSystem app;
    bool rejected = false;
    try { app.execute("__INVALID__"); } catch (const std::exception&) { rejected = true; }
    if (!rejected) throw std::runtime_error("Unknown command should throw");
  });
  runCase("property", "deterministic_seed_200_checks", []() {
    std::mt19937 rng(42);
    onlinestockbrokeragesystem::OnlineStockBrokerageSystem app;
    for (int i = 0; i < 200; ++i) { (void)rng(); if (app.status() != "READY") throw std::runtime_error("Status invariant failed"); }
  });
  runCase("concurrency", "parallel_8_threads", []() {
    onlinestockbrokeragesystem::OnlineStockBrokerageSystem app;
    std::vector<std::thread> ts;
    for (int t = 0; t < 8; ++t) ts.emplace_back([&]() { for (int i = 0; i < 100; ++i) if (app.status() != "READY") throw std::runtime_error("Race"); });
    for (auto& th : ts) th.join();
  });
  runCase("complexity", "scale_10k_calls_under_2000ms", []() {
    onlinestockbrokeragesystem::OnlineStockBrokerageSystem app;
    auto t0 = std::chrono::steady_clock::now();
    for (int i = 0; i < 10000; ++i) (void)app.status();
    if (std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now() - t0).count() > 2000) throw std::runtime_error("Exceeded 2000ms");
  });
  runCase("architecture", "oop_package_contract", []() {
    if (!std::is_class_v<onlinestockbrokeragesystem::OnlineStockBrokerageSystem>) throw std::runtime_error("Missing class");
  });
  int fails = 0; for (auto& r : RESULTS) if (!r.passed) fails++;
  std::ofstream f(out);
  f << "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<testsuite name=\"online-stock-brokerage-system\" tests=\"" << RESULTS.size() << "\" failures=\"" << fails << "\">\n";
  for (auto& r : RESULTS) {
    f << "  <testcase classname=\"" << r.layer << "\" name=\"" << r.name << "\" time=\"" << std::fixed << std::setprecision(4) << r.sec << "\"";
    if (r.passed) f << "/>\n";
    else f << "><failure message=\"" << r.msg << "\"/></testcase>\n";
  }
  f << "</testsuite>\n";
  return 0;
}
