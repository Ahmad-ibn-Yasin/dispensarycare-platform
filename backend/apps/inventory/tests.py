from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from accounts.models import User
from pharmacies.models import Pharmacy, PharmacyStatus
from inventory.models import MedicineCategory, Medicine, MedicineBatch, StockMovement


class InventoryTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Category
        self.pain_cat = MedicineCategory.objects.create(
            name='Pain Relief',
            description='Analgesics and Antipyretics'
        )

        # Pharmacy A (Approved, Mianwali)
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
            area='DHQ Road',
            is_active=True
        )

        # Pharmacy B (Approved, Lahore)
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
            area='Gulberg',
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

        # Suspended Pharmacy D (Approved but suspended)
        self.owner_d = User.objects.create_user(
            username='owner_d',
            email='owner_d@test.com',
            password='OwnerPass123!',
            role='PHARMACY_OWNER'
        )
        self.pharmacy_d = Pharmacy.objects.create(
            owner=self.owner_d,
            name='Suspended Chemist',
            license_number='LIC-SUSPENDED-000',
            verification_status=PharmacyStatus.APPROVED,
            is_suspended=True,
            suspension_reason='Under regulatory investigation',
            phone_number='03004444444',
            address='Street 4, Rawalpindi',
            city='Rawalpindi',
            is_active=True
        )

        # Create Medicine for Pharmacy A (Panadol)
        self.med_a = Medicine.objects.create(
            pharmacy=self.pharmacy_a,
            category=self.pain_cat,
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

        # Create Medicine for Pharmacy B (Panadol with different price)
        self.med_b = Medicine.objects.create(
            pharmacy=self.pharmacy_b,
            category=self.pain_cat,
            name='Panadol Extra 500mg',
            generic_name='Paracetamol + Caffeine',
            brand='GSK',
            strength='500mg/65mg',
            form='TABLET',
            min_stock_alert=5,
            is_active=True
        )
        self.batch_b = MedicineBatch.objects.create(
            medicine=self.med_b,
            batch_number='LOT-PAN-02',
            expiry_date='2028-01-31',
            purchase_price=13.00,
            selling_price=20.00,
            total_stock=50,
            available_stock=50,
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

        # Create Medicine for Suspended Pharmacy D
        self.med_d = Medicine.objects.create(
            pharmacy=self.pharmacy_d,
            name='Suspended Drug',
            generic_name='Banned Compound',
            brand='Unknown',
            strength='50mg',
            form='TABLET',
            is_active=True
        )

    def test_public_marketplace_only_lists_approved_pharmacy_medicines(self):
        """Unapproved and suspended pharmacies must never leak into the marketplace medicine search."""
        response = self.client.get('/api/inventory/public-medicines/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data.get('results', response.data) if isinstance(response.data, dict) else response.data
        names = [m['name'] for m in results]

        self.assertIn('Panadol Extra 500mg', names)
        self.assertNotIn('Unverified Drug', names)
        self.assertNotIn('Suspended Drug', names)

    def test_guest_public_catalog_comparison_and_security(self):
        """Guest gets combined catalog with price comparison across pharmacies, never seeing purchase prices."""
        response = self.client.get('/api/inventory/public-medicines/?search=Panadol')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data.get('results', response.data) if isinstance(response.data, dict) else response.data
        self.assertEqual(len(results), 2)

        prices = sorted([r['min_price'] for r in results])
        self.assertEqual(prices, [18.00, 20.00])

        pharmacies = [r['pharmacy_name'] for r in results]
        self.assertIn('Alpha Pharmacy', pharmacies)
        self.assertIn('Beta Pharmacy', pharmacies)

        # Security check: wholesale purchase prices must never be leaked
        raw_response_text = response.content.decode('utf-8')
        self.assertNotIn('purchase_price', raw_response_text)
        self.assertNotIn('12.00', raw_response_text)
        self.assertNotIn('13.00', raw_response_text)

    def test_guest_public_categories_endpoint(self):
        """Public categories endpoint lists categories and total active medicine counts."""
        response = self.client.get('/api/inventory/categories/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data.get('results', response.data) if isinstance(response.data, dict) else response.data
        self.assertTrue(len(results) >= 1)
        cat = next((c for c in results if c['name'] == 'Pain Relief'), None)
        self.assertIsNotNone(cat)
        self.assertEqual(cat['name'], 'Pain Relief')
        self.assertTrue(cat['medicine_count'] >= 1)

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
