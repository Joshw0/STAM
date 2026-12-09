from django.conf import settings


def get_admin_credential():

    admin_email = settings.STAM_ADMIN_EMAIL
    admin_password = settings.STAM_ADMIN_PASSWORD

    if not admin_email or not admin_password:
        raise ValueError("STAM admin credentials are not configured.")

    return {
        "email": settings.STAM_ADMIN_EMAIL.strip().lower(),
        "password": settings.STAM_ADMIN_PASSWORD,
    }
