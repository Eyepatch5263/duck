package wallet

import (
	"errors"
	"math"
	"slices"
)

type account struct {
	balance int64
	history []int64
}
type Solution map[string]*account

func New() *Solution { return &Solution{} }
func (w Solution) Create(id string) error {
	if w[id] != nil {
		return errors.New("DUPLICATE")
	}
	w[id] = &account{}
	return nil
}
func (w Solution) Balance(id string) (int64, error) {
	if w[id] == nil {
		return 0, errors.New("UNKNOWN")
	}
	return w[id].balance, nil
}
func (w Solution) History(id string) ([]int64, error) {
	if w[id] == nil {
		return nil, errors.New("UNKNOWN")
	}
	return slices.Clone(w[id].history), nil
}
func (w Solution) Deposit(id string, n int64) error    { return w.move("", id, n) }
func (w Solution) Withdraw(id string, n int64) error   { return w.move(id, "", n) }
func (w Solution) Transfer(a, b string, n int64) error { return w.move(a, b, n) }
func (a *account) apply(n int64)                       { a.balance += n; a.history = append(a.history, n) }
func (w Solution) move(from, to string, n int64) error {
	if n <= 0 {
		return errors.New("INVALID_AMOUNT")
	}
	a, b := w[from], w[to]
	if from != "" && a == nil || to != "" && b == nil {
		return errors.New("UNKNOWN")
	}
	if a == b {
		return errors.New("SAME_ACCOUNT")
	}
	if a != nil && a.balance < n {
		return errors.New("OVERDRAFT")
	}
	if b != nil && b.balance > math.MaxInt64-n {
		return errors.New("OVERFLOW")
	}
	if a != nil {
		a.apply(-n)
	}
	if b != nil {
		b.apply(n)
	}
	return nil
}
