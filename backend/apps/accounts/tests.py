from django.test import TestCase
from django.urls import reverse
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient
from accounts.models import UserRole, EmailOTP
from accounts.otp_service import send_verification_otp
from pharmacies.models import Pharmacy, PharmacyStatus

User = get_user_model()


class AuthenticationAndSecurityTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Super Admin
        self.superadmin = User.objects.create_superuser(
            username='admin_user',
            email='admin@dispensarycare.com',
            password='AdminPassword123!',
            role=UserRole.SUPERADMIN,
            is_email_verified=True
        )

        # Standard Customer
        self.customer = User.objects.create_user(
            username='customer_user',
            email='customer@example.com',
            password='CustomerPassword123!',
            role=UserRole.CUSTOMER,
            is_email_verified=True,
            phone_number='+923001112222',
            city='Mianwali'
        )

    def test_health_check_endpoint(self):
        """Verify API health check endpoint returns 200 OK and database status."""
        response = self.client.get(reverse('health-check'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], 'online')
        self.assertEqual(response.data['database'], 'ok')

    def test_customer_registration_and_otp_verification_flow(self):
        """Verify customer registration generates OTP and subsequent verification produces JWT."""
        payload = {
            "full_name": "Hamza Tariq",
            "email": "hamza.tariq@example.com",
            "phone_number": "+923001234567",
            "city": "Mianwali",
            "area": "PAF Colony",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!"
        }
        reg_res = self.client.post(reverse('accounts:register_customer'), payload, format='json')
        self.assertEqual(reg_res.status_code, status.HTTP_201_CREATED)
        self.assertTrue(reg_res.data.get('requires_otp'))
        self.assertEqual(reg_res.data.get('email'), 'hamza.tariq@example.com')

        # User is created but unverified
        user = User.objects.get(email='hamza.tariq@example.com')
        self.assertFalse(user.is_email_verified)
        self.assertEqual(user.first_name, 'Hamza')
        self.assertEqual(user.last_name, 'Tariq')

        # Find generated OTP
        otp_record = EmailOTP.objects.filter(email='hamza.tariq@example.com').first()
        self.assertIsNotNone(otp_record)

        # Test invalid OTP
        bad_verify = self.client.post(reverse('accounts:verify_otp'), {
            "email": "hamza.tariq@example.com",
            "otp": "000000"
        })
        self.assertEqual(bad_verify.status_code, status.HTTP_400_BAD_REQUEST)

        # Reset OTP and create a known code for verification test
        EmailOTP.objects.filter(email='hamza.tariq@example.com').delete()
        code, _ = EmailOTP.create_otp_for_email('hamza.tariq@example.com', user=user)

        verify_res = self.client.post(reverse('accounts:verify_otp'), {
            "email": "hamza.tariq@example.com",
            "otp": code
        })
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        self.assertIn('tokens', verify_res.data)
        self.assertIn('access', verify_res.data['tokens'])

        user.refresh_from_db()
        self.assertTrue(user.is_email_verified)

    def test_customer_registration_password_mismatch(self):
        """Verify password mismatch errors out."""
        payload = {
            "full_name": "Test User",
            "email": "mismatch@example.com",
            "phone_number": "+923001234567",
            "city": "Mianwali",
            "password": "Password123!",
            "password_confirm": "DifferentPassword123!"
        }
        response = self.client.post(reverse('accounts:register_customer'), payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_pharmacy_owner_registration(self):
        """Verify pharmacy owner registration creates both user and pending pharmacy."""
        payload = {
            "username": "new_pharmacy_owner",
            "email": "owner@newpharmacy.com",
            "password": "OwnerPassword123!",
            "password_confirm": "OwnerPassword123!",
            "pharmacy_name": "Khyber Medicose",
            "license_number": "DL-PK-2026-999",
            "store_phone": "+923009998877",
            "address": "College Road",
            "city": "Mianwali",
            "opening_time": "08:00:00",
            "closing_time": "22:00:00"
        }
        response = self.client.post(reverse('accounts:register_pharmacy'), payload)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('tokens', response.data)
        self.assertEqual(response.data['user']['role'], UserRole.PHARMACY_OWNER)
        self.assertEqual(response.data['pharmacy']['verification_status'], PharmacyStatus.PENDING)

        pharmacy = Pharmacy.objects.get(license_number="DL-PK-2026-999")
        self.assertEqual(pharmacy.name, "Khyber Medicose")
        self.assertFalse(pharmacy.is_verified)

    def test_successful_login(self):
        """Verify login returns valid access, refresh, role claims, and permissions."""
        payload = {
            "username": "customer_user",
            "password": "CustomerPassword123!"
        }
        response = self.client.post(reverse('accounts:login'), payload)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertEqual(response.data['user']['username'], 'customer_user')
        self.assertEqual(response.data['user']['role'], UserRole.CUSTOMER)
        self.assertTrue(response.data['user']['is_email_verified'])

    def test_incorrect_password(self):
        """Verify login fails with invalid password."""
        payload = {
            "username": "customer_user",
            "password": "WrongPassword!"
        }
        response = self.client.post(reverse('accounts:login'), payload)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_token_refresh(self):
        """Verify token refresh yields new access token."""
        login_res = self.client.post(reverse('accounts:login'), {
            "username": "customer_user",
            "password": "CustomerPassword123!"
        })
        refresh_token = login_res.data['refresh']

        refresh_res = self.client.post(reverse('accounts:token_refresh'), {
            "refresh": refresh_token
        })
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        self.assertIn('access', refresh_res.data)

    def test_superadmin_telemetry_overview(self):
        """Verify superadmin overview endpoint returns comprehensive platform telemetry."""
        self.client.force_authenticate(user=self.superadmin)
        res = self.client.get(reverse('accounts:admin_overview'))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn('pharmacy_metrics', res.data)
        self.assertIn('customer_metrics', res.data)
        self.assertIn('order_metrics', res.data)

    def test_customer_suspension_blocks_login(self):
        """Verify suspended user cannot log in."""
        self.customer.is_suspended = True
        self.customer.suspension_reason = 'Policy violation'
        self.customer.save()

        login_res = self.client.post(reverse('accounts:login'), {
            "username": "customer_user",
            "password": "CustomerPassword123!"
        })
        self.assertEqual(login_res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('detail', login_res.data)
