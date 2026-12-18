
def get_customer_suspension_message(user):

    state = getattr(
        user,
        "admin_account_state",
        None
    )

    if not state or state.status != "deactivated":
        return None

    latest_log = (
        user.admin_account_logs
        .filter(
            action="deactivate",
            new_status="deactivated"
        )
        .order_by("-created_at")
        .first()
    )

    reason = (
        latest_log.reason
        if latest_log
        else "No reason provided."
    )

    return {
        "success": False,
        "code": "ACCOUNT_SUSPENDED",
        "message": "Your STAM account has been suspended.",
        "reason": reason
    }
