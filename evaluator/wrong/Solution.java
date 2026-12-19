import java.util.*;

public class Solution implements Wallet {
    private static final class Account {
        long balance;
        final List<Long> changes = new ArrayList<>();

        void apply(long delta) {
            balance += delta;
            changes.add(delta);
        }
    }

    private final Map<String, Account> accounts = new HashMap<>();

    private Account require(String id) {
        var account = accounts.get(id);
        if (account == null) throw new Rejected(Error.UNKNOWN);
        return account;
    }

    public void create(String id) {
        if (accounts.putIfAbsent(id, new Account()) != null)
            throw new Rejected(Error.DUPLICATE);
    }

    private void validate(long amount) {
        if (amount <= 0) throw new Rejected(Error.INVALID_AMOUNT);
    }

    private void checkCredit(Account account, long amount) {
        if (account.balance > Long.MAX_VALUE - amount) throw new Rejected(Error.OVERFLOW);
    }

    public void deposit(String id, long amount) {
        validate(amount);
        var account = require(id);
        checkCredit(account, amount);
        account.apply(amount);
    }

    public void withdraw(String id, long amount) {
        validate(amount);
        var account = require(id);
        if (account.balance < amount) throw new Rejected(Error.OVERDRAFT);
        account.apply(-amount);
    }

    public void transfer(String from, String to, long amount) {
        validate(amount);
        var source = require(from);
        var target = require(to);
        if (source == target) throw new Rejected(Error.SAME_ACCOUNT);
        if (source.balance < amount) throw new Rejected(Error.OVERDRAFT);
        source.apply(-amount);
        checkCredit(target, amount); // Intentional bug: source already debited.
        target.apply(amount);
    }

    public long balance(String id) { return require(id).balance; }
    public List<Long> history(String id) { return List.copyOf(require(id).changes); }
}
