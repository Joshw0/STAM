
from urllib.parse import quote

from django.conf import settings
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode


class CustomerPasswordResetTokenGenerator(
    PasswordResetTokenGenerator
):
    pass


password_reset_token = CustomerPasswordResetTokenGenerator()


def generate_password_reset_link(user):

    uid = urlsafe_base64_encode(
        force_bytes(user.pk)
    )

    token = password_reset_token.make_token(user)

    reset_url = (
        f"{settings.FRONTEND_URL}"
        f"/reset-password/{uid}/{token}"
    )

    return reset_url


def send_customer_password_reset_email(user):

    reset_url = generate_password_reset_link(user)

    subject = "Reset Your STAM Account Password"

    message = f"""
Hello {user.first_name or user.username},

We received a request to reset your STAM account password.

Open the link below to create a new password:

{reset_url}

This link expires in 30 minutes and can only be used once.

If you did not request this password reset,
you can safely ignore this email.

STAM Digital Marketplace
"""

    html_message = f"""
    <div style="
        background:#15121b;
        padding:30px;
        font-family:Arial,sans-serif;
        color:#e7e0ed;
    ">
        <div style="
            max-width:480px;
            margin:auto;
            padding:30px;
            background:#1d1a23;
            border:1px solid #494454;
            border-radius:12px;
            text-align:center;
        ">
            <h2 style="color:#b5a0e9;">STAM</h2>

            <h2>Reset Your Password</h2>

            <p style="color:#cbc3d7;">
                Hello {user.first_name or user.username},
            </p>

            <p style="color:#cbc3d7;">
                We received a request to reset your
                STAM account password.
            </p>

            <a href="{reset_url}"
               style="
                display:inline-block;
                padding:14px 28px;
                margin:20px 0;
                background:#665396;
                color:white;
                text-decoration:none;
                border-radius:7px;
                font-weight:bold;
            ">
                Reset Password
            </a>

            <p style="color:#cbc3d7;font-size:13px;">
                This link expires in 30 minutes.
            </p>

            <p style="color:#958ea0;font-size:12px;">
                If you didn't request this, ignore this email.
            </p>

            <p style="
                color:#958ea0;
                font-size:11px;
                word-break:break-all;
            ">
                {reset_url}
            </p>
        </div>
    </div>
    """

    return send_mail(
        subject=subject,
        message=message,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        html_message=html_message,
        fail_silently=False,
    )
