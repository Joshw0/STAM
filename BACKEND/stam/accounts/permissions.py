
from rest_framework.permissions import BasePermission
from rest_framework.exceptions import PermissionDenied

from accounts.authentication import AdminPrincipal
from accounts.utils.account_moderation import get_customer_suspension_message


class IsCustomerAccountAllowed(BasePermission):

    def has_permission(self, request, view):

        user = request.user

        if not user or not user.is_authenticated:
            return False

        state = getattr(user, "admin_account_state", None)

        if state and state.status == "deactivated":

            suspension_data = get_customer_suspension_message(user)

            raise PermissionDenied(
                detail=suspension_data
            )

        return True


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

        state = getattr(user, "admin_account_state", None)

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
