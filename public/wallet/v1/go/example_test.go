package wallet

import "testing"

func TestExample(t *testing.T) {
	w := New()
	if w.Create("A") != nil || w.Deposit("A", 10) != nil || w.Withdraw("A", 3) != nil {
		t.Fatal("unexpected rejection")
	}
	if b, err := w.Balance("A"); err != nil || b != 7 {
		t.Fatal(b, err)
	}
}
