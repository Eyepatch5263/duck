from restaurantmanagementsystem.restaurant_management_system import RestaurantManagementSystem


def test_sample_status() -> None:
    app = RestaurantManagementSystem()
    assert app.status() == "READY"
