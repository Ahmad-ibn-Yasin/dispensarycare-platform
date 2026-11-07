from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from accounts.models import User
from pharmacies.models import Pharmacy, PharmacyStatus
from inventory.models import Medicine, MedicineBatch, StockMovement
from orders.models import Order, OrderItem


class OrderWorkflowAndConcurrencyTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Pharmacy A (Alpha Pharmacy)
        self.owner_a = User.objects.create_user(
            username='owner_alpha',
            email='alpha@test.com',
            password='OwnerPass123!',
            role='PHARMACY_OWNER'
        )
        self.pharmacy_a = Pharmacy.objects.create(
            owner=self.owner_a,
            name='Alpha Pharmacy',
            license_number='LIC-ALPHA-777',
            verification_status=PharmacyStatus.APPROVED,
            phone_number='03001112222',
            address='123 Hospital Road',
            city='Mianwali',
            is_active=True
        )

        # Pharmacy B (Beta Pharmacy)
        self.owner_b = User.objects.create_user(
            username='owner_beta',
            email='beta@test.com',
            password='OwnerPass123!',
            role='PHARMACY_OWNER'
        )
        self.pharmacy_b = Pharmacy.objects.create(
            owner=self.owner_b,
            name='Beta Pharmacy',
            license_number='LIC-BETA-888',
            verification_status=PharmacyStatus.APPROVED,
            phone_number='03003334444',
            address='456 Mall Road',
            city='Lahore',
            is_active=True
        )

        # Customer
        self.customer = User.objects.create_user(
            username='patient_tariq',
            email='tariq@test.com',
            password='CustomerPass123!',
            role='CUSTOMER',
            phone_number='03009998877'
        )

        # Medicine & Batch for Pharmacy A
        self.med_a = Medicine.objects.create(
            pharmacy=self.pharmacy_a,
            name='Augmentin 625mg',
            generic_name='Amoxicillin + Clavulanic Acid',
            strength='625mg',
            form='TABLET',
            is_active=True
        )
        self.batch_a = MedicineBatch.objects.create(
            medicine=self.med_a,
            batch_number='BN-AUG-99',
            expiry_date='2027-12-01',
            purchase_price=280.00,
            selling_price=350.00,
            total_stock=50,
            available_stock=50,
            reserved_stock=0,
            sold_stock=0,
            is_active=True
        )

    def test_customer_can_place_order_in_pending_status(self):
        """Customer should be able to submit an order with eligible items."""
        self.client.force_authenticate(user=self.customer)
        response = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy_a.id,
            'fulfillment_type': 'PICKUP',
            'contact_phone': '03009998877',
            'customer_notes': 'Please pack carefully',
            'items': [
                {'batch_id': self.batch_a.id, 'quantity': 3}
            ]
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['status'], 'PENDING')
        self.assertEqual(response.data['total_amount'], '1050.00')

        # Stock is NOT yet reserved when PENDING; it reserves upon pharmacy ACCEPT
        self.batch_a.refresh_from_db()
        self.assertEqual(self.batch_a.available_stock, 50)
        self.assertEqual(self.batch_a.reserved_stock, 0)

    def test_cannot_order_more_than_available_stock(self):
        """Order must be rejected if requested quantity exceeds available stock."""
        self.client.force_authenticate(user=self.customer)
        response = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy_a.id,
            'fulfillment_type': 'PICKUP',
            'items': [
                {'batch_id': self.batch_a.id, 'quantity': 55}  # Only 50 available
            ]
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('Insufficient available stock', response.data['detail'])

    def test_pharmacy_owner_accepts_order_atomically_reserving_stock(self):
        """Accepting an order must atomically lock batch, decrement available and increment reserved stock."""
        # 1. Customer places order
        self.client.force_authenticate(user=self.customer)
        order_res = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy_a.id,
            'fulfillment_type': 'PICKUP',
            'items': [{'batch_id': self.batch_a.id, 'quantity': 5}]
        }, format='json')
        order_id = order_res.data['id']

        # 2. Pharmacy A Owner accepts
        self.client.force_authenticate(user=self.owner_a)
        action_res = self.client.post(f'/api/orders/{order_id}/action/', {
            'action': 'ACCEPT'
        })
        self.assertEqual(action_res.status_code, status.HTTP_200_OK)
        self.assertEqual(action_res.data['status'], 'ACCEPTED')

        # 3. Verify 4-state batch concurrency
        self.batch_a.refresh_from_db()
        self.assertEqual(self.batch_a.available_stock, 45)  # 50 - 5
        self.assertEqual(self.batch_a.reserved_stock, 5)   # 0 + 5
        self.assertEqual(self.batch_a.sold_stock, 0)

        # 4. Verify StockMovement audit log
        movement = StockMovement.objects.filter(
            batch=self.batch_a,
            movement_type='ORDER_RESERVED'
        ).first()
        self.assertIsNotNone(movement)
        self.assertEqual(movement.quantity, -5)
        self.assertEqual(movement.balance_after, 45)

    def test_rejection_releases_reserved_stock_back_to_available(self):
        """Rejecting an already accepted order must return reserved stock to available stock."""
        # Place and accept order
        self.client.force_authenticate(user=self.customer)
        order_res = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy_a.id,
            'items': [{'batch_id': self.batch_a.id, 'quantity': 10}]
        }, format='json')
        order_id = order_res.data['id']

        self.client.force_authenticate(user=self.owner_a)
        self.client.post(f'/api/orders/{order_id}/action/', {'action': 'ACCEPT'})

        self.batch_a.refresh_from_db()
        self.assertEqual(self.batch_a.available_stock, 40)
        self.assertEqual(self.batch_a.reserved_stock, 10)

        # Now Pharmacy Owner rejects the order
        reject_res = self.client.post(f'/api/orders/{order_id}/action/', {
            'action': 'REJECT',
            'rejection_reason': 'Medicine damaged during packaging'
        })
        self.assertEqual(reject_res.status_code, status.HTTP_200_OK)
        self.assertEqual(reject_res.data['status'], 'REJECTED')

        # Stock must be completely restored!
        self.batch_a.refresh_from_db()
        self.assertEqual(self.batch_a.available_stock, 50)
        self.assertEqual(self.batch_a.reserved_stock, 0)

        # StockMovement ORDER_RELEASED must exist
        release_mov = StockMovement.objects.filter(
            batch=self.batch_a,
            movement_type='ORDER_RELEASED'
        ).first()
        self.assertIsNotNone(release_mov)
        self.assertEqual(release_mov.quantity, 10)
        self.assertEqual(release_mov.balance_after, 50)

    def test_order_completion_converts_reserved_to_sold_and_marks_paid(self):
        """Completing an order moves reserved stock to sold stock and sets payment_status='PAID'."""
        self.client.force_authenticate(user=self.customer)
        order_res = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy_a.id,
            'items': [{'batch_id': self.batch_a.id, 'quantity': 4}]
        }, format='json')
        order_id = order_res.data['id']

        self.client.force_authenticate(user=self.owner_a)
        self.client.post(f'/api/orders/{order_id}/action/', {'action': 'ACCEPT'})
        self.client.post(f'/api/orders/{order_id}/action/', {'action': 'READY'})

        complete_res = self.client.post(f'/api/orders/{order_id}/action/', {'action': 'COMPLETE'})
        self.assertEqual(complete_res.status_code, status.HTTP_200_OK)
        self.assertEqual(complete_res.data['status'], 'COMPLETED')
        self.assertEqual(complete_res.data['payment_status'], 'PAID')

        self.batch_a.refresh_from_db()
        self.assertEqual(self.batch_a.available_stock, 46)
        self.assertEqual(self.batch_a.reserved_stock, 0)
        self.assertEqual(self.batch_a.sold_stock, 4)

    def test_cross_pharmacy_isolation_cannot_view_or_accept_other_pharmacy_orders(self):
        """Owner B must not be able to view or accept orders belonging to Pharmacy A."""
        self.client.force_authenticate(user=self.customer)
        order_res = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy_a.id,
            'items': [{'batch_id': self.batch_a.id, 'quantity': 2}]
        }, format='json')
        order_id = order_res.data['id']

        # Owner B attempts to accept Pharmacy A's order
        self.client.force_authenticate(user=self.owner_b)
        response = self.client.post(f'/api/orders/{order_id}/action/', {'action': 'ACCEPT'})
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

        # Owner B checks their pharmacy orders list
        list_res = self.client.get('/api/orders/pharmacy-orders/')
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        order_ids = [o['id'] for o in list_res.data.get('results', list_res.data)]
        self.assertNotIn(order_id, order_ids)
