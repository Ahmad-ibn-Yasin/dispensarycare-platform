from django.test import TestCase
from django.urls import reverse
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient
from accounts.models import UserRole
from pharmacies.models import Pharmacy, PharmacyStatus

User = get_user_model()


class AuthenticationAndSecurityTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Create standard test users
        self.superadmin = User.objects.create_superuser(
            username='admin_user',
            email='admin@dispensarycare.com',
            password='AdminPassword123!',
            role=UserRole.SUPERADMIN
        )

        self.customer = User.objects.create_user(
            username='customer_user',
            email='customer@example.com',
            password='CustomerPassword123!',
            role=UserRole.CUSTOMER
        )

    def test_health_check_endpoint(self):
        """Verify API health check endpoint returns 200 OK and database status."""
        response = self.client.get(reverse('health-check'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], 'online')
        self.assertEqual(response.data['database'], 'ok')

    def test_customer_registration_success(self):
        """Verify customer registration creates user and returns JWT tokens."""
        payload = {
            "username": "new_customer",
            "email": "new_customer@example.com",
            "password": "StrongPassword123!",
            "password_confirm": "StrongPassword123!",
            "first_name": "Test",
            "last_name": "User",
            "phone_number": "+923001234567",
            "city": "Mianwali"
        }
        response = self.client.post(reverse('accounts:register_customer'), payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('tokens', response.data)
        self.assertIn('access', response.data['tokens'])
        self.assertEqual(response.data['user']['role'], UserRole.CUSTOMER)

    def test_customer_registration_password_mismatch(self):
        """Verify password mismatch errors out."""
        payload = {
            "username": "mismatch_user",
            "email": "mismatch@example.com",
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

        # Verify in DB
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
        # First login
        login_res = self.client.post(reverse('accounts:login'), {
            "username": "customer_user",
            "password": "CustomerPassword123!"
        })
        refresh_token = login_res.data['refresh']

        # Refresh
        refresh_res = self.client.post(reverse('accounts:token_refresh'), {
            "refresh": refresh_token
        })
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        self.assertIn('access', refresh_res.data)

    def test_role_restrictions(self):
        """Verify that a customer cannot access pharmacy applications or owner views."""
        self.client.force_authenticate(user=self.customer)
        # Attempt to access Super Admin applications list
        res = self.client.get(reverse('pharmacies:application_list'))
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)
