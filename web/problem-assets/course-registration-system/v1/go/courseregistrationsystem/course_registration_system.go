package courseregistrationsystem

import "errors"

type CourseRegistrationSystem struct{}

func NewCourseRegistrationSystem() *CourseRegistrationSystem {
	return &CourseRegistrationSystem{}
}

func (s *CourseRegistrationSystem) Status() string {
	return "READY"
}

func (s *CourseRegistrationSystem) Execute(command string, args ...string) (string, error) {
	return "", errors.New("implement Execute")
}
