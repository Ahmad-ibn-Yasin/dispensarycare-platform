from django.test import TestCase
from django.urls import reverse
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient
from accounts.models import UserRole, EmailOTP, PendingRegistration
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
        self.assertEqual(response.data['database'], 'connected')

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

        # PendingRegistration is created; permanent User is NOT created until OTP verification
        pending = PendingRegistration.objects.get(email='hamza.tariq@example.com')
        self.assertEqual(pending.first_name, 'Hamza')
        self.assertEqual(pending.last_name, 'Tariq')
        self.assertFalse(User.objects.filter(email='hamza.tariq@example.com').exists())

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
        code, _ = EmailOTP.create_otp_for_email('hamza.tariq@example.com')

        verify_res = self.client.post(reverse('accounts:verify_otp'), {
            "email": "hamza.tariq@example.com",
            "otp": code
        })
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        self.assertIn('tokens', verify_res.data)
        self.assertIn('access', verify_res.data['tokens'])

        user = User.objects.get(email='hamza.tariq@example.com')
        self.assertTrue(user.is_email_verified)
        self.assertFalse(PendingRegistration.objects.filter(email='hamza.tariq@example.com').exists())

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
        self.assertTrue(response.data.get('requires_otp'))
        self.assertIn('pending_token', response.data)
        self.assertEqual(response.data['pharmacy']['verification_status'], PharmacyStatus.PENDING)
        self.assertFalse(User.objects.filter(email='owner@newpharmacy.com').exists())

        # Verify OTP -> creates owner user + PENDING pharmacy
        code, _ = EmailOTP.create_otp_for_email('owner@newpharmacy.com')
        verify_res = self.client.post(reverse('accounts:verify_otp'), {
            "email": "owner@newpharmacy.com",
            "otp": code
        })
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        self.assertIn('tokens', verify_res.data)
        self.assertEqual(verify_res.data['user']['role'], UserRole.PHARMACY_OWNER)

        pharmacy = Pharmacy.objects.get(license_number="DL-PK-2026-999")
        self.assertEqual(pharmacy.name, "Khyber Medicose")
        self.assertFalse(pharmacy.is_verified)

    def test_successful_login(self):
        """Verify email-only login returns valid access, refresh, role claims, and permissions."""
        payload = {
            "username": "customer@example.com",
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
            "username": "customer@example.com",
            "password": "WrongPassword!"
        }
        response = self.client.post(reverse('accounts:login'), payload)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_token_refresh(self):
        """Verify token refresh yields new access token."""
        login_res = self.client.post(reverse('accounts:login'), {
            "username": "customer@example.com",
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


class EmailAndPasswordRecoveryTests(TestCase):
    """Tests for branded registration emails, pharmacy verification, and password recovery."""

    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        self.client = APIClient()
        self.customer = User.objects.create_user(
            username='cust_recover',
            email='cust_recover@example.com',
            password='OldPassword123!',
            role=UserRole.CUSTOMER,
            is_email_verified=True
        )
        self.owner = User.objects.create_user(
            username='owner_recover',
            email='owner_recover@example.com',
            password='OwnerPassword123!',
            role=UserRole.PHARMACY_OWNER,
            is_email_verified=True
        )
        self.superadmin = User.objects.create_user(
            username='admin_recover',
            email='admin_recover@example.com',
            password='AdminPassword123!',
            role=UserRole.SUPERADMIN,
            is_superuser=True,
            is_staff=True,
            is_email_verified=True
        )

    def test_pharmacy_registration_sends_verification_email_and_keeps_pending(self):
        from django.core import mail
        from django.test import override_settings
        from pharmacies.models import Pharmacy, PharmacyStatus

        with override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend'):
            mail.outbox.clear()
            res = self.client.post(reverse('accounts:register_pharmacy'), {
                "username": "new_pharm_owner",
                "email": "new_pharm@example.com",
                "password": "StrongPassword123!",
                "password_confirm": "StrongPassword123!",
                "first_name": "Tariq",
                "pharmacy_name": "Tariq Pharmacy",
                "license_number": "DL-TEST-999",
                "store_phone": "03001234567",
                "address": "Main Bazar",
                "city": "Mianwali",
            })
            self.assertEqual(res.status_code, status.HTTP_201_CREATED)
            self.assertTrue(res.data['requires_otp'])
            self.assertTrue(res.data['email_sent'])
            self.assertEqual(len(mail.outbox), 1)
            self.assertIn('DispensaryCare', mail.outbox[0].subject)
            self.assertEqual(len(mail.outbox[0].alternatives), 1)  # HTML alternative present

            self.assertFalse(User.objects.filter(email='new_pharm@example.com').exists())
            self.assertTrue(PendingRegistration.objects.filter(email='new_pharm@example.com').exists())

            code, _ = EmailOTP.create_otp_for_email('new_pharm@example.com')
            verify_res = self.client.post(reverse('accounts:verify_otp'), {
                "email": "new_pharm@example.com",
                "otp": code
            })
            self.assertEqual(verify_res.status_code, status.HTTP_200_OK)

            user = User.objects.get(email='new_pharm@example.com')
            self.assertTrue(user.is_email_verified)
            pharmacy = Pharmacy.objects.get(owner=user)
            self.assertEqual(pharmacy.verification_status, PharmacyStatus.PENDING)

    def test_password_reset_flow_single_use_and_admin_protection(self):
        from django.core import mail
        from django.test import override_settings
        from urllib.parse import urlparse, parse_qs

        with override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend'):
            mail.outbox.clear()

            # 1. Super Admin recovery must NOT send an email
            res_admin = self.client.post(reverse('accounts:password_reset_request'), {
                "email": "admin_recover@example.com",
                "portal": "pharmacy"
            })
            self.assertEqual(res_admin.status_code, status.HTTP_200_OK)
            self.assertEqual(len(mail.outbox), 0)

            # 2. Unknown email returns generic 200 without revealing existence
            res_unknown = self.client.post(reverse('accounts:password_reset_request'), {
                "email": "nobody@example.com",
                "portal": "customer"
            })
            self.assertEqual(res_unknown.status_code, status.HTTP_200_OK)
            self.assertEqual(len(mail.outbox), 0)

            # 3. Valid customer recovery sends branded email
            res_cust = self.client.post(reverse('accounts:password_reset_request'), {
                "email": "cust_recover@example.com",
                "portal": "customer"
            })
            self.assertEqual(res_cust.status_code, status.HTTP_200_OK)
            self.assertEqual(len(mail.outbox), 1)
            self.assertIn('/reset-password?', mail.outbox[0].body)

            # 4. Cooldown blocks immediate second request
            res_cd = self.client.post(reverse('accounts:password_reset_request'), {
                "email": "cust_recover@example.com",
                "portal": "customer"
            })
            self.assertEqual(res_cd.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

            # Extract uid & token from reset link in plain text body
            link_line = [ln for ln in mail.outbox[0].body.splitlines() if 'Reset Link:' in ln][0]
            reset_url = link_line.split('Reset Link:', 1)[1].strip()
            qs = parse_qs(urlparse(reset_url).query)
            uid = qs['uid'][0]
            token = qs['token'][0]

            # 5. Confirm password reset
            res_confirm = self.client.post(reverse('accounts:password_reset_confirm'), {
                "uid": uid,
                "token": token,
                "new_password": "BrandNewPassword456!",
                "new_password_confirm": "BrandNewPassword456!"
            })
            self.assertEqual(res_confirm.status_code, status.HTTP_200_OK)

            # 6. Reusing the same token must fail (single-use)
            res_reuse = self.client.post(reverse('accounts:password_reset_confirm'), {
                "uid": uid,
                "token": token,
                "new_password": "AnotherPassword789!",
                "new_password_confirm": "AnotherPassword789!"
            })
            self.assertEqual(res_reuse.status_code, status.HTTP_400_BAD_REQUEST)

            # 7. Customer can now log in with email and new password
            login_res = self.client.post(reverse('accounts:login'), {
                "username": "cust_recover@example.com",
                "password": "BrandNewPassword456!"
            })
            self.assertEqual(login_res.status_code, status.HTTP_200_OK)


class StaffLifecycleAndUniquenessTests(TestCase):
    """Tests for staff email login, onboarding email, password permissions, status lifecycle, owner lifecycle, and global uniqueness."""

    def setUp(self):
        self.client = APIClient()
        self.owner = User.objects.create_user(
            username='owner_staff_test',
            email='owner_staff_test@example.com',
            password='OwnerPassword123!',
            phone_number='+923008881111',
            role=UserRole.PHARMACY_OWNER,
            is_email_verified=True,
        )
        self.pharmacy = Pharmacy.objects.create(
            owner=self.owner,
            name='Al-Shifa Pharmacy',
            license_number='DL-STAFF-001',
            phone_number='+923008881111',
            email='owner_staff_test@example.com',
            address='Main Road',
            city='Mianwali',
            verification_status=PharmacyStatus.APPROVED,
            is_active=True,
        )

    def test_staff_creation_onboarding_email_and_email_login(self):
        from django.core import mail
        from django.test import override_settings

        self.client.force_authenticate(user=self.owner)
        with override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend'):
            mail.outbox.clear()
            # Create staff WITHOUT providing username (email-only identifier)
            res = self.client.post('/api/pharmacies/employees/', {
                "email": "Cashier.New@Example.com",
                "password": "TempStaffPass123!",
                "first_name": "Bilal",
                "phone_number": "0300-7771234",
                "role_name": "Counter Cashier",
                "can_process_sales": True,
                "can_manage_inventory": False,
                "can_change_password": True,
            })
            self.assertEqual(res.status_code, status.HTTP_201_CREATED)
            self.assertEqual(res.data['email'], 'cashier.new@example.com')
            self.assertEqual(res.data['temporary_password'], 'TempStaffPass123!')
            self.assertTrue(res.data['onboarding_email_sent'])
            self.assertEqual(len(mail.outbox), 1)
            self.assertIn('Al-Shifa Pharmacy', mail.outbox[0].body)

        # Staff logs in using EMAIL + password
        self.client.force_authenticate(user=None)
        login_res = self.client.post(reverse('accounts:login'), {
            "username": "cashier.new@example.com",
            "password": "TempStaffPass123!",
        })
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.assertEqual(login_res.data['user']['role'], UserRole.PHARMACY_EMPLOYEE)
        self.assertEqual(login_res.data['user']['pharmacy']['name'], 'Al-Shifa Pharmacy')

    def test_staff_password_permissions_and_status_lifecycle(self):
        from django.core import mail
        from django.test import override_settings

        self.client.force_authenticate(user=self.owner)
        with override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend'):
            res_locked = self.client.post('/api/pharmacies/employees/', {
                "email": "locked.staff@example.com",
                "password": "LockedPass123!",
                "first_name": "Imran",
                "role_name": "Order Dispatcher",
                "can_change_password": False,
            })
            self.assertEqual(res_locked.status_code, status.HTTP_201_CREATED)
            emp_id = res_locked.data['id']

        # Locked staff logs in with email
        self.client.force_authenticate(user=None)
        login_res = self.client.post(reverse('accounts:login'), {
            "username": "locked.staff@example.com",
            "password": "LockedPass123!",
        })
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)

        # Locked staff CANNOT change password via API
        staff_user = User.objects.get(email='locked.staff@example.com')
        self.client.force_authenticate(user=staff_user)
        chg_res = self.client.post(reverse('accounts:change_password'), {
            "current_password": "LockedPass123!",
            "new_password": "NewAttemptPass123!",
            "new_password_confirm": "NewAttemptPass123!",
        })
        self.assertEqual(chg_res.status_code, status.HTTP_403_FORBIDDEN)

        # Owner deactivates staff -> login blocked
        self.client.force_authenticate(user=self.owner)
        deact_res = self.client.post(f'/api/pharmacies/employees/{emp_id}/status/', {"action": "DEACTIVATE"})
        self.assertEqual(deact_res.status_code, status.HTTP_200_OK)

        self.client.force_authenticate(user=None)
        blocked_login = self.client.post(reverse('accounts:login'), {
            "username": "locked.staff@example.com",
            "password": "LockedPass123!",
        })
        self.assertEqual(blocked_login.status_code, status.HTTP_400_BAD_REQUEST)

        # Owner reactivates staff -> login works again
        self.client.force_authenticate(user=self.owner)
        react_res = self.client.post(f'/api/pharmacies/employees/{emp_id}/status/', {"action": "REACTIVATE"})
        self.assertEqual(react_res.status_code, status.HTTP_200_OK)

        # Owner resets staff password -> new temporary password works
        with override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend'):
            rst_res = self.client.post(f'/api/pharmacies/employees/{emp_id}/reset-password/')
            self.assertEqual(rst_res.status_code, status.HTTP_200_OK)
            new_temp = rst_res.data['temporary_password']

        self.client.force_authenticate(user=None)
        login_new = self.client.post(reverse('accounts:login'), {
            "username": "locked.staff@example.com",
            "password": new_temp,
        })
        self.assertEqual(login_new.status_code, status.HTTP_200_OK)

        # Owner deletes/archives staff -> login blocked permanently
        self.client.force_authenticate(user=self.owner)
        del_res = self.client.post(f'/api/pharmacies/employees/{emp_id}/status/', {"action": "DELETE", "confirm": True})
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)

        self.client.force_authenticate(user=None)
        login_deleted = self.client.post(reverse('accounts:login'), {
            "username": "locked.staff@example.com",
            "password": new_temp,
        })
        self.assertEqual(login_deleted.status_code, status.HTTP_400_BAD_REQUEST)

    def test_global_uniqueness_across_roles_and_owner_lifecycle(self):
        # Duplicate phone across customer & owner rejected (even with formatting differences)
        dup_cust = self.client.post(reverse('accounts:register_customer'), {
            "full_name": "Test Customer",
            "email": "unique_cust@example.com",
            "phone_number": "0300-8881111",  # normalizes to +923008881111 (owned by self.owner)
            "city": "Mianwali",
            "password": "CustomerPass123!",
            "password_confirm": "CustomerPass123!",
        })
        self.assertEqual(dup_cust.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('phone_number', dup_cust.data)

        # Owner deactivate -> login blocked -> reactivate -> login works -> safe delete
        self.client.force_authenticate(user=self.owner)
        d_res = self.client.post(reverse('accounts:owner_account_status'), {"action": "DEACTIVATE"})
        self.assertEqual(d_res.status_code, status.HTTP_200_OK)

        self.client.force_authenticate(user=None)
        b_login = self.client.post(reverse('accounts:login'), {
            "username": "owner_staff_test@example.com",
            "password": "OwnerPassword123!",
        })
        self.assertEqual(b_login.status_code, status.HTTP_400_BAD_REQUEST)

        # Owner self-reactivate
        r_res = self.client.post(reverse('accounts:owner_account_reactivate'), {
            "email": "owner_staff_test@example.com",
            "password": "OwnerPassword123!",
        })
        self.assertEqual(r_res.status_code, status.HTTP_200_OK)

        ok_login = self.client.post(reverse('accounts:login'), {
            "username": "owner_staff_test@example.com",
            "password": "OwnerPassword123!",
        })
        self.assertEqual(ok_login.status_code, status.HTTP_200_OK)

        # Owner safe archive/delete
        self.client.force_authenticate(user=self.owner)
        del_res = self.client.post(reverse('accounts:owner_account_status'), {"action": "DELETE", "confirm": True})
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)
        self.assertTrue(Pharmacy.objects.filter(id=self.pharmacy.id).exists())  # Pharmacy & history preserved!
