import java.util.List;

public interface Wallet {
    enum Error { DUPLICATE, UNKNOWN, INVALID_AMOUNT, SAME_ACCOUNT, OVERDRAFT, OVERFLOW }

    final class Rejected extends RuntimeException {
        public final Error reason;
        public Rejected(Error reason) {
            super(reason.name());
            this.reason = reason;
        }
    }

    void create(String id);
    void deposit(String id, long amount);
    void withdraw(String id, long amount);
    void transfer(String from, String to, long amount);
    long balance(String id);
    List<Long> history(String id);
}
