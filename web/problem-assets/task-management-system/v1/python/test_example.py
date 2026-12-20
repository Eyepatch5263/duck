from taskmanagementsystem.task_management_system import TaskManagementSystem


def test_sample_status() -> None:
    app = TaskManagementSystem()
    assert app.status() == "READY"
