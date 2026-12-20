from courseregistrationsystem.course_registration_system import CourseRegistrationSystem


def test_sample_status() -> None:
    app = CourseRegistrationSystem()
    assert app.status() == "READY"
