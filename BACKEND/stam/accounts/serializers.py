
import re

from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction

from rest_framework import serializers

from .models import CustomerProfile


class CustomerRegisterSerializer(serializers.Serializer):

    full_name = serializers.CharField(
        max_length=150,
        required=True
    )

    username = serializers.CharField(
        min_length=3,
        max_length=20,
        required=True
    )

    email = serializers.EmailField(required=True)

    password = serializers.CharField(
        write_only=True,
        required=True
    )

    confirm_password = serializers.CharField(
        write_only=True,
        required=True
    )

    terms_accepted = serializers.BooleanField(required=True)

    def validate_full_name(self, value):

        value = " ".join(value.strip().split())

        if len(value) < 2:
            raise serializers.ValidationError(
                "Please enter your full name."
            )

        if not re.fullmatch(r"[\w .'-]+", value, flags=re.UNICODE):
            raise serializers.ValidationError(
                "Full name contains invalid characters."
            )

        return value

    def validate_username(self, value):

        value = value.strip()

        if not re.fullmatch(r"[A-Za-z0-9_.-]+", value):
            raise serializers.ValidationError(
                "Username can contain letters, numbers, dots, underscores and hyphens."
            )

        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError(
                "This username is already taken."
            )

        return value

    def validate_email(self, value):

        value = value.strip().lower()

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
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
                "You must accept the Terms of Service and Privacy Policy."
            )

        return value

    def validate(self, attrs):

        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({
                "confirm_password": "Passwords do not match."
            })

        return attrs

    @transaction.atomic
    def create(self, validated_data):

        validated_data.pop("confirm_password")

        full_name = validated_data.pop("full_name")
        password = validated_data.pop("password")
        terms_accepted = validated_data.pop("terms_accepted")

        name_parts = full_name.split(" ", 1)

        first_name = name_parts[0]
        last_name = name_parts[1] if len(name_parts) > 1 else ""

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=password,
            first_name=first_name,
            last_name=last_name
        )

        CustomerProfile.objects.create(
            user=user,
            full_name=full_name,
            terms_accepted=terms_accepted
        )

        return user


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
