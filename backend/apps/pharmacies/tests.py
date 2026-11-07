from django.test import TestCase
from django.urls import reverse
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient
from accounts.models import UserRole
from pharmacies.models import Pharmacy, PharmacyStatus, PharmacyEmployee

User = get_user_model()


class PharmacyManagementAndIsolationTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # 1. Super Admin
        self.superadmin = User.objects.create_superuser(
            username='super_admin',
            email='admin@dispensarycare.com',
            password='AdminPass123!',
            role=UserRole.SUPERADMIN
        )

        # 2. Pharmacy Owner A
        self.owner_a = User.objects.create_user(
            username='owner_a',
            email='owner_a@pharmacy.com',
            password='OwnerPass123!',
            role=UserRole.PHARMACY_OWNER
        )
        self.pharmacy_a = Pharmacy.objects.create(
            owner=self.owner_a,
            name="Al-Rehman Pharmacy",
            license_number="DL-A-101",
            phone_number="+923001111111",
            address="Main Bazar",
            city="Mianwali",
            verification_status=PharmacyStatus.PENDING
        )

        # 3. Pharmacy Owner B
        self.owner_b = User.objects.create_user(
            username='owner_b',
            email='owner_b@pharmacy.com',
            password='OwnerPass123!',
            role=UserRole.PHARMACY_OWNER
        )
        self.pharmacy_b = Pharmacy.objects.create(
            owner=self.owner_b,
            name="Shaheen Chemist",
            license_number="DL-B-202",
            phone_number="+923002222222",
            address="Hospital Road",
            city="Mianwali",
            verification_status=PharmacyStatus.APPROVED  # Pre-approved
        )

        # 4. Regular Customer
        self.customer = User.objects.create_user(
            username='regular_customer',
            email='customer@example.com',
            password='CustomerPass123!',
            role=UserRole.CUSTOMER
        )

    def test_superadmin_application_review(self):
        """Super Admin can view pharmacy applications."""
        self.client.force_authenticate(user=self.superadmin)
        response = self.client.get(reverse('pharmacies:application_list'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_unauthorized_user_cannot_review_applications(self):
        """Non-admin cannot view pharmacy applications."""
        self.client.force_authenticate(user=self.owner_a)
        response = self.client.get(reverse('pharmacies:application_list'))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_superadmin_approval_workflow(self):
        """Super Admin approves a pending pharmacy."""
        self.client.force_authenticate(user=self.superadmin)
        url = reverse('pharmacies:verify_pharmacy', kwargs={'pk': self.pharmacy_a.pk})
        response = self.client.post(url, {"action": "APPROVE"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.pharmacy_a.refresh_from_db()
        self.assertEqual(self.pharmacy_a.verification_status, PharmacyStatus.APPROVED)
        self.assertTrue(self.pharmacy_a.is_verified)
        self.assertEqual(self.pharmacy_a.verified_by, self.superadmin)

    def test_superadmin_rejection_workflow(self):
        """Super Admin rejects a pharmacy with explanation."""
        self.client.force_authenticate(user=self.superadmin)
        url = reverse('pharmacies:verify_pharmacy', kwargs={'pk': self.pharmacy_a.pk})
        response = self.client.post(url, {
            "action": "REJECT",
            "rejection_reason": "Provided drug license scan is expired."
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.pharmacy_a.refresh_from_db()
        self.assertEqual(self.pharmacy_a.verification_status, PharmacyStatus.REJECTED)
        self.assertEqual(self.pharmacy_a.rejection_reason, "Provided drug license scan is expired.")

    def test_marketplace_excludes_unverified_pharmacies(self):
        """Only APPROVED pharmacies appear on the public marketplace endpoint."""
        # Pharmacy A is PENDING, Pharmacy B is APPROVED
        response = self.client.get(reverse('pharmacies:public_pharmacies'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        pharmacy_names = [p['name'] for p in response.data]
        self.assertIn("Shaheen Chemist", pharmacy_names)
        self.assertNotIn("Al-Rehman Pharmacy", pharmacy_names)

    def test_unverified_owner_cannot_manage_employees(self):
        """An unverified pharmacy owner cannot manage or hire employees."""
        self.client.force_authenticate(user=self.owner_a)
        response = self.client.get(reverse('pharmacies:employee_list_create'))
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_verified_owner_employee_creation_and_permissions(self):
        """Verified owner can create an employee with tailored permissions."""
        self.client.force_authenticate(user=self.owner_b)
        payload = {
            "username": "employee_b1",
            "email": "b1@shaheen.com",
            "password": "EmpPassword123!",
            "first_name": "Ahmad",
            "last_name": "Staff",
            "phone_number": "+923007777777",
            "can_manage_inventory": True,
            "can_process_sales": True,
            "can_view_reports": False,  # Restricted from financial reports
            "can_manage_orders": True
        }
        response = self.client.post(reverse('pharmacies:employee_list_create'), payload)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['username'], "employee_b1")
        self.assertFalse(response.data['can_view_reports'])

        # Verify DB linkage
        employee = PharmacyEmployee.objects.get(user__username="employee_b1")
        self.assertEqual(employee.pharmacy, self.pharmacy_b)
        self.assertEqual(employee.user.role, UserRole.PHARMACY_EMPLOYEE)

    def test_cross_pharmacy_data_isolation(self):
        """
        CRITICAL MULTI-TENANT TEST:
        Pharmacy Owner A CANNOT view, modify, or delete Pharmacy Owner B's employee!
        """
        # Create employee under Pharmacy B
        emp_user = User.objects.create_user(
            username='emp_b_isolated',
            email='emp_iso@b.com',
            password='Password123!',
            role=UserRole.PHARMACY_EMPLOYEE
        )
        emp_b = PharmacyEmployee.objects.create(
            pharmacy=self.pharmacy_b,
            user=emp_user,
            can_manage_inventory=True
        )

        # Approve Pharmacy A so owner A can perform actions
        self.pharmacy_a.verification_status = PharmacyStatus.APPROVED
        self.pharmacy_a.save()

        # Authenticate as Owner A and try to access Pharmacy B's employee
        self.client.force_authenticate(user=self.owner_a)
        detail_url = reverse('pharmacies:employee_detail', kwargs={'pk': emp_b.pk})

        # GET request must fail with 404 (isolated from queryset)
        get_res = self.client.get(detail_url)
        self.assertEqual(get_res.status_code, status.HTTP_404_NOT_FOUND)

        # PATCH request must fail with 404
        patch_res = self.client.patch(detail_url, {"can_manage_inventory": False})
        self.assertEqual(patch_res.status_code, status.HTTP_404_NOT_FOUND)

        # DELETE request must fail with 404
        del_res = self.client.delete(detail_url)
        self.assertEqual(del_res.status_code, status.HTTP_404_NOT_FOUND)
