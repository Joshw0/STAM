from django.urls import path
from . import views

urlpatterns = [
    path("admin/login/", views.admin_login, name="admin-login"),
    path("admin/profile/", views.admin_profile, name="admin-profile"),

     # Customer authentication
    path(
        "register/",
        views.customer_register,
        name="customer-register"
    ),

    path(
        "login/",
        views.customer_login,
        name="customer-login"
    ),

    path(
        "logout/",
        views.customer_logout,
        name="customer-logout"
    ),

    path(
        "profile/",
        views.customer_profile,
        name="customer-profile"
    ),

]