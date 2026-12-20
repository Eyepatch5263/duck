package taskmanagementsystem

import "errors"

type TaskManagementSystem struct{}

func NewTaskManagementSystem() *TaskManagementSystem {
	return &TaskManagementSystem{}
}

func (s *TaskManagementSystem) Status() string {
	return "READY"
}

func (s *TaskManagementSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
