
import secrets

from datetime import timedelta

from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.core.mail import send_mail
from django.utils import timezone

from accounts.models import EmailVerificationOTP


OTP_VALIDITY_SECONDS = 105
OTP_RESEND_COOLDOWN_SECONDS = 30
OTP_MAX_RESENDS = 5
OTP_RESEND_WINDOW_MINUTES = 15


def generate_otp():

    return f"{secrets.randbelow(1_000_000):06d}"


def send_verification_email(user, otp):

    subject = "Verify your STAM email address"

    message = f"""
Hello {user.first_name or user.username},

Welcome to STAM!

Your email verification code is:

{otp}

This code expires in 1 minute and 45 seconds.

If you did not create this account, please ignore this email.

STAM Digital Marketplace
"""

    html_message = f"""
    <div style="
        background:#151218;
        padding:35px;
        font-family:Arial,sans-serif;
        color:#ffffff;
    ">
        <div style="
            max-width:480px;
            margin:auto;
            background:#211e27;
            padding:30px;
            border-radius:12px;
            text-align:center;
            border:1px solid #494454;
        ">
            <h2 style="color:#b5a0e9;">STAM</h2>

            <h2>Verify Your Email</h2>

            <p style="color:#cbc3d7;">
                Hello {user.first_name or user.username},
                welcome to STAM!
            </p>

            <p style="color:#cbc3d7;">
                Use the verification code below:
            </p>

            <div style="
                background:#37333d;
                padding:18px;
                border-radius:8px;
                margin:25px 0;
                font-size:30px;
                letter-spacing:10px;
                font-weight:bold;
            ">
                {otp}
            </div>

            <p style="color:#cbc3d7;">
                This code expires in 1 minute and 45 seconds.
            </p>

            <p style="color:#958ea0;font-size:12px;">
                Never share this code with anyone.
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
        fail_silently=False
    )


def create_verification_otp(user):

    otp = generate_otp()

    now = timezone.now()

    challenge, created = EmailVerificationOTP.objects.update_or_create(
        user=user,
        defaults={
            "otp_hash": make_password(otp),
            "expires_at": now + timedelta(
                seconds=OTP_VALIDITY_SECONDS
            ),
            "last_sent_at": now,
            "attempts": 0,
            "resend_count": 0,
            "resend_window_started_at": now,
            "locked_until": None,
        }
    )

    send_verification_email(user, otp)

    return challenge



def resend_verification_otp(challenge, force=False):

    now = timezone.now()

    if challenge.locked_until and now < challenge.locked_until:
        raise ValueError(
            "Too many verification attempts. Try again later."
        )

    # Normal resend must respect the cooldown.
    # Email correction can bypass only this cooldown.
    if not force and (
        now - challenge.last_sent_at
    ).total_seconds() < OTP_RESEND_COOLDOWN_SECONDS:

        raise ValueError(
            "Please wait before requesting another OTP."
        )

    window_expired = (
        now - challenge.resend_window_started_at
    ) > timedelta(minutes=OTP_RESEND_WINDOW_MINUTES)

    if window_expired:
        challenge.resend_count = 0
        challenge.resend_window_started_at = now

    if challenge.resend_count >= OTP_MAX_RESENDS:
        raise ValueError(
            "Maximum resend limit reached. Try again later."
        )

    otp = generate_otp()

    challenge.otp_hash = make_password(otp)

    challenge.expires_at = now + timedelta(
        seconds=OTP_VALIDITY_SECONDS
    )

    challenge.last_sent_at = now
    challenge.attempts = 0
    challenge.locked_until = None
    challenge.resend_count += 1

    challenge.save()

    send_verification_email(challenge.user, otp)

    return challenge

