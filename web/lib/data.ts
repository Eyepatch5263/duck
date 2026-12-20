export const languages = {
  java: "Java",
  cpp: "C++",
  typescript: "TypeScript",
  python: "Python",
  go: "Go",
};
export type Lang = keyof typeof languages;
export const files = {
  java: "Solution.java",
  cpp: "solution.hpp",
  typescript: "Solution.ts",
  python: "solution.py",
  go: "solution.go",
};
export const tests = {
  java: "javac *.java && java Example",
  cpp: "cmake -S . -B build && cmake --build build && ctest --test-dir build",
  typescript: "npx tsx --test",
  python: "python3 -m pytest -q",
  go: "go test",
};
export const catalog = [
  ["parking-lot", "Parking Lot", "Medium", "Allocation", "Assign vehicles across multi-level spots with concurrency safety.", "Design a multi-level parking lot supporting multiple vehicle types, spot allocation, real-time availability, and concurrent entry/exit gates."],
  ["tic-tac-toe", "Tic-Tac-Toe", "Easy", "Games", "Validate turns on a grid and detect wins or draws.", "Design a two-player Tic-Tac-Toe game validating moves, alternating turns, and detecting wins or draws."],
  ["vending-machine", "Vending Machine", "Medium", "State", "Select products, insert coins/notes, dispense items, and return change.", "Design a vending machine supporting product selection, coin/note insertion, inventory tracking, dispensing, and change return."],
  ["splitwise", "Splitwise", "Medium", "Transactions", "Split group expenses and settle balances between users.", "Design an expense-sharing service supporting groups, equal/exact/percentage splits, and balance settlement."],
  ["logging-framework", "Logging Framework", "Easy", "Infrastructure", "Route log messages by severity across configurable appenders.", "Design a logging framework supporting DEBUG/INFO/WARN/ERROR/FATAL levels, multiple appenders, and thread-safe formatting."],
  ["digital-wallet-service", "Digital Wallet Service", "Medium", "Transactions", "Manage accounts, currencies, transfers, and transaction statements.", "Design a digital wallet supporting user accounts, multi-currency transfers, transaction history, and concurrency safety."],
  ["movie-ticket-booking-system", "Movie Ticket Booking System", "Hard", "Allocation", "Reserve theater seats, handle showtimes, and confirm bookings.", "Design a movie ticket booking system supporting theaters, shows, seat types, concurrent bookings, and payments."],
  ["airline-management-system", "Airline Management System", "Hard", "Systems", "Manage flights, bookings, seats, and payments across routes.", "Design an airline management system supporting flight search, seat selection, passenger bookings, cancellations, and payment processing."],
  ["atm", "ATM System", "Easy", "State", "Authenticate cards and dispense cash with transactional safety.", "Design an ATM system supporting card/PIN authentication, balance inquiry, cash deposit, and cash withdrawal with dispenser tracking."],
  ["car-rental-system", "Car Rental System", "Medium", "Allocation", "Search available vehicles, reserve date ranges, and process returns.", "Design a car rental system supporting vehicle search, date-range reservations, modifications, cancellations, and payment processing."],
  ["chess-game", "Chess Game", "Hard", "Games", "Validate legal piece moves, turns, check, and checkmate.", "Design a two-player chess game enforcing piece movement rules, turn alternation, check, checkmate, and stalemate detection."],
  ["coffee-vending-machine", "Coffee Vending Machine", "Easy", "State", "Dispense beverages, track ingredients, and handle payments.", "Design a coffee vending machine supporting menu selection, ingredient inventory tracking, payment, and exact change."],
  ["concert-ticket-booking-system", "Concert Ticket Booking System", "Hard", "Allocation", "Reserve concert seats concurrently with waitlist and confirmation.", "Design a concert ticket booking system with concurrent seat reservation, waitlist notifications, and booking confirmation."],
  ["course-registration-system", "Course Registration System", "Medium", "Systems", "Enroll students within capacity limits and prerequisite rules.", "Design a university course registration system supporting course search, capacity enforcement, and student schedule tracking."],
  ["cricinfo", "Cricinfo", "Medium", "Infrastructure", "Stream ball-by-ball commentary, scorecards, and match state.", "Design a live cricket score service tracking matches, teams, players, overs, wickets, and ball-by-ball commentary."],
  ["elevator-system", "Elevator System", "Hard", "Systems", "Dispatch multiple elevators to minimize wait time and travel.", "Design an elevator controller managing multiple cars, floor requests, direction scheduling, and capacity limits."],
  ["food-delivery-service", "Food Delivery Service", "Hard", "Systems", "Coordinate restaurants, menus, orders, and delivery agents.", "Design a food delivery service supporting restaurant menus, order placement, driver assignment, and live order status."],
  ["hotel-management-system", "Hotel Management System", "Medium", "Allocation", "Manage room inventory, reservations, check-ins, and billing.", "Design a hotel management system supporting room types, date reservations, check-in/check-out, and payment settlement."],
  ["library-management-system", "Library Management System", "Easy", "Systems", "Catalog books, manage member loans, and enforce borrowing limits.", "Design a library management system supporting book search, member checkout/return, borrowing limits, and availability tracking."],
  ["linkedin", "LinkedIn", "Hard", "Social", "Connect professionals, publish posts, and match job postings.", "Design a professional networking platform supporting user profiles, connections, messaging, job postings, and notifications."],
  ["lru-cache", "LRU Cache", "Medium", "Infrastructure", "Evict least-recently-used keys in O(1) time with thread safety.", "Design a thread-safe LRU Cache supporting O(1) get(key) and put(key, value) with fixed capacity eviction."],
  ["music-streaming-service", "Music Streaming Service", "Medium", "Systems", "Stream tracks, manage playlists, and search artists and albums.", "Design a music streaming service supporting playlists, song/artist search, playback state, and recommendations."],
  ["online-auction-system", "Online Auction System", "Hard", "Transactions", "Accept concurrent bids, enforce increments, and close auctions.", "Design an online auction system supporting item listings, concurrent bidding, minimum bid validation, and auction settlement."],
  ["online-shopping-service", "Online Shopping Service", "Hard", "Transactions", "Manage carts, inventory reservations, orders, and payments.", "Design an online shopping service supporting product catalog, shopping cart, stock updates, order placement, and payments."],
  ["online-stock-brokerage-system", "Online Stock Brokerage", "Hard", "Transactions", "Place market/limit orders and settle portfolio balances.", "Design a stock brokerage system supporting user portfolios, buy/sell orders, balance checks, and trade execution."],
  ["pub-sub-system", "Pub-Sub System", "Medium", "Infrastructure", "Publish topic messages to subscribed consumers asynchronously.", "Design a publish-subscribe messaging system supporting topics, dynamic subscriptions, and fan-out message delivery."],
  ["restaurant-management-system", "Restaurant Management", "Medium", "Systems", "Manage table reservations, kitchen orders, staff, and billing.", "Design a restaurant management system supporting menu items, table reservations, order lifecycle, and bill settlement."],
  ["ride-sharing-service", "Ride Sharing Service", "Hard", "Systems", "Match riders with nearby drivers and track trip fares.", "Design a ride-sharing service supporting ride requests, driver matching, trip lifecycle, and fare calculation."],
  ["snake-and-ladder", "Snake and Ladder", "Easy", "Games", "Simulate board jumps, dice rolls, and multi-player turns.", "Design a Snake and Ladder game supporting configurable snakes/ladders, dice rolls, multi-player turns, and win detection."],
  ["social-networking-service", "Social Networking Service", "Medium", "Social", "Manage friends, posts, feeds, comments, and notifications.", "Design a social networking service supporting user profiles, friend requests, posts, likes/comments, and newsfeed."],
  ["stack-overflow", "Stack Overflow", "Medium", "Social", "Post questions, answers, votes, tags, and reputation scores.", "Design a Q&A platform supporting questions, answers, comments, up/down voting, tag search, and user reputation."],
  ["task-management-system", "Task Management System", "Easy", "Systems", "Create, assign, prioritize, and filter tasks by status.", "Design a task management system supporting task creation, priority updates, assignments, status transitions, and filtering."],
  ["traffic-signal", "Traffic Signal Control System", "Easy", "State", "Cycle signal phases safely and handle emergency overrides.", "Design a traffic signal controller managing intersection roads, configurable phase durations, and emergency overrides."],
].map(([id, title, level, tag, summary, spec]) => ({
  id,
  title,
  level,
  tag,
  summary,
  spec,
}));
const problemIds = new Set(catalog.map((item) => item.id));
export function isProblem(id: string | null | undefined): id is string {
  return Boolean(id && problemIds.has(id));
}
export type Repo = {
  repo: string;
  installation: string;
  fullname: string;
  branch: string;
  lang: Lang;
  github: string;
};
export type Run = {
  id: string;
  sha: string;
  lang: Lang;
  status: string;
  created: string;
  details: string;
  repo: string;
  problem: string;
  version: string;
  branch: string;
};
export const blocked = "Runner not configured";
