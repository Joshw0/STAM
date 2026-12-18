
from rest_framework.permissions import BasePermission

from accounts.authentication import AdminPrincipal


class IsCustomerAccountAllowed(BasePermission):
    """
    Denies deactivated accounts.
    """

    message = "Your account is currently deactivated."

    def has_permission(self, request, view):

        user = request.user

        if not user or not user.is_authenticated:
            return False

        if not user.is_active:
            return False

        state = getattr(
            user,
            "admin_account_state",
            None
        )

        return not (
            state and
            state.status == "deactivated"
        )


class CanPurchaseOrReview(BasePermission):
    """
    Restricted accounts cannot purchase or submit reviews.
    """

    message = "Your account is restricted from this action."

    def has_permission(self, request, view):

        user = request.user

        if not user or not user.is_authenticated:
            return False

        if not user.is_active:
            return False

        state = getattr(
            user,
            "admin_account_state",
            None
        )

        if state and state.status in [
            "restricted",
            "deactivated"
        ]:
            return False

        return True


class IsSTAMAdmin(BasePermission):
    """
    Allows only authenticated STAM administrators.
    """

    message = "Only STAM administrators can access this resource."

    def has_permission(self, request, view):

        user = request.user

        return (
            isinstance(user, AdminPrincipal)
            and user.is_authenticated
        )
