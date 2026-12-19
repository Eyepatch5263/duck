import java.nio.file.*;
import java.util.*;
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;

class WalletTest {
    record State(long balance, List<Long> history) {}

    private Map<String, State> snapshot(Wallet wallet, Set<String> ids) {
        var result = new TreeMap<String, State>();
        for (String id : ids)
            result.put(id, new State(wallet.balance(id), List.copyOf(wallet.history(id))));
        return result;
    }

    private String execute(Wallet wallet, String[] args) {
        String id = args[1];
        try {
            switch (args[0]) {
                case "create" -> wallet.create(id);
                case "deposit" -> wallet.deposit(id, Long.parseLong(args[2]));
                case "withdraw" -> wallet.withdraw(id, Long.parseLong(args[2]));
                case "transfer" -> wallet.transfer(id, args[2], Long.parseLong(args[3]));
                case "balance" -> { return Long.toString(wallet.balance(id)); }
                case "history" -> { return wallet.history(id).toString().replace(" ", ""); }
                default -> throw new IllegalArgumentException(args[0]);
            }
            return "OK";
        } catch (Wallet.Rejected rejected) {
            return rejected.reason.name();
        }
    }

    private void replay(List<String> steps) throws Exception {
        Wallet wallet = (Wallet) Class.forName("Solution").getConstructor().newInstance();
        var ids = new TreeSet<String>();
        for (String step : steps) {
            var args = step.split(" ");
            String expected = args[args.length - 1];
            boolean rejection = expected.matches("[A-Z_]+") && !expected.equals("OK");
            try {
                var before = rejection ? snapshot(wallet, ids) : null;
                assertEquals(expected, execute(wallet, args), step);
                if (rejection) assertEquals(before, snapshot(wallet, ids), step);
                if (args[0].equals("create") && !rejection) ids.add(args[1]);
            } catch (RuntimeException e) {
                fail(step, e);
            }
        }
    }

    @TestFactory
    List<DynamicTest> scenarios() throws Exception {
        var cases = new LinkedHashMap<String, List<String>>();
        List<String> steps = null;
        for (String line : Files.readAllLines(Path.of("evaluator/v1.cases"))) {
            if (line.matches("\\[\\w+\\]")) {
                steps = new ArrayList<>();
                if (cases.put(line, steps) != null) throw new IllegalStateException(line);
            } else {
                steps.add(line);
            }
        }
        return cases.entrySet().stream().map(entry ->
            DynamicTest.dynamicTest(entry.getKey(), () -> {
                try {
                    replay(entry.getValue());
                } catch (AssertionError e) {
                    Files.writeString(Path.of("failed.txt"), entry.getKey() + "\n",
                        StandardOpenOption.CREATE, StandardOpenOption.APPEND);
                    throw e;
                }
            })).toList();
    }
}
