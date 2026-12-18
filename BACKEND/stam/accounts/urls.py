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
        "verify-email/",
        views.verify_email_otp,
        name="verify-email"
    ),

    path(
        "resend-email-otp/",
        views.resend_email_otp,
        name="resend-email-otp"
    ),

    path(
        "login/",
        views.customer_login,
        name="customer-login"
    ),

    path(
    "forgot-password/",
    views.forgot_password,
    name="forgot-password"
),

path(
    "reset-password/<uidb64>/<token>/",
    views.reset_password,
    name="reset-password"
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

path(
    "change-password/",
    views.customer_change_password,
    name="customer-change-password"
),

path(
    "update-verification-email/",
    views.update_verification_email,
    name="update-verification-email"
),

]