#include <atomic>
#include <chrono>
#include <cstdint>
#include <fstream>
#include <functional>
#include <iomanip>
#include <iostream>
#include <map>
#include <mutex>
#include <random>
#include <set>
#include <sstream>
#include <stdexcept>
#include <string>
#include <thread>
#include <vector>
#include "parkinglot/ParkingLot.hpp"

using parkinglot::ParkingLot;
using parkinglot::VehicleType;

struct CaseResult {
  std::string layer;
  std::string name;
  bool passed;
  double seconds;
  std::string message;
};

static std::vector<CaseResult> RESULTS;

static void runCase(const std::string& layer, const std::string& name, std::function<void()> fn) {
  auto t0 = std::chrono::steady_clock::now();
  try {
    fn();
    double sec = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
    RESULTS.push_back({layer, name, true, sec, ""});
  } catch (const std::exception& ex) {
    double sec = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
    RESULTS.push_back({layer, name, false, sec, ex.what()});
  } catch (...) {
    double sec = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
    RESULTS.push_back({layer, name, false, sec, "Unknown exception"});
  }
}

static void require(bool cond, const std::string& msg) {
  if (!cond) throw std::runtime_error(msg);
}

static void testSetupAndAvailability() {
  ParkingLot lot;
  lot.addFloor(1, 5, 10, 2);
  lot.addFloor(2, 3, 5, 1);
  require(lot.available(VehicleType::MOTORCYCLE) == 8, "Initial MOTORCYCLE count");
  require(lot.available(VehicleType::CAR) == 15, "Initial CAR count");
  require(lot.available(VehicleType::TRUCK) == 3, "Initial TRUCK count");
}

static void testMultiFloorAllocationAndRelease() {
  ParkingLot lot;
  lot.addFloor(1, 1, 2, 1);
  lot.addFloor(2, 1, 1, 0);
  auto t1 = lot.park("CAR-1", VehicleType::CAR);
  auto t2 = lot.park("CAR-2", VehicleType::CAR);
  auto t3 = lot.park("CAR-3", VehicleType::CAR);
  require(!t1.empty() && t1 != t2 && t2 != t3 && t1 != t3, "Tickets must be unique");
  require(lot.available(VehicleType::CAR) == 0, "All CAR spots should be occupied");
  require(lot.unpark(t2), "Unpark valid ticket should return true");
  require(lot.available(VehicleType::CAR) == 1, "1 CAR spot should be available after unpark");
}

static void testDuplicateAndInvalidInputs() {
  ParkingLot lot;
  lot.addFloor(1, 2, 2, 2);
  auto t1 = lot.park("DUP-100", VehicleType::CAR);
  require(!t1.empty(), "First park should succeed");

  bool dupRejected = false;
  try { lot.park("DUP-100", VehicleType::CAR); } catch (const std::exception&) { dupRejected = true; }
  require(dupRejected, "Duplicate active license plate must be rejected");

  bool badPlate = false;
  try { lot.park("", VehicleType::CAR); } catch (const std::exception&) { badPlate = true; }
  require(badPlate, "Empty license plate must be rejected");

  bool badUnpark = false;
  try { if (!lot.unpark("UNKNOWN-999")) badUnpark = true; } catch (const std::exception&) { badUnpark = true; }
  require(badUnpark, "Unknown ticket unpark must fail or return false");
}

static void testFullCapacityAndRepark() {
  ParkingLot lot;
  lot.addFloor(1, 0, 0, 1);
  auto t1 = lot.park("TRK-1", VehicleType::TRUCK);
  bool overflow = false;
  try { lot.park("TRK-2", VehicleType::TRUCK); } catch (const std::exception&) { overflow = true; }
  require(overflow, "Parking in full lot must throw");
  require(lot.unpark(t1), "Unpark TRK-1 must succeed");
  require(lot.available(VehicleType::TRUCK) == 1, "Spot freed");
  auto t2 = lot.park("TRK-1", VehicleType::TRUCK);
  require(!t2.empty(), "Re-park must succeed");
}

static void testPropertyInvariants() {
  std::mt19937 rng(42);
  ParkingLot lot;
  lot.addFloor(1, 6, 9, 3);
  lot.addFloor(2, 6, 9, 3);
  std::map<VehicleType, int> cap{{VehicleType::MOTORCYCLE, 12}, {VehicleType::CAR, 18}, {VehicleType::TRUCK, 6}};
  std::map<VehicleType, int> occ{{VehicleType::MOTORCYCLE, 0}, {VehicleType::CAR, 0}, {VehicleType::TRUCK, 0}};
  std::map<std::string, VehicleType> activeTickets;
  std::map<std::string, std::string> plateToTicket;
  VehicleType types[3] = {VehicleType::MOTORCYCLE, VehicleType::CAR, VehicleType::TRUCK};

  for (int step = 0; step < 500; ++step) {
    bool doPark = activeTickets.empty() || (rng() % 10) < 6;
    if (doPark) {
      VehicleType vt = types[rng() % 3];
      std::string plate = "P-" + std::to_string(rng() % 45);
      bool shouldFail = plateToTicket.count(plate) > 0 || occ[vt] >= cap[vt];
      if (shouldFail) {
        bool failed = false;
        try { lot.park(plate, vt); } catch (const std::exception&) { failed = true; }
        require(failed, "Expected park to fail at step " + std::to_string(step));
      } else {
        auto ticket = lot.park(plate, vt);
        require(!ticket.empty() && activeTickets.count(ticket) == 0, "Unique ticket required");
        activeTickets[ticket] = vt;
        plateToTicket[plate] = ticket;
        occ[vt]++;
      }
    } else {
      auto it = activeTickets.begin();
      std::advance(it, rng() % activeTickets.size());
      std::string ticket = it->first;
      VehicleType vt = it->second;
      activeTickets.erase(it);
      for (auto pit = plateToTicket.begin(); pit != plateToTicket.end();) {
        if (pit->second == ticket) pit = plateToTicket.erase(pit);
        else ++pit;
      }
      require(lot.unpark(ticket), "Unpark active ticket must return true");
      occ[vt]--;
    }
    for (VehicleType vt : types) {
      require(lot.available(vt) == cap[vt] - occ[vt], "Invariant occupied+available==cap");
    }
  }
}

