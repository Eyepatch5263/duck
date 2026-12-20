package librarymanagementsystem

import "errors"

type LibraryManagementSystem struct{}

func NewLibraryManagementSystem() *LibraryManagementSystem {
	return &LibraryManagementSystem{}
}

func (s *LibraryManagementSystem) Status() string {
	return "READY"
}

func (s *LibraryManagementSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
