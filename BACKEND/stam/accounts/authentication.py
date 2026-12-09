
import time

from django.conf import settings
from django.core import signing
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed


class AdminPrincipal:
    def __init__(self, email):
        self.email = email
        self.is_authenticated = True
        self.is_staff = True
        self.is_superuser = True

    def __str__(self):
        return self.email


class AdminTokenAuthentication(BaseAuthentication):

    def authenticate(self, request):

        auth_header = request.headers.get("Authorization", "")

        if not auth_header:
            return None

        parts = auth_header.split()

        if len(parts) != 2 or parts[0] != "Token":
            raise AuthenticationFailed("Invalid authorization header")

        token = parts[1]

        try:
            payload = signing.loads(
                token,
                key=settings.SECRET_KEY,
                salt="stam-admin-auth"
            )

            if payload.get("email") != settings.STAM_ADMIN_EMAIL:
                raise AuthenticationFailed("Invalid admin token")

            if payload.get("exp", 0) < int(time.time()):
                raise AuthenticationFailed("Admin session expired")

            return (
                AdminPrincipal(payload["email"]),
                token
            )

        except signing.BadSignature:
            raise AuthenticationFailed("Invalid or expired token")





# Token valid aano check cheyyum.
# Token expire aayo check cheyyum
# Token vere email-inte aano check cheyyum.
# Valid aanenkil admin request allow cheyyum.