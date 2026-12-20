export const languages = {
  java: "Java",
  cpp: "C++",
  javascript: "JavaScript",
  python: "Python",
  go: "Go",
};
export type Lang = keyof typeof languages;
export const files = {
  java: "Solution.java",
  cpp: "solution.hpp",
  javascript: "Solution.js",
  python: "solution.py",
  go: "solution.go",
};
export const tests = {
  java: "javac *.java && java Example",
  cpp: "cmake -S . -B build && cmake --build build && ctest --test-dir build",
  javascript: "node --test",
  python: "python3 -m pytest -q",
  go: "go test",
};
export const catalog = [
  [
    "wallet",
    "Digital Wallet",
    "Medium",
    "Transactions",
    "Move money between accounts without losing a cent.",
    "Create accounts, track balances and keep ordered histories. Reject invalid operations atomically.",
  ],
  [
    "parking",
    "Parking Lot",
    "Medium",
    "Allocation",
    "Assign vehicles to the nearest compatible bay.",
    "Initialize numbered spots for bikes, cars and trucks. park(plate,type) assigns the lowest free spot of that type and returns a unique ticket. Reject duplicate active plates and full sections. leave(ticket) frees exactly one spot and rejects reused tickets. available(type) returns the free count. Two cars competing for spot 1 must receive different spots.",
  ],
  [
    "tic",
    "Tic-Tac-Toe",
    "Easy",
    "Games",
    "Validate turns and detect a winning line.",
    "Start an empty 3×3 board with X to move. play(row,col) uses zero-based coordinates and returns the next player, winner or draw. A line of three wins before a full-board draw. Reject occupied or out-of-range squares without switching turns. Reject moves after the game ends. reset() starts a fresh board.",
  ],
  [
    "vending",
    "Vending Machine",
    "Medium",
    "Transactions",
    "Dispense stock and make exact change.",
    "Load price and inventory by SKU and a cash reserve in units of 1, 5 and 10. insert(coin) adds credit. buy(sku) uses reserve and inserted coins to return exact change with fewest coins. Reject missing stock, insufficient credit or unavailable change without mutation. cancel() returns the deposited coins.",
  ],
  [
    "split",
    "Splitwise",
    "Medium",
    "Transactions",
    "Divide expenses without rounding drift.",
    "add(id,payer,amount,members) divides positive integer cents equally over distinct registered members. Assign leftover cents by ascending member ID. Reject reused IDs or empty groups. net(user) returns paid minus owed. A 5-cent expense shared by A and B charges 3 and 2. Net balances must sum to zero.",
  ],
  [
    "logging",
    "Logging Framework",
    "Easy",
    "Infrastructure",
    "Route records by minimum severity.",
    "register(name,level,sink) adds a unique named sink for DEBUG, INFO, WARN or ERROR in increasing order. log(level,text) delivers once to each qualifying sink in registration order. Collect failed sink names and continue delivery. remove(name) removes only that sink. Reject duplicate registrations and unknown levels.",
  ],
  [
    "rate",
    "Rate Limiter",
    "Medium",
    "Infrastructure",
    "Enforce independent sliding windows.",
    "Configure positive limit L and duration W in milliseconds. allow(key,t) accepts at most L calls in (t−W,t] per key. Count accepted calls only. Use nondecreasing supplied timestamps and reject backward time. With L=1 and W=10, calls at 0, 9 and 10 return true, false and true.",
  ],
  [
    "database",
    "In-Memory Database",
    "Hard",
    "Infrastructure",
    "Support nested transactions over key-value data.",
    "Implement get, set, delete, begin, commit and rollback for string keys and values. Missing keys return null. Reads see current writes. Commit merges the innermost changes into its parent. Rolling back an outer transaction discards its committed children. Reject commit or rollback without an open transaction.",
  ],
  [
    "movies",
    "Movie Ticket Booking",
    "Hard",
    "Allocation",
    "Reserve seats with expiring holds.",
    "hold(show,seats,user,t) reserves distinct available seats as a group for five minutes. At expiry they are free. confirm(token,user,t) converts an active hold to a booking and cancel releases an active hold. Reject foreign tokens and overlapping holds without partial reservations. Times are nondecreasing seconds.",
  ],
  [
    "scheduler",
    "Job Scheduler",
    "Hard",
    "Infrastructure",
    "Return due jobs in a stable order.",
    "schedule(id,due,priority) adds a unique pending ID. cancel(id) removes a pending job. poll(now,k) removes at most k due jobs by earliest time, then highest priority, then insertion order. Reject negative k, duplicate pending IDs and unknown cancellations. A future job stays pending even when capacity is available.",
  ],
].map(([id, title, level, tag, summary, spec]) => ({
  id,
  title,
  level,
  tag,
  summary,
  spec,
}));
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
