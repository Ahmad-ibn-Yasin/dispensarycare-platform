from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db import transaction
from django.utils import timezone
from decimal import Decimal
from .models import Order, OrderItem, OrderStatusHistory
from .serializers import (
    OrderSerializer,
    OrderCreateSerializer,
    RecordCallOutcomeSerializer
)
from inventory.models import MedicineBatch, StockMovement
from pharmacies.models import Pharmacy, PharmacyEmployee
from accounts.models import AuditLog


def get_user_pharmacy(user):
    """Helper to extract Pharmacy for an Owner or Employee."""
    if not user.is_authenticated:
        return None
    if user.role == 'PHARMACY_OWNER':
        try:
            return user.pharmacy
        except Pharmacy.DoesNotExist:
            return None
    if user.role == 'PHARMACY_EMPLOYEE':
        try:
            employee = PharmacyEmployee.objects.get(user=user)
            return employee.pharmacy
        except PharmacyEmployee.DoesNotExist:
            return None
    return None


class OrderCreateView(APIView):
    """
    Customer Order Placement.
    Enforces email verification, active account status, pharmacy approval & non-suspension.
    Initializes order in PENDING_PHONE_CONFIRMATION status.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if not getattr(request.user, 'is_email_verified', False):
            return Response(
                {'detail': 'Please verify your email address via OTP before placing orders.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if getattr(request.user, 'is_suspended', False):
            return Response(
                {'detail': 'Your account has been suspended. Please contact customer support.'},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = OrderCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        pharmacy_id = data['pharmacy_id']

        try:
            pharmacy = Pharmacy.objects.get(
                id=pharmacy_id, 
                verification_status='APPROVED',
                is_active=True,
                is_suspended=False
            )
        except Pharmacy.DoesNotExist:
            return Response(
                {'detail': 'Pharmacy does not exist, is unapproved, or is temporarily suspended.'},
                status=status.HTTP_404_NOT_FOUND
            )

        items_data = data['items']
        batch_ids = [item['batch_id'] for item in items_data]

        with transaction.atomic():
            batches = {
                b.id: b for b in MedicineBatch.objects.select_for_update().filter(
                    id__in=batch_ids,
                    medicine__pharmacy=pharmacy,
                    is_active=True
                ).select_related('medicine')
            }

            if len(batches) != len(items_data):
                return Response(
                    {'detail': 'One or more selected medicine batches are unavailable or belong to a different pharmacy.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            total_amount = Decimal('0.00')
            order_items_to_create = []

            for item_input in items_data:
                batch = batches[item_input['batch_id']]
                qty = item_input['quantity']

                if batch.available_stock < qty:
                    return Response(
                        {
                            'detail': f'Insufficient available stock for "{batch.medicine.name}". '
                                      f'Requested: {qty}, Available: {batch.available_stock}.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                unit_price = batch.selling_price
                subtotal = unit_price * qty
                total_amount += subtotal

                order_items_to_create.append({
                    'batch': batch,
                    'medicine_name': f"{batch.medicine.name} ({batch.medicine.strength})",
                    'quantity': qty,
                    'unit_price': unit_price,
                    'subtotal': subtotal
                })

            if not pharmacy.is_currently_open:
                transaction.set_rollback(True)
                return Response(
                    {'detail': f'{pharmacy.name} is currently closed and not accepting new orders.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Create Order in PENDING_PHONE_CONFIRMATION status
            order = Order.objects.create(
                order_number=Order.generate_order_number(),
                pharmacy=pharmacy,
                customer=request.user,
                fulfillment_type=data.get('fulfillment_type', 'PICKUP'),
                status='PENDING_PHONE_CONFIRMATION',
                payment_method='CASH_ON_HANDOVER',
                payment_status='UNPAID',
                delivery_address=data.get('delivery_address', ''),
                delivery_city=data.get('delivery_city', ''),
                contact_phone=data.get('contact_phone', request.user.phone_number or ''),
                customer_notes=data.get('customer_notes', ''),
                total_amount=total_amount,
                call_outcome='PENDING'
            )

            # Create OrderItems
            for item in order_items_to_create:
                OrderItem.objects.create(
                    order=order,
                    batch=item['batch'],
                    medicine_name=item['medicine_name'],
                    quantity=item['quantity'],
                    unit_price=item['unit_price'],
                    subtotal=item['subtotal']
                )

            # Record initial status history
            OrderStatusHistory.objects.create(
                order=order,
                status='PENDING_PHONE_CONFIRMATION',
                changed_by=request.user,
                notes='Order placed online. Awaiting pharmacy verification call.'
            )

            AuditLog.log(
                action='ORDER_CREATED',
                user=request.user,
                pharmacy=pharmacy,
                target_type='ORDER',
                target_id=str(order.id),
                details={
                    'order_number': order.order_number,
                    'total_amount': str(total_amount),
                    'contact_phone': order.contact_phone
                },
                ip_address=request.META.get('REMOTE_ADDR')
            )

            return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class CustomerOrderListView(generics.ListAPIView):
    """List all orders placed by the authenticated customer."""
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(customer=self.request.user).select_related('pharmacy').prefetch_related('items', 'status_history')


class PharmacyOrderListView(generics.ListAPIView):
    """List all orders received by the authenticated pharmacy staff."""
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        pharmacy = get_user_pharmacy(self.request.user)
        if not pharmacy:
            return Order.objects.none()
        
        qs = Order.objects.filter(pharmacy=pharmacy)
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)

        return qs.select_related('customer', 'pharmacy', 'phone_confirmed_by').prefetch_related('items', 'status_history')


class OrderDetailView(generics.RetrieveAPIView):
    """Retrieve full details of an order."""
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'SUPERADMIN':
            return Order.objects.all().select_related('customer', 'pharmacy', 'phone_confirmed_by').prefetch_related('items', 'status_history')

        pharmacy = get_user_pharmacy(user)
        if pharmacy:
            return Order.objects.filter(pharmacy=pharmacy).select_related('customer', 'pharmacy', 'phone_confirmed_by').prefetch_related('items', 'status_history')

        return Order.objects.filter(customer=user).select_related('customer', 'pharmacy', 'phone_confirmed_by').prefetch_related('items', 'status_history')


class RecordCallOutcomeView(APIView):
    """
    Pharmacy Order Verification Call Terminal:
    Records the outcome of calling the customer's explicitly provided phone number.
    Only when outcome is CONFIRMED does the order move to CONFIRMED and atomically reserve stock.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        pharmacy = get_user_pharmacy(request.user)
        if not pharmacy and request.user.role != 'SUPERADMIN':
            return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

        # RBAC Check for Pharmacy Employees
        if request.user.role == 'PHARMACY_EMPLOYEE':
            try:
                emp = PharmacyEmployee.objects.get(user=request.user)
                if not emp.has_perm('can_confirm_phone_orders') and not emp.has_perm('can_manage_orders'):
                    return Response(
                        {'detail': 'You do not have permission to verify phone orders.'},
                        status=status.HTTP_403_FORBIDDEN
                    )
            except PharmacyEmployee.DoesNotExist:
                return Response({'detail': 'Employee record not found.'}, status=status.HTTP_403_FORBIDDEN)

        serializer = RecordCallOutcomeSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        outcome = serializer.validated_data['call_outcome']
        notes = serializer.validated_data.get('call_notes', '').strip()

        with transaction.atomic():
            try:
                if request.user.role == 'SUPERADMIN':
                    order = Order.objects.select_for_update().get(id=pk)
                else:
                    order = Order.objects.select_for_update().get(id=pk, pharmacy=pharmacy)
            except Order.DoesNotExist:
                return Response({'detail': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

            order.call_attempts += 1
            order.call_notes = notes
            order.call_outcome = outcome

            if outcome == 'CONFIRMED':
                # Order items and batch locking
                order_items = list(order.items.select_related('batch').all())
                batch_ids = [item.batch.id for item in order_items]
                locked_batches = {
                    b.id: b for b in MedicineBatch.objects.select_for_update().filter(id__in=batch_ids)
                }

                # Check inventory availability before confirming and reserving
                if order.status in ['PENDING_PHONE_CONFIRMATION', 'PENDING']:
                    for item in order_items:
                        batch = locked_batches[item.batch.id]
                        if batch.available_stock < item.quantity:
                            return Response(
                                {
                                    'detail': f'Cannot confirm order: insufficient available stock for {batch.medicine.name}. '
                                              f'Available: {batch.available_stock}, Needed: {item.quantity}.'
                                },
                                status=status.HTTP_400_BAD_REQUEST
                            )

                    # Atomically reserve stock
                    for item in order_items:
                        batch = locked_batches[item.batch.id]
                        batch.available_stock -= item.quantity
                        batch.reserved_stock += item.quantity
                        batch.save()

                        StockMovement.objects.create(
                            pharmacy=order.pharmacy,
                            batch=batch,
                            movement_type='ORDER_RESERVED',
                            quantity=-item.quantity,
                            balance_after=batch.available_stock,
                            reference_id=order.order_number,
                            notes=f'Stock reserved upon phone confirmation for order {order.order_number}',
                            performed_by=request.user
                        )

                order.phone_confirmed_by = request.user
                order.phone_confirmed_at = timezone.now()
                order.status = 'CONFIRMED'
                order.save()

                history_notes = f'Customer confirmed order over phone. {notes}'.strip()
                OrderStatusHistory.objects.create(
                    order=order,
                    status='CONFIRMED',
                    changed_by=request.user,
                    notes=history_notes
                )

                AuditLog.log(
                    action='ORDER_PHONE_CONFIRMED',
                    user=request.user,
                    pharmacy=order.pharmacy,
                    target_type='ORDER',
                    target_id=str(order.id),
                    details={
                        'order_number': order.order_number,
                        'call_outcome': outcome,
                        'call_attempts': order.call_attempts,
                        'notes': notes
                    },
                    ip_address=request.META.get('REMOTE_ADDR')
                )

            elif outcome == 'CUSTOMER_CANCELLED':
                # If stock was already reserved, release it back
                if order.status in ['CONFIRMED', 'ACCEPTED', 'PREPARING']:
                    order_items = list(order.items.select_related('batch').all())
                    batch_ids = [item.batch.id for item in order_items]
                    locked_batches = {
                        b.id: b for b in MedicineBatch.objects.select_for_update().filter(id__in=batch_ids)
                    }
                    for item in order_items:
                        batch = locked_batches[item.batch.id]
                        batch.reserved_stock -= item.quantity
                        batch.available_stock += item.quantity
                        batch.save()

                        StockMovement.objects.create(
                            pharmacy=order.pharmacy,
                            batch=batch,
                            movement_type='ORDER_RELEASED',
                            quantity=item.quantity,
                            balance_after=batch.available_stock,
                            reference_id=order.order_number,
                            notes=f'Stock released: customer declined during phone verification',
                            performed_by=request.user
                        )

                order.status = 'CANCELLED'
                order.rejection_reason = f'Customer declined on verification call: {notes}'.strip()
                order.save()

                OrderStatusHistory.objects.create(
                    order=order,
                    status='CANCELLED',
                    changed_by=request.user,
                    notes=f'Customer cancelled during confirmation call. Notes: {notes}'.strip()
                )

                AuditLog.log(
                    action='ORDER_CANCELLED_ON_CALL',
                    user=request.user,
                    pharmacy=order.pharmacy,
                    target_type='ORDER',
                    target_id=str(order.id),
                    details={'order_number': order.order_number, 'notes': notes},
                    ip_address=request.META.get('REMOTE_ADDR')
                )

            else:
                # NO_ANSWER, WRONG_NUMBER, UNABLE_TO_REACH
                order.save()

                OrderStatusHistory.objects.create(
                    order=order,
                    status=order.status,
                    changed_by=request.user,
                    notes=f'Call attempt #{order.call_attempts} outcome: {outcome}. {notes}'.strip()
                )

                AuditLog.log(
                    action='ORDER_CALL_ATTEMPT',
                    user=request.user,
                    pharmacy=order.pharmacy,
                    target_type='ORDER',
                    target_id=str(order.id),
                    details={
                        'order_number': order.order_number,
                        'call_outcome': outcome,
                        'call_attempts': order.call_attempts
                    },
                    ip_address=request.META.get('REMOTE_ADDR')
                )

            return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)


class OrderActionView(APIView):
    """
    Pharmacy Order Decision & Concurrency Execution Engine:
    Handles ACCEPT, REJECT, PREPARE, READY, COMPLETE, and CANCEL.
    Guarantees that unconfirmed orders cannot be accepted or completed without phone confirmation.
    Guarantees atomic stock reservation and release using select_for_update.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        pharmacy = get_user_pharmacy(request.user)
        if not pharmacy and request.user.role != 'SUPERADMIN':
            return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

        # RBAC Check for Pharmacy Employees
        if request.user.role == 'PHARMACY_EMPLOYEE':
            try:
                emp = PharmacyEmployee.objects.get(user=request.user)
                if not emp.has_perm('can_manage_orders'):
                    return Response(
                        {'detail': 'You do not have permission to manage pharmacy orders.'},
                        status=status.HTTP_403_FORBIDDEN
                    )
            except PharmacyEmployee.DoesNotExist:
                return Response({'detail': 'Employee record not found.'}, status=status.HTTP_403_FORBIDDEN)

        action = request.data.get('action', '').upper()
        rejection_reason = request.data.get('rejection_reason', '')

        with transaction.atomic():
            try:
                if request.user.role == 'SUPERADMIN':
                    order = Order.objects.select_for_update().get(id=pk)
                else:
                    order = Order.objects.select_for_update().get(id=pk, pharmacy=pharmacy)
            except Order.DoesNotExist:
                return Response({'detail': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

            order_items = list(order.items.select_related('batch').all())
            batch_ids = [item.batch.id for item in order_items]
            locked_batches = {
                b.id: b for b in MedicineBatch.objects.select_for_update().filter(id__in=batch_ids)
            }

            # Security Invariant: Phone confirmation must occur before progressing
            if action in ['ACCEPT', 'PREPARE', 'READY', 'COMPLETE']:
                if order.call_outcome != 'CONFIRMED' and order.status == 'PENDING_PHONE_CONFIRMATION':
                    return Response(
                        {
                            'detail': 'Customer phone number has not been confirmed yet. '
                                      'Please record a successful phone confirmation call before processing this order.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

            old_status = order.status

            if action == 'ACCEPT':
                if order.status not in ['PENDING_PHONE_CONFIRMATION', 'PENDING', 'CONFIRMED']:
                    return Response(
                        {'detail': f'Cannot accept an order with status "{order.status}".'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # If stock wasn't reserved during call confirmation, reserve it now
                if order.status != 'CONFIRMED':
                    for item in order_items:
                        batch = locked_batches[item.batch.id]
                        if batch.available_stock < item.quantity:
                            return Response(
                                {
                                    'detail': f'Cannot accept order: insufficient available stock for {batch.medicine.name}. '
                                              f'Available: {batch.available_stock}, Needed: {item.quantity}.'
                                },
                                status=status.HTTP_400_BAD_REQUEST
                            )

                    for item in order_items:
                        batch = locked_batches[item.batch.id]
                        batch.available_stock -= item.quantity
                        batch.reserved_stock += item.quantity
                        batch.save()

                        StockMovement.objects.create(
                            pharmacy=order.pharmacy,
                            batch=batch,
                            movement_type='ORDER_RESERVED',
                            quantity=-item.quantity,
                            balance_after=batch.available_stock,
                            reference_id=order.order_number,
                            notes=f'Stock reserved for accepted order {order.order_number}',
                            performed_by=request.user
                        )

                order.status = 'ACCEPTED'
                order.save()

                OrderStatusHistory.objects.create(
                    order=order,
                    status='ACCEPTED',
                    changed_by=request.user,
                    notes='Order officially accepted by pharmacy.'
                )

            elif action == 'REJECT':
                # If stock was reserved, release it back
                if order.status in ['CONFIRMED', 'ACCEPTED', 'PREPARING']:
                    for item in order_items:
                        batch = locked_batches[item.batch.id]
                        batch.reserved_stock -= item.quantity
                        batch.available_stock += item.quantity
                        batch.save()

                        StockMovement.objects.create(
                            pharmacy=order.pharmacy,
                            batch=batch,
                            movement_type='ORDER_RELEASED',
                            quantity=item.quantity,
                            balance_after=batch.available_stock,
                            reference_id=order.order_number,
                            notes=f'Reserved stock released due to order rejection: {rejection_reason}',
                            performed_by=request.user
                        )

                order.status = 'REJECTED'
                order.rejection_reason = rejection_reason or 'Order rejected by pharmacy.'
                order.save()

                OrderStatusHistory.objects.create(
                    order=order,
                    status='REJECTED',
                    changed_by=request.user,
                    notes=f'Order rejected. Reason: {order.rejection_reason}'
                )

            elif action == 'PREPARE':
                if order.status not in ['CONFIRMED', 'ACCEPTED', 'PENDING']:
                    return Response(
                        {'detail': f'Cannot mark as PREPARING from status "{order.status}".'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                order.status = 'PREPARING'
                order.save()

                OrderStatusHistory.objects.create(
                    order=order,
                    status='PREPARING',
                    changed_by=request.user,
                    notes='Pharmacy staff started preparing/packaging items.'
                )

            elif action == 'READY':
                if order.status not in ['CONFIRMED', 'ACCEPTED', 'PREPARING']:
                    return Response(
                        {'detail': f'Cannot mark as READY from status "{order.status}".'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                order.status = 'READY_FOR_PICKUP'
                order.save()

                ready_text = 'Ready for customer pickup at store counter' if order.fulfillment_type == 'PICKUP' else 'Dispatched / Out for home delivery'
                OrderStatusHistory.objects.create(
                    order=order,
                    status='READY_FOR_PICKUP',
                    changed_by=request.user,
                    notes=ready_text
                )

            elif action == 'COMPLETE':
                if order.status not in ['CONFIRMED', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP']:
                    return Response(
                        {'detail': f'Cannot complete order from status "{order.status}".'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Convert reserved stock into sold stock
                for item in order_items:
                    batch = locked_batches[item.batch.id]
                    batch.reserved_stock -= item.quantity
                    batch.sold_stock += item.quantity
                    batch.save()

                    StockMovement.objects.create(
                        pharmacy=order.pharmacy,
                        batch=batch,
                        movement_type='ORDER_COMPLETED',
                        quantity=-item.quantity,
                        balance_after=batch.available_stock,
                        reference_id=order.order_number,
                        notes=f'Order {order.order_number} completed and cash paid',
                        performed_by=request.user
                    )

                order.status = 'COMPLETED'
                order.payment_status = 'PAID'
                order.save()

                OrderStatusHistory.objects.create(
                    order=order,
                    status='COMPLETED',
                    changed_by=request.user,
                    notes='Order handed over, cash payment received and transaction completed.'
                )

            elif action == 'CANCEL':
                if order.status in ['CONFIRMED', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP']:
                    for item in order_items:
                        batch = locked_batches[item.batch.id]
                        batch.reserved_stock -= item.quantity
                        batch.available_stock += item.quantity
                        batch.save()

                        StockMovement.objects.create(
                            pharmacy=order.pharmacy,
                            batch=batch,
                            movement_type='ORDER_RELEASED',
                            quantity=item.quantity,
                            balance_after=batch.available_stock,
                            reference_id=order.order_number,
                            notes=f'Order cancelled, reserved stock returned to available',
                            performed_by=request.user
                        )

                order.status = 'CANCELLED'
                order.save()

                OrderStatusHistory.objects.create(
                    order=order,
                    status='CANCELLED',
                    changed_by=request.user,
                    notes='Order cancelled by pharmacy or customer request.'
                )

            else:
                return Response({'detail': f'Unknown action "{action}".'}, status=status.HTTP_400_BAD_REQUEST)

            AuditLog.log(
                action=f'ORDER_{action}',
                user=request.user,
                pharmacy=order.pharmacy,
                target_type='ORDER',
                target_id=str(order.id),
                details={
                    'order_number': order.order_number,
                    'old_status': old_status,
                    'new_status': order.status
                },
                ip_address=request.META.get('REMOTE_ADDR')
            )

            return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)
