package linkedin

import "errors"

type Linkedin struct{}

func NewLinkedin() *Linkedin {
	return &Linkedin{}
}

func (s *Linkedin) Status() string {
	return "READY"
}

func (s *Linkedin) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
