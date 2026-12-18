
import re

from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction

from rest_framework import serializers

from .models import CustomerProfile



import re

from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError

from rest_framework import serializers

from .models import CustomerProfile


class CustomerRegisterSerializer(serializers.Serializer):

    full_name = serializers.CharField(max_length=150)

    username = serializers.CharField(
        min_length=3,
        max_length=20
    )

    email = serializers.EmailField()

    password = serializers.CharField(
        write_only=True
    )

    confirm_password = serializers.CharField(
        write_only=True
    )

    terms_accepted = serializers.BooleanField()

    def validate_full_name(self, value):

        value = " ".join(value.strip().split())

        if len(value) < 2:
            raise serializers.ValidationError(
                "Enter your full name."
            )

        return value

    def validate_username(self, value):

        value = value.strip()

        if not re.fullmatch(r"[A-Za-z0-9_.-]+", value):
            raise serializers.ValidationError(
                "Invalid username format."
            )

        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError(
                "Username already exists."
            )

        return value

    def validate_email(self, value):

        value = value.strip().lower()

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "Email already registered."
            )

        return value

    def validate_password(self, value):

        try:
            validate_password(value)
        except DjangoValidationError as error:
            raise serializers.ValidationError(error.messages)

        return value

    def validate_terms_accepted(self, value):

        if not value:
            raise serializers.ValidationError(
                "You must accept the terms."
            )

        return value

    def validate(self, attrs):

        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({
                "confirm_password": "Passwords do not match."
            })

        return attrs

    def create(self, validated_data):

        full_name = validated_data["full_name"]
        first_name, *remaining = full_name.split(" ", 1)

        last_name = remaining[0] if remaining else ""

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=first_name,
            last_name=last_name,
            is_active=False
        )

        CustomerProfile.objects.create(
            user=user,
            full_name=full_name,
            terms_accepted=True
        )

        return user


class VerifyEmailOTPSerializer(serializers.Serializer):

    challenge_id = serializers.UUIDField()

    otp = serializers.RegexField(
        regex=r"^[0-9]{6}$",
        error_messages={
            "invalid": "Enter a valid six-digit OTP."
        }
    )


class ResendEmailOTPSerializer(serializers.Serializer):

    challenge_id = serializers.UUIDField()



class CustomerLoginSerializer(serializers.Serializer):

    email = serializers.EmailField(required=True)

    password = serializers.CharField(
        write_only=True,
        required=True
    )



from django.contrib.auth import get_user_model
from django.db import transaction

from rest_framework import serializers

from .models import CustomerProfile


User = get_user_model()


class CustomerProfileSerializer(serializers.ModelSerializer):

    username = serializers.CharField(
        source="user.username",
        required=False
    )

    email = serializers.EmailField(
        source="user.email",
        read_only=True
    )

    profile_image = serializers.ImageField(
        required=False,
        allow_null=True
    )

    class Meta:

        model = CustomerProfile

        fields = [
            "id",
            "full_name",
            "username",
            "email",
            "profile_image",
            "terms_accepted",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "email",
            "terms_accepted",
            "created_at",
        ]

    # Full name validation
    def validate_full_name(self, value):

        value = value.strip()

        if len(value) < 2:
            raise serializers.ValidationError(
                "Full name must contain at least 2 characters."
            )

        if len(value) > 150:
            raise serializers.ValidationError(
                "Full name cannot exceed 150 characters."
            )

        return value

    # Username validation
    def validate_username(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Username cannot be empty."
            )

        username_field = User._meta.get_field("username")

        if len(value) > username_field.max_length:
            raise serializers.ValidationError(
                f"Username cannot exceed {username_field.max_length} characters."
            )

        # Apply the User model's username validators
        username_field.run_validators(value)

        current_user = self.instance.user

        # Check whether username already exists
        username_exists = User.objects.filter(
            username__iexact=value
        ).exclude(
            pk=current_user.pk
        ).exists()

        if username_exists:
            raise serializers.ValidationError(
                "This username is already taken."
            )

        return value

    # Profile image validation
    def validate_profile_image(self, value):

        if value is None:
            return value

        # Maximum image size: 5 MB
        max_size = 5 * 1024 * 1024

        if value.size > max_size:
            raise serializers.ValidationError(
                "Profile image must be smaller than 5 MB."
            )

        return value

    # Custom update method
    @transaction.atomic
    def update(self, instance, validated_data):

        user_data = validated_data.pop("user", {})

        # Update username
        if "username" in user_data:

            instance.user.username = user_data["username"]

            instance.user.save(
                update_fields=["username"]
            )

        # Update CustomerProfile fields
        for attr, value in validated_data.items():

            setattr(instance, attr, value)

        instance.save()

        return instance





from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError

from rest_framework import serializers


class ForgotPasswordSerializer(serializers.Serializer):

    email = serializers.EmailField()


class ResetPasswordSerializer(serializers.Serializer):

    new_password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    confirm_password = serializers.CharField(
        write_only=True
    )

    def validate(self, attrs):

        if attrs["new_password"] != attrs["confirm_password"]:

            raise serializers.ValidationError({
                "confirm_password": "Passwords do not match."
            })

        user = self.context.get("user")

        try:

            validate_password(
                attrs["new_password"],
                user=user
            )

        except DjangoValidationError as error:

            raise serializers.ValidationError({
                "new_password": error.messages
            })

        return attrs



class UpdateVerificationEmailSerializer(serializers.Serializer):

    challenge_id = serializers.CharField()

    email = serializers.EmailField()

    def validate_email(self, value):
        return value.strip().lower()
