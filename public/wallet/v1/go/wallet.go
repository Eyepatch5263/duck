package wallet

type Wallet interface {
	Create(string) error
	Deposit(string, int64) error
	Withdraw(string, int64) error
	Transfer(string, string, int64) error
	Balance(string) (int64, error)
	History(string) ([]int64, error)
}

var _ Wallet = New()
