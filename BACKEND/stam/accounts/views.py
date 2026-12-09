
import time
import secrets
import hmac

from django.conf import settings
from django.core import signing

from rest_framework.decorators import (
    api_view,
    permission_classes,
    authentication_classes,
)
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .authentication import AdminTokenAuthentication



from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db import IntegrityError, transaction

from rest_framework.authtoken.models import Token
from .serializers import (
    CustomerRegisterSerializer,
    CustomerLoginSerializer,
    CustomerProfileSerializer
)

from .models import CustomerProfile



@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def admin_login(request):

    email = request.data.get("email", "").strip().lower()
    password = request.data.get("password", "")

    if not email or not password:
        return Response(
            {"success": False, "message": "Email and password are required"},
            status=status.HTTP_400_BAD_REQUEST
        )

    email_valid = hmac.compare_digest(
        email,
        settings.STAM_ADMIN_EMAIL.strip().lower()
    )

    password_valid = hmac.compare_digest(
        password,
        settings.STAM_ADMIN_PASSWORD
    )

    if not (email_valid and password_valid):
        return Response(
            {
                "success": False,
                "message": "Invalid admin email or password"
            },
            status=status.HTTP_401_UNAUTHORIZED
        )

    # Generate signed admin token
    payload = {
        "email": settings.STAM_ADMIN_EMAIL,
        "exp": int(time.time()) + (60 * 60 * 12),
        "jti": secrets.token_hex(16)
    }

    token = signing.dumps(
        payload,
        key=settings.SECRET_KEY,
        salt="stam-admin-auth"
    )

    return Response(
        {
            "success": True,
            "message": "Admin login successful",
            "token": token,
            "admin": {
                "email": settings.STAM_ADMIN_EMAIL,
                "role": "Administrator"
            }
        },
        status=status.HTTP_200_OK
    )


@api_view(["GET"])
@authentication_classes([AdminTokenAuthentication])
@permission_classes([IsAuthenticated])
def admin_profile(request):

    return Response({
        "success": True,
        "admin": {
            "email": request.user.email,
            "role": "Administrator"
        }
    })





#USER AUTH


# CUSTOMER REGISTRATION
@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def customer_register(request):

    serializer = CustomerRegisterSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        with transaction.atomic():

            user = serializer.save()

            token, created = Token.objects.get_or_create(
                user=user
            )

        return Response(
            {
                "success": True,
                "message": "Account created successfully.",
                "token": token.key,
                "user": {
                    "id": user.id,
                    "full_name": user.customer_profile.full_name,
                    "username": user.username,
                    "email": user.email
                }
            },
            status=status.HTTP_201_CREATED
        )

    except IntegrityError:
        return Response(
            {
                "success": False,
                "message": "Username or email is already registered."
            },
            status=status.HTTP_400_BAD_REQUEST
        )


# CUSTOMER LOGIN
@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def customer_login(request):

    serializer = CustomerLoginSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    email = serializer.validated_data["email"].strip()
    password = serializer.validated_data["password"]

    try:
        user_record = User.objects.get(email__iexact=email)
    except User.DoesNotExist:
        return Response(
            {
                "success": False,
                "message": "Invalid email or password."
            },
            status=status.HTTP_401_UNAUTHORIZED
        )

    user = authenticate(
        request,
        username=user_record.username,
        password=password
    )

    if user is None or not user.is_active:
        return Response(
            {
                "success": False,
                "message": "Invalid email or password."
            },
            status=status.HTTP_401_UNAUTHORIZED
        )

    # Customer login must not be used by admin accounts
    if user.is_staff or user.is_superuser:
        return Response(
            {
                "success": False,
                "message": "Please use the administrator login."
            },
            status=status.HTTP_403_FORBIDDEN
        )

    token, created = Token.objects.get_or_create(user=user)

    profile = CustomerProfile.objects.filter(user=user).first()

    return Response(
        {
            "success": True,
            "message": "Login successful.",
            "token": token.key,
            "user": {
                "id": user.id,
                "full_name": (
                    profile.full_name if profile else user.get_full_name()
                ),
                "username": user.username,
                "email": user.email
            }
        },
        status=status.HTTP_200_OK
    )


# CUSTOMER LOGOUT
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def customer_logout(request):

    request.auth.delete()

    return Response(
        {
            "success": True,
            "message": "Logged out successfully."
        },
        status=status.HTTP_200_OK
    )


# CUSTOMER PROFILE
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def customer_profile(request):

    if request.user.is_staff or request.user.is_superuser:
        return Response(
            {"success": False, "message": "Customer access only."},
            status=status.HTTP_403_FORBIDDEN
        )

    profile, created = CustomerProfile.objects.get_or_create(
        user=request.user,
        defaults={
            "full_name": request.user.get_full_name() or request.user.username
        }
    )

    serializer = CustomerProfileSerializer(profile)

    return Response(
        {
            "success": True,
            "user": serializer.data
        },
        status=status.HTTP_200_OK
    )




