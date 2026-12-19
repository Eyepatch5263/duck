package wallet

import (
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
)

func TestWallet(t *testing.T) {
	files, err := filepath.Glob("cases/*.txt")
	if err != nil || len(files) == 0 {
		t.Fatal("missing cases")
	}
	for _, file := range files {
		t.Run(strings.TrimSuffix(filepath.Base(file), ".txt"), func(t *testing.T) {
			data, err := os.ReadFile(file)
			if err != nil {
				t.Fatal(err)
			}
			var w Wallet = New()
			for _, line := range strings.Split(strings.TrimSpace(string(data)), "\n") {
				f := strings.Fields(line)
				id := f[1]
				result := "OK"
				var err error
				var n int64
				if len(f) > 3 {
					n, err = strconv.ParseInt(f[len(f)-2], 10, 64)
					if err != nil {
						t.Fatal(err)
					}
				}
				switch f[0] {
				case "create":
					err = w.Create(id)
				case "deposit":
					err = w.Deposit(id, n)
				case "withdraw":
					err = w.Withdraw(id, n)
				case "transfer":
					err = w.Transfer(id, f[2], n)
				case "balance":
					var b int64
					b, err = w.Balance(id)
					result = fmt.Sprint(b)
				case "history":
					var h []int64
					h, err = w.History(id)
					result = strings.ReplaceAll(fmt.Sprint(h), " ", ",")
				default:
					t.Fatal(line)
				}
				if err != nil {
					result = err.Error()
				}
				if result != f[len(f)-1] {
					t.Fatalf("%s got %s", line, result)
				}
			}
		})
	}
}
