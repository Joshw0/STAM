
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


class CustomerProfileSerializer(serializers.ModelSerializer):

    username = serializers.CharField(
        source="user.username",
        read_only=True
    )

    email = serializers.EmailField(
        source="user.email",
        read_only=True
    )

    class Meta:
        model = CustomerProfile
        fields = [
            "id",
            "full_name",
            "username",
            "email",
            "terms_accepted",
            "created_at"
        ]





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
