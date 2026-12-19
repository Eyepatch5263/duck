package wallet

type Solution struct{}

func New() *Solution                                   { return &Solution{} }
func (*Solution) Create(string) error                  { panic("TODO") }
func (*Solution) Deposit(string, int64) error          { panic("TODO") }
func (*Solution) Withdraw(string, int64) error         { panic("TODO") }
func (*Solution) Transfer(string, string, int64) error { panic("TODO") }
func (*Solution) Balance(string) (int64, error)        { panic("TODO") }
func (*Solution) History(string) ([]int64, error)      { panic("TODO") }
