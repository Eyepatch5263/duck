package loggingframework

import "errors"

type LoggingFramework struct{}

func NewLoggingFramework() *LoggingFramework {
	return &LoggingFramework{}
}

func (s *LoggingFramework) Status() string {
	return "READY"
}

func (s *LoggingFramework) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
