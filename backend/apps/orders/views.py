from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db import transaction
from decimal import Decimal
from .models import Order, OrderItem
from .serializers import OrderSerializer, OrderCreateSerializer
from inventory.models import MedicineBatch, StockMovement
from pharmacies.models import Pharmacy, PharmacyEmployee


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
    Validates pharmacy approval and batch availability, then creates Order in PENDING status.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = OrderCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        pharmacy_id = data['pharmacy_id']

        try:
            pharmacy = Pharmacy.objects.get(
                id=pharmacy_id, 
                verification_status='APPROVED',
                is_active=True
            )
        except Pharmacy.DoesNotExist:
            return Response(
                {'detail': 'Pharmacy does not exist or has not been approved by administration.'},
                status=status.HTTP_404_NOT_FOUND
            )

        items_data = data['items']
        batch_ids = [item['batch_id'] for item in items_data]

        with transaction.atomic():
            # Lock batches during initial validation to prevent placing an impossible order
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

            # Create Order
            order = Order.objects.create(
                order_number=Order.generate_order_number(),
                pharmacy=pharmacy,
                customer=request.user,
                fulfillment_type=data.get('fulfillment_type', 'PICKUP'),
                status='PENDING',
                payment_method='CASH_ON_HANDOVER',
                payment_status='UNPAID',
                delivery_address=data.get('delivery_address', ''),
                delivery_city=data.get('delivery_city', ''),
                contact_phone=data.get('contact_phone', request.user.phone_number or ''),
                customer_notes=data.get('customer_notes', ''),
                total_amount=total_amount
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

            return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


class CustomerOrderListView(generics.ListAPIView):
    """List all orders placed by the authenticated customer."""
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Order.objects.filter(customer=self.request.user).select_related('pharmacy').prefetch_related('items')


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

        return qs.select_related('customer', 'pharmacy').prefetch_related('items')


class OrderDetailView(generics.RetrieveAPIView):
    """Retrieve full details of an order."""
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'SUPERADMIN':
            return Order.objects.all()

        pharmacy = get_user_pharmacy(user)
        if pharmacy:
            return Order.objects.filter(pharmacy=pharmacy)

        return Order.objects.filter(customer=user)


class OrderActionView(APIView):
    """
    Pharmacy Order Decision & Concurrency Execution Engine:
    Handles ACCEPT, REJECT, PREPARE, READY, COMPLETE, and CANCEL.
    Guarantees atomic stock reservation and release using select_for_update.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        pharmacy = get_user_pharmacy(request.user)
        if not pharmacy and request.user.role != 'SUPERADMIN':
            return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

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
            # Lock all related batches
            batch_ids = [item.batch.id for item in order_items]
            locked_batches = {
                b.id: b for b in MedicineBatch.objects.select_for_update().filter(id__in=batch_ids)
            }

            if action == 'ACCEPT':
                if order.status != 'PENDING':
                    return Response(
                        {'detail': f'Cannot accept an order with status "{order.status}". Must be PENDING.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Check available stock across all items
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

                # Atomically reserve stock
                for item in order_items:
                    batch = locked_batches[item.batch.id]
                    batch.available_stock -= item.quantity
                    batch.reserved_stock += item.quantity
                    batch.save()

                    # Record StockMovement
                    StockMovement.objects.create(
                        pharmacy=order.pharmacy,
                        batch=batch,
                        movement_type='ORDER_RESERVED',
                        quantity=-item.quantity,
                        balance_after=batch.available_stock,
                        reference_id=order.order_number,
                        notes=f'Stock reserved for order {order.order_number}',
                        performed_by=request.user
                    )

                order.status = 'ACCEPTED'
                order.save()

            elif action == 'REJECT':
                # If order was previously accepted or preparing, release the reserved stock
                if order.status in ['ACCEPTED', 'PREPARING']:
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

            elif action == 'PREPARE':
                if order.status not in ['ACCEPTED', 'PENDING']:
                    return Response(
                        {'detail': f'Cannot mark as PREPARING from status "{order.status}".'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                order.status = 'PREPARING'
                order.save()

            elif action == 'READY':
                if order.status not in ['ACCEPTED', 'PREPARING']:
                    return Response(
                        {'detail': f'Cannot mark as READY from status "{order.status}".'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                order.status = 'READY_FOR_PICKUP'
                order.save()

            elif action == 'COMPLETE':
                if order.status not in ['ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP']:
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

            elif action == 'CANCEL':
                # If stock was reserved, release it back
                if order.status in ['ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP']:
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

            else:
                return Response({'detail': f'Unknown action "{action}".'}, status=status.HTTP_400_BAD_REQUEST)

            return Response(OrderSerializer(order).data, status=status.HTTP_200_OK)
