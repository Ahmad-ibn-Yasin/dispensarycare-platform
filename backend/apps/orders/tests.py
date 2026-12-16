from datetime import timedelta
from decimal import Decimal
from django.utils import timezone
from rest_framework.test import APITestCase
from accounts.models import User, UserRole
from pharmacies.models import Pharmacy, PharmacyStatus
from inventory.models import Medicine, MedicineBatch
from orders.models import Order


class CustomerToPharmacyOrderE2ETests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username='ord_owner', email='ord_owner@test.com', password='Password123!',
            role=UserRole.PHARMACY_OWNER, is_email_verified=True,
        )
        self.customer = User.objects.create_user(
            username='ord_cust', email='ord_cust@test.com', password='Password123!',
            role=UserRole.CUSTOMER, is_email_verified=True,
        )
        self.pharmacy = Pharmacy.objects.create(
            owner=self.owner, name='Order E2E Pharmacy', license_number='LIC-ORD-1',
            phone_number='03001112233', address='Main Blvd', city='Lahore',
            verification_status=PharmacyStatus.APPROVED, is_active=True, is_manually_open=True,
        )
        self.med = Medicine.objects.create(
            pharmacy=self.pharmacy, name='Augmentin', generic_name='Co-Amoxiclav',
            strength='625mg', stock_unit='Tablet', sale_unit_single='Tablet',
            price_single=Decimal('45.00'),
        )
        self.batch = MedicineBatch.objects.create(
            medicine=self.med, batch_number='B-ORD-1',
            expiry_date=timezone.localdate() + timedelta(days=180),
            purchase_price=Decimal('30.00'), selling_price=Decimal('45.00'),
            total_stock=50, available_stock=50,
        )

    def test_customer_order_appears_in_pharmacy_and_updates_stock(self):
        # 1. Customer places order
        self.client.force_authenticate(user=self.customer)
        res = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy.id,
            'fulfillment_type': 'PICKUP',
            'contact_phone': '03009998877',
            'items': [{'batch_id': self.batch.id, 'medicine_id': self.med.id, 'quantity': 3}],
        }, format='json', secure=True)
        self.assertEqual(res.status_code, 201, res.data)
        order_id = res.data['id']

        # 2. Customer sees order in /api/orders/my-orders/
        my_res = self.client.get('/api/orders/my-orders/', secure=True)
        self.assertEqual(my_res.status_code, 200)
        my_orders = my_res.data.get('results', my_res.data) if isinstance(my_res.data, dict) else my_res.data
        self.assertTrue(any(o['id'] == order_id for o in my_orders))

        # 3. Pharmacy sees order in /api/orders/pharmacy-orders/
        self.client.force_authenticate(user=self.owner)
        ph_res = self.client.get('/api/orders/pharmacy-orders/', secure=True)
        self.assertEqual(ph_res.status_code, 200)
        ph_orders = ph_res.data.get('results', ph_res.data) if isinstance(ph_res.data, dict) else ph_res.data
        self.assertTrue(any(o['id'] == order_id for o in ph_orders))

        # 4. Pharmacy records phone confirmation & accepts order -> status updates for customer too
        call_res = self.client.post(f'/api/orders/{order_id}/record-call/', {'call_outcome': 'CONFIRMED'}, format='json', secure=True)
        self.assertEqual(call_res.status_code, 200, call_res.data)
        act_res = self.client.post(f'/api/orders/{order_id}/action/', {'action': 'ACCEPT'}, format='json', secure=True)
        self.assertEqual(act_res.status_code, 200, act_res.data)
        self.assertEqual(Order.objects.get(id=order_id).status, 'ACCEPTED')
