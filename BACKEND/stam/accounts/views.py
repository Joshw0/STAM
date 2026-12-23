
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
    VerifyEmailOTPSerializer,
    ResendEmailOTPSerializer,
    CustomerLoginSerializer,
    CustomerProfileSerializer,
    UpdateVerificationEmailSerializer
)

from .models import CustomerProfile,EmailVerificationOTP

from datetime import timedelta

from django.contrib.auth.hashers import check_password
from django.utils import timezone
from rest_framework.decorators import throttle_classes
from rest_framework.throttling import ScopedRateThrottle

from .utils.email_otp import (
    create_verification_otp,
    resend_verification_otp
)

from accounts.utils.account_moderation import (
    get_customer_suspension_message
)


from accounts.permissions import IsCustomerAccountAllowed




@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def admin_login(request):

    email = request.data.get("email", "").strip().lower()
    password = request.data.get("password", "")
    remember_me = request.data.get("remember_me", False)

    if not email or not password:
        return Response(
            {
                "success": False,
                "message": "Email and password are required"
            },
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

    # Token expiry
    if remember_me is True or str(remember_me).lower() == "true":
        expiry_seconds = 60 * 60 * 24 * 7  # 7 days
    else:
        expiry_seconds = 60 * 60 * 24  # 24 hours

    payload = {
        "email": settings.STAM_ADMIN_EMAIL.strip().lower(),
        "exp": int(time.time()) + expiry_seconds,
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
            "expires_in": expiry_seconds,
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
@throttle_classes([ScopedRateThrottle])
@authentication_classes([])
@permission_classes([AllowAny])
def customer_register(request):

    serializer = CustomerRegisterSerializer(
        data=request.data
    )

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

            challenge = create_verification_otp(user)

        return Response(
            {
                "success": True,
                "message": "Verification OTP sent to your email.",
                "challenge_id": str(challenge.challenge_id),
                "email": user.email
            },
            status=status.HTTP_201_CREATED
        )

    except Exception:
        return Response(
            {
                "success": False,
                "message": (
                    "Unable to send verification email. "
                    "Please try again."
                )
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )

customer_register.throttle_scope = "register"   


# VERIFY EMAIL OTP
@api_view(["POST"])
@authentication_classes([])
@throttle_classes([ScopedRateThrottle])
@permission_classes([AllowAny])
def verify_email_otp(request):

    serializer = VerifyEmailOTPSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    challenge_id = serializer.validated_data["challenge_id"]
    otp = serializer.validated_data["otp"]

    with transaction.atomic():

        try:

            challenge = (
                EmailVerificationOTP.objects
                .select_for_update()
                .select_related("user")
                .get(challenge_id=challenge_id)
            )

        except EmailVerificationOTP.DoesNotExist:

            return Response(
                {
                    "success": False,
                    "message": "Invalid verification request."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        user = challenge.user
        now = timezone.now()

        if user.is_active:

            return Response(
                {
                    "success": False,
                    "message": "Email is already verified."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if challenge.locked_until and now < challenge.locked_until:

            return Response(
                {
                    "success": False,
                    "message": "Too many attempts. Try again later."
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )

        if now >= challenge.expires_at:

            return Response(
                {
                    "success": False,
                    "message": "OTP has expired. Request a new OTP."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if not check_password(otp, challenge.otp_hash):

            challenge.attempts += 1

            if challenge.attempts >= 5:

                challenge.locked_until = now + timedelta(minutes=15)

            challenge.save(
                update_fields=["attempts", "locked_until"]
            )

            return Response(
                {
                    "success": False,
                    "message": "Invalid verification code."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # ACTIVATE ACCOUNT
        user.is_active = True
        user.save(update_fields=["is_active"])

        # GENERATE TOKEN ONLY AFTER VERIFICATION
        token, created = Token.objects.get_or_create(
            user=user
        )

        profile = user.customer_profile

        # Remove OTP after successful verification
        challenge.delete()

        return Response(
            {
                "success": True,
                "message": "Email verified successfully.",
                "token": token.key,
                "user": {
                    "id": user.id,
                    "full_name": profile.full_name,
                    "username": user.username,
                    "email": user.email
                }
            },
            status=status.HTTP_200_OK
        )

verify_email_otp.throttle_scope = "verify_email"


# RESEND OTP
@api_view(["POST"])
@throttle_classes([ScopedRateThrottle])
@authentication_classes([])
@permission_classes([AllowAny])
def resend_email_otp(request):

    resend_email_otp.throttle_scope = "resend_email"
    serializer = ResendEmailOTPSerializer(
        data=request.data
    )

    if not serializer.is_valid():
        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    challenge_id = serializer.validated_data["challenge_id"]

    try:

        challenge = EmailVerificationOTP.objects.select_related(
            "user"
        ).get(challenge_id=challenge_id)

    except EmailVerificationOTP.DoesNotExist:

        return Response(
            {
                "success": False,
                "message": "Invalid verification request."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    if challenge.user.is_active:

        return Response(
            {
                "success": False,
                "message": "Email is already verified."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    try:

        with transaction.atomic():

            challenge = (
                EmailVerificationOTP.objects
                .select_for_update()
                .select_related("user")
                .get(pk=challenge.pk)
            )

            challenge = resend_verification_otp(challenge)

        return Response(
            {
                "success": True,
                "message": "A new OTP has been sent.",
                "expires_in": 105,
                "email": challenge.user.email
            },
            status=status.HTTP_200_OK
        )

    except ValueError as error:

        return Response(
            {
                "success": False,
                "message": str(error)
            },
            status=status.HTTP_429_TOO_MANY_REQUESTS
        )

    except Exception:

        return Response(
            {
                "success": False,
                "message": "Unable to send OTP. Please try again."
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )

resend_email_otp.throttle_scope = "resend_email"




@api_view(["POST"])
@authentication_classes([])
@throttle_classes([ScopedRateThrottle])
@permission_classes([AllowAny])
def update_verification_email(request):

    serializer = UpdateVerificationEmailSerializer(
        data=request.data
    )

    if not serializer.is_valid():
        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    challenge_id = serializer.validated_data["challenge_id"]
    new_email = serializer.validated_data["email"]

    try:

        with transaction.atomic():

            try:
                challenge = (
                    EmailVerificationOTP.objects
                    .select_for_update()
                    .select_related("user")
                    .get(challenge_id=challenge_id)
                )

            except EmailVerificationOTP.DoesNotExist:

                return Response(
                    {
                        "success": False,
                        "message": "Invalid verification request."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            user = challenge.user

            if user.is_active:

                return Response(
                    {
                        "success": False,
                        "message": "Email is already verified."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            if user.email.lower() == new_email.lower():

                return Response(
                    {
                        "success": False,
                        "message": "This is already your registered email."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            email_exists = User.objects.filter(
                email__iexact=new_email
            ).exclude(
                pk=user.pk
            ).exists()

            if email_exists:

                return Response(
                    {
                        "success": False,
                        "message": "This email is already registered."
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Update the pending user's email
            user.email = new_email
            user.save(update_fields=["email"])

            # Generate and send a fresh OTP
            challenge = resend_verification_otp(
                challenge,
                force=True
            )

        return Response(
            {
                "success": True,
                "message": "Email updated successfully. A new OTP has been sent.",
                "email": user.email,
                "expires_in": 105,
                "resend_cooldown": 30
            },
            status=status.HTTP_200_OK
        )

    except ValueError as error:

        return Response(
            {
                "success": False,
                "message": str(error)
            },
            status=status.HTTP_429_TOO_MANY_REQUESTS
        )

    except Exception as error:

        print("UPDATE VERIFICATION EMAIL ERROR:", str(error))

        return Response(
            {
                "success": False,
                "message": "Unable to update email. Please try again."
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )


update_verification_email.throttle_scope = "update_verification_email"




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

    email = serializer.validated_data["email"].strip().lower()
    password = serializer.validated_data["password"]

    # 1. Find customer account
    user_record = User.objects.filter(
        email__iexact=email,
        is_staff=False,
        is_superuser=False
    ).select_related(
        "admin_account_state"
    ).first()

    if not user_record:
        return Response(
            {
                "success": False,
                "message": "Invalid email or password."
            },
            status=status.HTTP_401_UNAUTHORIZED
        )

    # 2. Check whether account is deactivated
    suspension = get_customer_suspension_message(user_record)

    if suspension:
        return Response(
            suspension,
            status=status.HTTP_403_FORBIDDEN
        )

    # 3. Check email verification
    if not user_record.is_active:
        return Response(
            {
                "success": False,
                "code": "EMAIL_NOT_VERIFIED",
                "message": "Please verify your email before logging in."
            },
            status=status.HTTP_403_FORBIDDEN
        )

    # 4. Authenticate customer password
    user = authenticate(
        request,
        username=user_record.username,
        password=password
    )

    if user is None:
        return Response(
            {
                "success": False,
                "message": "Invalid email or password."
            },
            status=status.HTTP_401_UNAUTHORIZED
        )

    # 5. Generate or retrieve authentication token
    token, created = Token.objects.get_or_create(user=user)

    # 6. Get customer profile
    profile = getattr(user, "customer_profile", None)

    return Response(
        {
            "success": True,
            "message": "Login successful.",
            "token": token.key,
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "full_name": (
                    profile.full_name if profile else user.get_full_name()
                )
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




@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated,IsCustomerAccountAllowed])
def customer_profile(request):

    user = request.user

    # Customer-only access
    if user.is_staff or user.is_superuser:
        return Response(
            {
                "success": False,
                "message": "Customer access only."
            },
            status=status.HTTP_403_FORBIDDEN
        )

    profile, created = CustomerProfile.objects.get_or_create(
        user=user,
        defaults={
            "full_name": user.get_full_name() or user.username
        }
    )

    # GET: Fetch profile
    if request.method == "GET":

        serializer = CustomerProfileSerializer(profile)

        return Response(
            {
                "success": True,
                "user": serializer.data
            },
            status=status.HTTP_200_OK
        )

    # PATCH: Update profile
    serializer = CustomerProfileSerializer(
        profile,
        data=request.data,
        partial=True
    )

    if serializer.is_valid():

        serializer.save()

        return Response(
            {
                "success": True,
                "message": "Profile updated successfully.",
                "user": serializer.data
            },
            status=status.HTTP_200_OK
        )

    return Response(
        {
            "success": False,
            "errors": serializer.errors
        },
        status=status.HTTP_400_BAD_REQUEST
    )


from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework.authtoken.models import Token
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def customer_change_password(request):

    user = request.user

    # Customer-only access
    if user.is_staff or user.is_superuser:
        return Response(
            {
                "success": False,
                "message": "Customer access only."
            },
            status=status.HTTP_403_FORBIDDEN
        )

    current_password = request.data.get("current_password", "")
    new_password = request.data.get("new_password", "")
    confirm_password = request.data.get("confirm_password", "")

    # Required fields
    if not current_password or not new_password or not confirm_password:
        return Response(
            {
                "success": False,
                "message": "All password fields are required."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    # Check current password
    if not user.check_password(current_password):
        return Response(
            {
                "success": False,
                "errors": {
                    "current_password": [
                        "Current password is incorrect."
                    ]
                }
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    # Check confirmation
    if new_password != confirm_password:
        return Response(
            {
                "success": False,
                "errors": {
                    "confirm_password": [
                        "New passwords do not match."
                    ]
                }
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    # New password requirements from your design
    if len(new_password) < 8:
        return Response(
            {
                "success": False,
                "message": "Password must contain at least 8 characters."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    if not any(char.isupper() for char in new_password):
        return Response(
            {
                "success": False,
                "message": "Password must contain at least one uppercase letter."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    if not any(char.islower() for char in new_password):
        return Response(
            {
                "success": False,
                "message": "Password must contain at least one lowercase letter."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    if not any(not char.isalnum() for char in new_password) and not any(
        char.isdigit() for char in new_password
    ):
        return Response(
            {
                "success": False,
                "message": "Password must contain at least one number or symbol."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    # Django configured password validators
    try:
        validate_password(new_password, user=user)
    except DjangoValidationError as error:
        return Response(
            {
                "success": False,
                "errors": {
                    "new_password": error.messages
                }
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    # Save new password securely
    user.set_password(new_password)
    user.save(update_fields=["password"])

    # Rotate DRF token: old token becomes invalid
    Token.objects.filter(user=user).delete()
    new_token = Token.objects.create(user=user)

    return Response(
        {
            "success": True,
            "message": "Password changed successfully.",
            "token": new_token.key
        },
        status=status.HTTP_200_OK
    )






from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode

from django.db import transaction

from rest_framework import status
from rest_framework.decorators import (
    api_view,
    permission_classes,
    authentication_classes,
    throttle_classes,
)
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from rest_framework.authtoken.models import Token

from .serializers import (
    ForgotPasswordSerializer,
    ResetPasswordSerializer
)

from .utils.password_reset import (
    send_customer_password_reset_email,
    password_reset_token
)


User = get_user_model()


# STEP 1: REQUEST PASSWORD RESET
@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([ScopedRateThrottle])
def forgot_password(request):

    serializer = ForgotPasswordSerializer(
        data=request.data
    )

    if not serializer.is_valid():

        return Response(
            {
                "success": False,
                "message": "Enter a valid email address."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    email = serializer.validated_data["email"].strip()

    # Always return the same response to avoid
    # exposing registered email addresses.

    response_data = {
        "success": True,
        "message": (
            "If an account exists with this email, "
            "a password reset link has been sent."
        )
    }

    user = User.objects.filter(
        email__iexact=email,
        is_active=True,
        is_staff=False,
        is_superuser=False
    ).first()

    if not user:
        return Response(
            response_data,
            status=status.HTTP_200_OK
        )

    try:

        send_customer_password_reset_email(user)

    except Exception:

        # Log the exception securely on the server.
        # Do not reveal internal email errors to users.

        import logging

        logging.getLogger(__name__).exception(
            "Customer password reset email delivery failed"
        )

    return Response(
        response_data,
        status=status.HTTP_200_OK
    )


# STEP 2: RESET PASSWORD
@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@throttle_classes([ScopedRateThrottle])
def reset_password(request, uidb64, token):

    try:

        uid = force_str(
            urlsafe_base64_decode(uidb64)
        )

        user = User.objects.get(
            pk=uid,
            is_active=True,
            is_staff=False,
            is_superuser=False
        )

    except (
        TypeError,
        ValueError,
        OverflowError,
        User.DoesNotExist
    ):

        return Response(
            {
                "success": False,
                "message": "Invalid or expired reset link."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    # Check token validity before processing password

    if not password_reset_token.check_token(user, token):

        return Response(
            {
                "success": False,
                "message": "Invalid or expired reset link."
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    serializer = ResetPasswordSerializer(
        data=request.data,
        context={"user": user}
    )

    if not serializer.is_valid():

        return Response(
            {
                "success": False,
                "errors": serializer.errors
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    with transaction.atomic():

        # Lock the account to prevent simultaneous reset requests.

        locked_user = User.objects.select_for_update().get(
            pk=user.pk
        )

        # Recheck token inside the transaction.

        if not password_reset_token.check_token(
            locked_user,
            token
        ):

            return Response(
                {
                    "success": False,
                    "message": "Invalid or expired reset link."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        locked_user.set_password(
            serializer.validated_data["new_password"]
        )

        locked_user.save(
            update_fields=["password"]
        )

        # Revoke existing DRF authentication tokens.
        Token.objects.filter(
            user=locked_user
        ).delete()

    return Response(
        {
            "success": True,
            "message": "Password reset successfully. Please log in."
        },
        status=status.HTTP_200_OK
    )


forgot_password.throttle_scope = "password_reset"
reset_password.throttle_scope = "password_reset_confirm"