static void testConcurrency() {
  ParkingLot lot;
  lot.addFloor(1, 20, 50, 10);
  lot.addFloor(2, 20, 50, 10);
  std::mutex mtx;
  std::set<std::string> issued;
  std::vector<std::string> errors;
  std::atomic<int> seq{0};
  std::vector<std::thread> workers;

  for (int t = 0; t < 8; ++t) {
    workers.emplace_back([&, t]() {
      try {
        std::vector<std::string> local;
        for (int i = 0; i < 200; ++i) {
          std::string plate = "T" + std::to_string(t) + "-" + std::to_string(++seq);
          try {
            auto ticket = lot.park(plate, VehicleType::CAR);
            {
              std::lock_guard<std::mutex> g(mtx);
              if (!issued.insert(ticket).second) errors.push_back("Duplicate ticket: " + ticket);
            }
            local.push_back(ticket);
          } catch (const std::exception&) {}
          if (!local.empty() && i % 2 == 0) {
            auto tk = local.back();
            local.pop_back();
            lot.unpark(tk);
            std::lock_guard<std::mutex> g(mtx);
            issued.erase(tk);
          }
        }
        for (const auto& tk : local) {
          lot.unpark(tk);
          std::lock_guard<std::mutex> g(mtx);
          issued.erase(tk);
        }
      } catch (const std::exception& ex) {
        std::lock_guard<std::mutex> g(mtx);
        errors.push_back(ex.what());
      }
    });
  }
  for (auto& w : workers) w.join();
  require(errors.empty(), errors.empty() ? "" : errors[0]);
  require(lot.available(VehicleType::CAR) == 100, "All CAR spots must be restored");
}

static void testComplexityScale() {
  ParkingLot lot;
  for (int f = 1; f <= 10; ++f) lot.addFloor(f, 500, 500, 500);
  std::vector<std::string> tickets;
  tickets.reserve(5000);
  auto t0 = std::chrono::steady_clock::now();
  for (int i = 0; i < 5000; ++i) tickets.push_back(lot.park("SCALE-" + std::to_string(i), VehicleType::CAR));
  for (int i = 0; i < 5000; ++i) lot.unpark(tickets[i]);
  for (int i = 0; i < 5000; ++i) (void)lot.available(VehicleType::CAR);
  auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now() - t0).count();
  require(ms <= 2500, "15k ops exceeded 2500ms budget");
  require(lot.available(VehicleType::CAR) == 5000, "Scale test availability check");
}

static void testArchitecture() {
  require(std::is_enum_v<VehicleType>, "VehicleType must be an enum");
  require(std::is_class_v<ParkingLot>, "ParkingLot must be a class");
}

static std::string esc(const std::string& s) {
  std::string o;
  for (char c : s) {
    if (c == '&') o += "&amp;";
    else if (c == '<') o += "&lt;";
    else if (c == '>') o += "&gt;";
    else if (c == '"') o += "&quot;";
    else o += c;
  }
  return o;
}

int main(int argc, char** argv) {
  std::string out = argc > 1 ? argv[1] : "results.xml";
  runCase("functional", "setup_and_availability", testSetupAndAvailability);
  runCase("functional", "multi_floor_allocation_and_release", testMultiFloorAllocationAndRelease);
  runCase("functional", "duplicate_and_invalid_inputs", testDuplicateAndInvalidInputs);
  runCase("functional", "full_capacity_and_repark", testFullCapacityAndRepark);
  runCase("property", "invariant_replay_500_steps", testPropertyInvariants);
  runCase("concurrency", "parallel_8_threads_1600_ops", testConcurrency);
  runCase("complexity", "scale_15k_ops_under_2500ms", testComplexityScale);
  runCase("architecture", "oop_contract_and_enum", testArchitecture);

  int fails = 0;
  for (const auto& r : RESULTS) if (!r.passed) fails++;
  std::ofstream f(out);
  f << "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
  f << "<testsuite name=\"parking-lot\" tests=\"" << RESULTS.size() << "\" failures=\"" << fails << "\">\n";
  for (const auto& r : RESULTS) {
    f << "  <testcase classname=\"" << esc(r.layer) << "\" name=\"" << esc(r.name)
      << "\" time=\"" << std::fixed << std::setprecision(4) << r.seconds << "\"";
    if (r.passed) f << "/>\n";
    else f << ">\n    <failure message=\"" << esc(r.message) << "\"/>\n  </testcase>\n";
  }
  f << "</testsuite>\n";
  return 0;
}
