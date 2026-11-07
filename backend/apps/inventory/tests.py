from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from accounts.models import User
from pharmacies.models import Pharmacy, PharmacyStatus
from inventory.models import MedicineCategory, Medicine, MedicineBatch, StockMovement


class InventoryTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Pharmacy A (Approved)
        self.owner_a = User.objects.create_user(
            username='owner_a',
            email='owner_a@test.com',
            password='OwnerPass123!',
            role='PHARMACY_OWNER'
        )
        self.pharmacy_a = Pharmacy.objects.create(
            owner=self.owner_a,
            name='Alpha Pharmacy',
            license_number='LIC-ALPHA-123',
            verification_status=PharmacyStatus.APPROVED,
            phone_number='03001111111',
            address='Street 1, Mianwali',
            city='Mianwali',
            is_active=True
        )

        # Pharmacy B (Approved)
        self.owner_b = User.objects.create_user(
            username='owner_b',
            email='owner_b@test.com',
            password='OwnerPass123!',
            role='PHARMACY_OWNER'
        )
        self.pharmacy_b = Pharmacy.objects.create(
            owner=self.owner_b,
            name='Beta Pharmacy',
            license_number='LIC-BETA-456',
            verification_status=PharmacyStatus.APPROVED,
            phone_number='03002222222',
            address='Street 2, Lahore',
            city='Lahore',
            is_active=True
        )

        # Unapproved Pharmacy C (Pending)
        self.owner_c = User.objects.create_user(
            username='owner_c',
            email='owner_c@test.com',
            password='OwnerPass123!',
            role='PHARMACY_OWNER'
        )
        self.pharmacy_c = Pharmacy.objects.create(
            owner=self.owner_c,
            name='Unverified Chemist',
            license_number='LIC-UNVERIFIED-789',
            verification_status=PharmacyStatus.PENDING,
            phone_number='03003333333',
            address='Street 3, Islamabad',
            city='Islamabad',
            is_active=True
        )

        # Customer
        self.customer = User.objects.create_user(
            username='cust1',
            email='cust1@test.com',
            password='CustomerPass123!',
            role='CUSTOMER'
        )

        # Create Medicine for Pharmacy A
        self.med_a = Medicine.objects.create(
            pharmacy=self.pharmacy_a,
            name='Panadol Extra 500mg',
            generic_name='Paracetamol + Caffeine',
            brand='GSK',
            strength='500mg/65mg',
            form='TABLET',
            min_stock_alert=10,
            is_active=True
        )
        self.batch_a = MedicineBatch.objects.create(
            medicine=self.med_a,
            batch_number='LOT-PAN-01',
            expiry_date='2027-12-31',
            purchase_price=12.00,
            selling_price=18.00,
            total_stock=100,
            available_stock=100,
            reserved_stock=0,
            sold_stock=0,
            is_active=True
        )

        # Create Medicine for Unverified Pharmacy C
        self.med_c = Medicine.objects.create(
            pharmacy=self.pharmacy_c,
            name='Unverified Drug',
            generic_name='Molecules',
            brand='Unknown',
            strength='100mg',
            form='TABLET',
            is_active=True
        )

    def test_public_marketplace_only_lists_approved_pharmacy_medicines(self):
        """Unapproved pharmacies must never leak into the marketplace medicine search."""
        response = self.client.get('/api/inventory/medicines/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data.get('results', response.data)
        names = [m['name'] for m in results]

        self.assertIn('Panadol Extra 500mg', names)
        self.assertNotIn('Unverified Drug', names)

    def test_tenant_isolation_pharmacy_cannot_modify_other_pharmacy_medicine(self):
        """Pharmacy B owner must not be able to update Pharmacy A's medicines."""
        self.client.force_authenticate(user=self.owner_b)
        response = self.client.put(f'/api/inventory/medicines/{self.med_a.id}/', {
            'name': 'Hacked Medicine Name',
            'generic_name': 'Paracetamol',
            'form': 'TABLET'
        })
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_stock_inward_creates_batch_and_stock_movement_record(self):
        """Stock inward must accurately update available stock and generate an audit log."""
        self.client.force_authenticate(user=self.owner_a)
        response = self.client.post('/api/inventory/batches/', {
            'medicine': self.med_a.id,
            'batch_number': 'LOT-NEW-02',
            'expiry_date': '2028-06-30',
            'purchase_price': '14.00',
            'selling_price': '20.00',
            'quantity': 50,
            'invoice_number': 'INV-SUPP-9921'
        })
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['available_stock'], 50)

        # Verify StockMovement audit log
        movement = StockMovement.objects.filter(batch__batch_number='LOT-NEW-02').first()
        self.assertIsNotNone(movement)
        self.assertEqual(movement.movement_type, 'PURCHASE_INWARD')
        self.assertEqual(movement.quantity, 50)
        self.assertEqual(movement.balance_after, 50)
        self.assertEqual(movement.performed_by, self.owner_a)
