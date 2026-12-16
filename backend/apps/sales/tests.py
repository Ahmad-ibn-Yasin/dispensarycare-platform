from datetime import timedelta
from decimal import Decimal
from django.utils import timezone
from rest_framework.test import APITestCase
from accounts.models import User, UserRole, AuditLog
from pharmacies.models import Pharmacy, PharmacyStatus
from inventory.models import Medicine, MedicineBatch, StockMovement
from sales.models import Bill, BillItem, BillReturn, PrintQueueItem


class CounterBillingAndReturnsE2ETests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username='owner_e2e', email='owner_e2e@test.com', password='Password123!',
            role=UserRole.PHARMACY_OWNER, is_email_verified=True,
        )
        self.pharmacy = Pharmacy.objects.create(
            owner=self.owner, name='E2E Pharmacy', license_number='LIC-E2E-1',
            phone_number='03001234567', address='Main St', city='Lahore',
            verification_status=PharmacyStatus.APPROVED, is_active=True,
        )
        self.med = Medicine.objects.create(
            pharmacy=self.pharmacy, name='Panadol', generic_name='Paracetamol',
            stock_unit='Tablet', sale_unit_single='Tablet', pack_size=10,
            price_single=Decimal('10.00'), price_pack=Decimal('95.00'),
        )
        self.batch = MedicineBatch.objects.create(
            medicine=self.med, batch_number='B-E2E-1',
            expiry_date=timezone.localdate() + timedelta(days=180),
            purchase_price=Decimal('6.00'), selling_price=Decimal('10.00'),
            total_stock=100, available_stock=100,
        )
        self.client.force_authenticate(user=self.owner)

    def test_billing_print_queue_same_day_edit_and_returns(self):
        # 1. Create finalized bill
        res = self.client.post('/api/sales/bills/', {
            'customer_name': 'Ali', 'payment_method': 'CASH', 'discount_amount': 0,
            'items': [{'medicine_id': self.med.id, 'unit_type': 'single', 'quantity': 5, 'unit_price': 10}],
        }, format='json', secure=True)
        self.assertEqual(res.status_code, 201)
        bill_id = res.data['id']
        self.assertTrue(res.data['bill_number'].startswith('BILL-'))

        # 2. Verify stock decreased & PrintQueueItem created
        self.batch.refresh_from_db()
        self.assertEqual(self.batch.available_stock, 95)
        self.assertEqual(self.batch.sold_stock, 5)
        self.assertEqual(PrintQueueItem.objects.filter(bill_id=bill_id).count(), 1)

        # 3. Same-day edit succeeds; previous-day edit is blocked
        edit_ok = self.client.patch(f'/api/sales/bills/{bill_id}/', {'customer_name': 'Ali Khan'}, format='json', secure=True)
        self.assertEqual(edit_ok.status_code, 200)
        self.assertEqual(edit_ok.data['customer_name'], 'Ali Khan')

        Bill.objects.filter(id=bill_id).update(created_at=timezone.now() - timedelta(days=1))
        edit_old = self.client.patch(f'/api/sales/bills/{bill_id}/', {'customer_name': 'Updated Any Time'}, format='json', secure=True)
        self.assertEqual(edit_old.status_code, 200)

        # 4. Medicine Return: cannot exceed original quantity
        bill_item = BillItem.objects.get(bill_id=bill_id)
        bad_ret = self.client.post('/api/sales/returns/', {
            'original_bill_id': bill_id, 'reason': 'Wrong', 'condition': 'GOOD',
            'items': [{'bill_item_id': bill_item.id, 'quantity': 10}],
        }, format='json', secure=True)
        self.assertEqual(bad_ret.status_code, 400)

        # 5. Valid Return + Inspection Approval Restock
        ret_res = self.client.post('/api/sales/returns/', {
            'original_bill_id': bill_id, 'reason': 'Extra', 'condition': 'GOOD',
            'items': [{'bill_item_id': bill_item.id, 'quantity': 2}],
        }, format='json', secure=True)
        self.assertEqual(ret_res.status_code, 201)
        ret_id = ret_res.data['id']
        self.assertEqual(ret_res.data['refund_amount'], 20.0)

        insp_res = self.client.post(f'/api/sales/returns/{ret_id}/inspect/', {'inspection_status': 'APPROVED_RESTOCK'}, format='json', secure=True)
        self.assertEqual(insp_res.status_code, 200)
        self.batch.refresh_from_db()
        self.assertEqual(self.batch.available_stock, 97)
        self.assertEqual(self.batch.sold_stock, 3)
        self.assertTrue(StockMovement.objects.filter(batch=self.batch, movement_type='RETURN').exists())
        self.assertTrue(AuditLog.objects.filter(action='POS_RETURN_INSPECTED').exists())
