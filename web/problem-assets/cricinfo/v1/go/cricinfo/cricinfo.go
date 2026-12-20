package cricinfo

import "errors"

type Cricinfo struct{}

func NewCricinfo() *Cricinfo {
	return &Cricinfo{}
}

func (s *Cricinfo) Status() string {
	return "READY"
}

func (s *Cricinfo) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
