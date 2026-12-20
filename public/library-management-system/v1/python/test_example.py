from librarymanagementsystem.library_management_system import LibraryManagementSystem


def test_sample_status() -> None:
    app = LibraryManagementSystem()
    assert app.status() == "READY"
