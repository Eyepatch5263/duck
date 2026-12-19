public class Example {
    public static void main(String[] args) {
        Wallet wallet = new Solution();
        wallet.create("A");
        wallet.deposit("A", 10);
        wallet.withdraw("A", 3);
        if (wallet.balance("A") != 7 || !wallet.history("A").equals(java.util.List.of(10L, -3L)))
            throw new AssertionError("Incorrect withdrawal");
    }
}
