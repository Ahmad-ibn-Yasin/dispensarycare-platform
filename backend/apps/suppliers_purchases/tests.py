from datetime import timedelta
from decimal import Decimal
from django.utils import timezone
from rest_framework.test import APITestCase
from accounts.models import User, UserRole
from pharmacies.models import Pharmacy, PharmacyStatus
from inventory.models import Medicine, MedicineBatch, StockMovement


class SuppliersPurchasesAndBatchE2ETests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username='pur_owner', email='pur_owner@test.com', password='Password123!',
            role=UserRole.PHARMACY_OWNER, is_email_verified=True,
        )
        self.pharmacy = Pharmacy.objects.create(
            owner=self.owner, name='Purchase E2E Pharmacy', license_number='LIC-PUR-1',
            phone_number='03001112244', address='Main Blvd', city='Lahore',
            verification_status=PharmacyStatus.APPROVED, is_active=True,
        )
        self.med = Medicine.objects.create(
            pharmacy=self.pharmacy, name='Risek', generic_name='Omeprazole',
            strength='40mg', stock_unit='Capsule', sale_unit_single='Capsule',
            price_single=Decimal('25.00'),
        )
        self.client.force_authenticate(user=self.owner)

    def test_supplier_purchase_batch_merge_and_stock_movements(self):
        # 1. Create supplier
        sup_res = self.client.post('/api/suppliers-purchases/suppliers/', {
            'name': 'Getz Pharma Dist', 'phone': '03005551122', 'license_number': 'SUP-101',
        }, format='json', secure=True)
        self.assertEqual(sup_res.status_code, 201, sup_res.data)
        sup_id = sup_res.data['id']

        exp = (timezone.localdate() + timedelta(days=180)).isoformat()

        # 2. First purchase creates batch B-100 with qty 40
        p1 = self.client.post('/api/suppliers-purchases/purchases/', {
            'supplier_id': sup_id, 'invoice_number': 'INV-001',
            'purchase_date': timezone.localdate().isoformat(),
            'items': [{
                'medicine_id': self.med.id, 'batch_number': 'B-100',
                'expiry_date': exp, 'quantity': 40,
                'purchase_price': 18, 'selling_price': 25,
            }],
        }, format='json', secure=True)
        self.assertEqual(p1.status_code, 201, p1.data)

        # 3. Second purchase with same medicine + batch + expiry merges into B-100 (40 + 25 = 65)
        p2 = self.client.post('/api/suppliers-purchases/purchases/', {
            'supplier_id': sup_id, 'invoice_number': 'INV-002',
            'purchase_date': timezone.localdate().isoformat(),
            'items': [{
                'medicine_id': self.med.id, 'batch_number': 'B-100',
                'expiry_date': exp, 'quantity': 25,
                'purchase_price': 18, 'selling_price': 25,
            }],
        }, format='json', secure=True)
        self.assertEqual(p2.status_code, 201, p2.data)

        batch = MedicineBatch.objects.get(medicine=self.med, batch_number='B-100')
        self.assertEqual(batch.available_stock, 65)
        self.assertEqual(StockMovement.objects.filter(batch=batch).count(), 2)
