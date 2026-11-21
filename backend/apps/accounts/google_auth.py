import json
import urllib.request
import urllib.error
from django.conf import settings
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import RefreshToken
from accounts.models import UserRole, AuditLog

User = get_user_model()


def verify_google_id_token(id_token: str) -> dict | None:
    """
    Validates a Google OAuth ID token using Google's tokeninfo API.
    Returns token payload dict if valid, or None if invalid/expired.
    """
    if not id_token or not id_token.strip():
        return None

    url = f"https://oauth2.googleapis.com/tokeninfo?id_token={urllib.parse.quote(id_token.strip())}"
    req = urllib.request.Request(url, headers={'User-Agent': 'DispensaryCare-Backend/1.0'})

    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            if response.status == 200:
                data = json.loads(response.read().decode('utf-8'))
                # Validate audience if client ID is configured
                client_id = getattr(settings, 'GOOGLE_OAUTH_CLIENT_ID', '')
                if client_id and data.get('aud') != client_id:
                    return None
                return data
    except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, ValueError):
        return None
    return None


def handle_google_authentication(
    google_payload: dict,
    phone_number: str = '',
    city: str = '',
    area: str = ''
) -> tuple[bool, str, dict]:
    """
    Processes validated Google OAuth claims.
    Handles existing user login, account linking, or new customer registration.

    Returns:
        (success: bool, message: str, data: dict)
    """
    email = google_payload.get('email', '').strip().lower()
    email_verified = google_payload.get('email_verified') in [True, 'true', '1']
    google_sub = google_payload.get('sub')
    name = google_payload.get('name', '').strip()
    first_name = google_payload.get('given_name', '').strip()
    last_name = google_payload.get('family_name', '').strip()

    if not email:
        return False, "Google account does not contain a valid email address.", {}

    if not email_verified:
        return False, "Google email is not verified. Please verify your Google account or sign up with email OTP.", {}

    # 1. Existing Account with matching google_id
    user_by_google = User.objects.filter(google_id=google_sub).first()
    if user_by_google:
        if user_by_google.is_suspended:
            return False, "Your account has been suspended by the platform administrator.", {}
        refresh = RefreshToken.for_user(user_by_google)
        AuditLog.log_action('CUSTOMER_LOGIN_GOOGLE', user=user_by_google, target_type='User', target_id=user_by_google.id)
        return True, "Login successful.", {
            "tokens": {"access": str(refresh.access_token), "refresh": str(refresh)},
            "user_id": user_by_google.id,
            "username": user_by_google.username,
            "role": user_by_google.role,
            "needs_profile_completion": False
        }

    # 2. Existing Account with matching verified email -> Secure Account Linking
    user_by_email = User.objects.filter(email__iexact=email).first()
    if user_by_email:
        if user_by_email.is_suspended:
            return False, "Your account has been suspended by the platform administrator.", {}
        user_by_email.google_id = google_sub
        user_by_email.is_email_verified = True
        user_by_email.save(update_fields=['google_id', 'is_email_verified'])
        
        refresh = RefreshToken.for_user(user_by_email)
        AuditLog.log_action('CUSTOMER_LINK_GOOGLE', user=user_by_email, target_type='User', target_id=user_by_email.id)
        return True, "Account linked and authenticated successfully.", {
            "tokens": {"access": str(refresh.access_token), "refresh": str(refresh)},
            "user_id": user_by_email.id,
            "username": user_by_email.username,
            "role": user_by_email.role,
            "needs_profile_completion": False
        }

    # 3. New Customer Registration -> Require Compulsory Profile Fields (Phone & City)
    clean_phone = phone_number.strip()
    clean_city = city.strip()

    if not clean_phone or not clean_city:
        # Prompt user to supply missing compulsory profile fields
        return True, "Please provide your phone number and city to finalize registration.", {
            "needs_profile_completion": True,
            "email": email,
            "full_name": name or f"{first_name} {last_name}".strip(),
            "google_id": google_sub
        }

    # Create new customer account
    base_username = email.split('@')[0]
    username = base_username
    counter = 1
    while User.objects.filter(username=username).exists():
        username = f"{base_username}_{counter}"
        counter += 1

    new_user = User.objects.create(
        username=username,
        email=email,
        first_name=first_name or name,
        last_name=last_name,
        phone_number=clean_phone,
        city=clean_city,
        area=area.strip(),
        role=UserRole.CUSTOMER,
        is_email_verified=True,
        google_id=google_sub,
        is_active=True
    )
    new_user.set_unusable_password()
    new_user.save()

    refresh = RefreshToken.for_user(new_user)
    AuditLog.log_action('CUSTOMER_REGISTER_GOOGLE', user=new_user, target_type='User', target_id=new_user.id)

    return True, "Customer account created and verified via Google OAuth.", {
        "tokens": {"access": str(refresh.access_token), "refresh": str(refresh)},
        "user_id": new_user.id,
        "username": new_user.username,
        "role": new_user.role,
        "needs_profile_completion": False
    }
