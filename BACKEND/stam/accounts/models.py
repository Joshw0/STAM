
from django.db import models
from django.contrib.auth.models import User
import uuid




class CustomerProfile(models.Model):

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="customer_profile"
    )

    full_name = models.CharField(max_length=150)

    profile_image = models.ImageField(
        upload_to="customer_profiles/",
        null=True,
        blank=True
    )


    terms_accepted = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.user.username



class EmailVerificationOTP(models.Model):

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="email_verification"
    )

    challenge_id = models.UUIDField(
        default=uuid.uuid4,
        unique=True,
        editable=False
    )

    otp_hash = models.CharField(max_length=256)

    created_at = models.DateTimeField(auto_now_add=True)

    expires_at = models.DateTimeField()

    last_sent_at = models.DateTimeField()

    attempts = models.PositiveSmallIntegerField(default=0)

    resend_count = models.PositiveSmallIntegerField(default=0)

    resend_window_started_at = models.DateTimeField()

    locked_until = models.DateTimeField(null=True, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=["challenge_id"]),
            models.Index(fields=["expires_at"]),
        ]

    def __str__(self):
        return f"Email verification for {self.user.email}"


