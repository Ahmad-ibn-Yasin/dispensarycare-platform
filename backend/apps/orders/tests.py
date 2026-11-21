from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from accounts.models import User
from pharmacies.models import Pharmacy, PharmacyStatus
from inventory.models import Medicine, MedicineBatch, StockMovement
from orders.models import Order, OrderItem, OrderStatusHistory


class OrderWorkflowAndConcurrencyTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Pharmacy A (Alpha Pharmacy)
        self.owner_a = User.objects.create_user(
            username='owner_alpha',
            email='alpha@test.com',
            password='OwnerPass123!',
            role='PHARMACY_OWNER',
            is_email_verified=True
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
            role='PHARMACY_OWNER',
            is_email_verified=True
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

        # Customer (Verified)
        self.customer = User.objects.create_user(
            username='patient_tariq',
            email='tariq@test.com',
            password='CustomerPass123!',
            role='CUSTOMER',
            phone_number='03009998877',
            city='Mianwali',
            is_email_verified=True
        )

        # Customer (Unverified email)
        self.unverified_customer = User.objects.create_user(
            username='unverified_user',
            email='unverified@test.com',
            password='CustomerPass123!',
            role='CUSTOMER',
            phone_number='03001239876',
            city='Mianwali',
            is_email_verified=False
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

    def test_unverified_customer_blocked_from_ordering(self):
        """Customers who have not completed email verification must not be allowed to place orders."""
        self.client.force_authenticate(user=self.unverified_customer)
        response = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy_a.id,
            'fulfillment_type': 'PICKUP',
            'contact_phone': '03001239876',
            'items': [{'batch_id': self.batch_a.id, 'quantity': 1}]
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertIn('verify your email', response.data['detail'])

    def test_customer_order_placement_creates_pending_phone_confirmation(self):
        """Customer placing an order creates it in PENDING_PHONE_CONFIRMATION status with confirmed phone."""
        self.client.force_authenticate(user=self.customer)
        response = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy_a.id,
            'fulfillment_type': 'PICKUP',
            'contact_phone': '03009998877',
            'customer_notes': 'Please call before 5pm',
            'items': [
                {'batch_id': self.batch_a.id, 'quantity': 3}
            ]
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['status'], 'PENDING_PHONE_CONFIRMATION')
        self.assertEqual(response.data['call_outcome'], 'PENDING')
        self.assertEqual(response.data['contact_phone'], '03009998877')
        self.assertEqual(response.data['total_amount'], '1050.00')

        # Stock is not reserved until phone confirmation succeeds
        self.batch_a.refresh_from_db()
        self.assertEqual(self.batch_a.available_stock, 50)
        self.assertEqual(self.batch_a.reserved_stock, 0)

        # Audit history logged
        order_id = response.data['id']
        history_count = OrderStatusHistory.objects.filter(order_id=order_id).count()
        self.assertTrue(history_count >= 1)

    def test_pharmacy_cannot_accept_order_without_phone_confirmation(self):
        """Security Invariant: Pharmacy staff cannot accept or complete an unconfirmed phone order."""
        # 1. Place order
        self.client.force_authenticate(user=self.customer)
        order_res = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy_a.id,
            'fulfillment_type': 'PICKUP',
            'contact_phone': '03009998877',
            'items': [{'batch_id': self.batch_a.id, 'quantity': 2}]
        }, format='json')
        order_id = order_res.data['id']

        # 2. Pharmacy attempts to accept immediately without recording confirmation call
        self.client.force_authenticate(user=self.owner_a)
        action_res = self.client.post(f'/api/orders/{order_id}/action/', {'action': 'ACCEPT'})
        self.assertEqual(action_res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('phone number has not been confirmed', action_res.data['detail'])

    def test_phone_call_outcome_recording_and_stock_reservation(self):
        """Recording a successful phone confirmation call moves order to CONFIRMED and atomically reserves stock."""
        # 1. Place order
        self.client.force_authenticate(user=self.customer)
        order_res = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy_a.id,
            'fulfillment_type': 'PICKUP',
            'contact_phone': '03009998877',
            'items': [{'batch_id': self.batch_a.id, 'quantity': 5}]
        }, format='json')
        order_id = order_res.data['id']

        # 2. Staff records call attempt with NO_ANSWER first
        self.client.force_authenticate(user=self.owner_a)
        call_1 = self.client.post(f'/api/orders/{order_id}/record-call/', {
            'call_outcome': 'NO_ANSWER',
            'call_notes': 'First ring, patient did not pick up.'
        })
        self.assertEqual(call_1.status_code, status.HTTP_200_OK)
        self.assertEqual(call_1.data['call_attempts'], 1)
        self.assertEqual(call_1.data['status'], 'PENDING_PHONE_CONFIRMATION')

        # Stock is still unreserved
        self.batch_a.refresh_from_db()
        self.assertEqual(self.batch_a.available_stock, 50)

        # 3. Staff calls again and records CONFIRMED
        call_2 = self.client.post(f'/api/orders/{order_id}/record-call/', {
            'call_outcome': 'CONFIRMED',
            'call_notes': 'Spoke with Tariq. Confirmed Pickup at 4 PM.'
        })
        self.assertEqual(call_2.status_code, status.HTTP_200_OK)
        self.assertEqual(call_2.data['status'], 'CONFIRMED')
        self.assertEqual(call_2.data['call_attempts'], 2)
        self.assertEqual(call_2.data['phone_confirmed_by_username'], 'owner_alpha')

        # 4. Stock must now be atomically reserved
        self.batch_a.refresh_from_db()
        self.assertEqual(self.batch_a.available_stock, 45)  # 50 - 5
        self.assertEqual(self.batch_a.reserved_stock, 5)

        # Verify StockMovement record
        movement = StockMovement.objects.filter(
            batch=self.batch_a,
            movement_type='ORDER_RESERVED'
        ).first()
        self.assertIsNotNone(movement)
        self.assertEqual(movement.quantity, -5)

    def test_customer_cancelled_on_call_sets_cancelled_and_releases_stock(self):
        """When staff records CUSTOMER_CANCELLED on phone call, order is cancelled without reserving stock."""
        self.client.force_authenticate(user=self.customer)
        order_res = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy_a.id,
            'fulfillment_type': 'PICKUP',
            'contact_phone': '03009998877',
            'items': [{'batch_id': self.batch_a.id, 'quantity': 10}]
        }, format='json')
        order_id = order_res.data['id']

        self.client.force_authenticate(user=self.owner_a)
        call_res = self.client.post(f'/api/orders/{order_id}/record-call/', {
            'call_outcome': 'CUSTOMER_CANCELLED',
            'call_notes': 'Patient changed mind, doctor switched prescription.'
        })
        self.assertEqual(call_res.status_code, status.HTTP_200_OK)
        self.assertEqual(call_res.data['status'], 'CANCELLED')

        self.batch_a.refresh_from_db()
        self.assertEqual(self.batch_a.available_stock, 50)
        self.assertEqual(self.batch_a.reserved_stock, 0)

    def test_full_lifecycle_confirm_prepare_ready_complete(self):
        """Complete lifecycle: PENDING_PHONE_CONFIRMATION -> CONFIRMED -> PREPARING -> READY_FOR_PICKUP -> COMPLETED."""
        # 1. Order
        self.client.force_authenticate(user=self.customer)
        order_res = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy_a.id,
            'fulfillment_type': 'PICKUP',
            'contact_phone': '03009998877',
            'items': [{'batch_id': self.batch_a.id, 'quantity': 4}]
        }, format='json')
        order_id = order_res.data['id']

        # 2. Staff Confirms via call
        self.client.force_authenticate(user=self.owner_a)
        self.client.post(f'/api/orders/{order_id}/record-call/', {
            'call_outcome': 'CONFIRMED',
            'call_notes': 'Patient confirmed order.'
        })

        # 3. Staff Prepares
        prep_res = self.client.post(f'/api/orders/{order_id}/action/', {'action': 'PREPARE'})
        self.assertEqual(prep_res.status_code, status.HTTP_200_OK)
        self.assertEqual(prep_res.data['status'], 'PREPARING')

        # 4. Ready
        ready_res = self.client.post(f'/api/orders/{order_id}/action/', {'action': 'READY'})
        self.assertEqual(ready_res.status_code, status.HTTP_200_OK)
        self.assertEqual(ready_res.data['status'], 'READY_FOR_PICKUP')

        # 5. Handover and Cash Completion
        complete_res = self.client.post(f'/api/orders/{order_id}/action/', {'action': 'COMPLETE'})
        self.assertEqual(complete_res.status_code, status.HTTP_200_OK)
        self.assertEqual(complete_res.data['status'], 'COMPLETED')
        self.assertEqual(complete_res.data['payment_status'], 'PAID')

        # Verify final stock numbers
        self.batch_a.refresh_from_db()
        self.assertEqual(self.batch_a.available_stock, 46)  # 50 - 4
        self.assertEqual(self.batch_a.reserved_stock, 0)
        self.assertEqual(self.batch_a.sold_stock, 4)

    def test_cross_pharmacy_isolation(self):
        """Owner B cannot record call or modify Pharmacy A's orders."""
        self.client.force_authenticate(user=self.customer)
        order_res = self.client.post('/api/orders/', {
            'pharmacy_id': self.pharmacy_a.id,
            'fulfillment_type': 'PICKUP',
            'contact_phone': '03009998877',
            'items': [{'batch_id': self.batch_a.id, 'quantity': 2}]
        }, format='json')
        order_id = order_res.data['id']

        # Owner B attempts to record call
        self.client.force_authenticate(user=self.owner_b)
        call_res = self.client.post(f'/api/orders/{order_id}/record-call/', {
            'call_outcome': 'CONFIRMED'
        })
        self.assertEqual(call_res.status_code, status.HTTP_404_NOT_FOUND)
