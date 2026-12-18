

import time
import hmac

from django.conf import settings
from django.core import signing

from rest_framework.authentication import (
    BaseAuthentication,
    get_authorization_header
)
from rest_framework.exceptions import AuthenticationFailed


class AdminPrincipal:

    def __init__(self, email):
        self.email = email
        self.is_authenticated = True
        self.is_anonymous = False
        self.is_staff = True
        self.is_superuser = False

    def __str__(self):
        return self.email


class AdminTokenAuthentication(BaseAuthentication):

    # Maximum allowed token age: 7 days
    MAX_TOKEN_AGE = 60 * 60 * 24 * 7

    def authenticate(self, request):

        auth = get_authorization_header(request).split()

        if not auth:
            return None

        if auth[0].lower() != b"token":
            return None

        if len(auth) != 2:
            raise AuthenticationFailed(
                "Invalid authorization header"
            )

        try:
            token = auth[1].decode("utf-8")

            payload = signing.loads(
                token,
                key=settings.SECRET_KEY,
                salt="stam-admin-auth",
                max_age=self.MAX_TOKEN_AGE
            )

            token_email = payload.get("email", "")
            admin_email = settings.STAM_ADMIN_EMAIL.strip().lower()

            if not token_email or not hmac.compare_digest(
                token_email.lower(),
                admin_email
            ):
                raise AuthenticationFailed(
                    "Invalid admin token"
                )

            # Enforce the actual expiry selected at login
            expiry = payload.get("exp")

            if not isinstance(expiry, int) or expiry < int(time.time()):
                raise AuthenticationFailed(
                    "Admin session expired"
                )

            return (
                AdminPrincipal(admin_email),
                payload
            )

        except signing.SignatureExpired:
            raise AuthenticationFailed(
                "Admin session expired"
            )

        except signing.BadSignature:
            raise AuthenticationFailed(
                "Invalid or expired admin token"
            )

        except (
            UnicodeDecodeError,
            ValueError,
            TypeError,
            AttributeError
        ):
            raise AuthenticationFailed(
                "Invalid admin token"
            )

    def authenticate_header(self, request):
        return "Token"






# Token valid aano check cheyyum.
# Token expire aayo check cheyyum
# Token vere email-inte aano check cheyyum.
# Valid aanenkil admin request allow cheyyum.