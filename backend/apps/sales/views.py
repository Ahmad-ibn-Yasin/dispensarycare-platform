from decimal import Decimal
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import AuditLog
from inventory.models import Medicine, MedicineBatch, StockMovement
from pharmacies.models import Pharmacy, PharmacyEmployee
from .models import Bill, BillItem, BillReturn, BillReturnItem, PrintQueueItem, LedgerEntry, DailyClosing


def _resolve_pharmacy_and_perms(user):
    if not user or not user.is_authenticated:
        return None, {}
    if user.role == 'PHARMACY_OWNER':
        pharmacy = Pharmacy.objects.filter(owner=user).first()
        if not pharmacy:
            return None, {}
        return pharmacy, {'is_owner': True}
    if user.role == 'PHARMACY_EMPLOYEE':
        emp = PharmacyEmployee.objects.select_related('pharmacy', 'role').filter(user=user, is_active=True).first()
        if not emp or not user.is_active:
            return None, {}
        role_obj = emp.role
        perms = {
            'is_owner': False,
            'can_process_sales': getattr(role_obj, 'can_process_sales', emp.can_process_sales) if role_obj else emp.can_process_sales,
            'can_apply_discounts': getattr(role_obj, 'can_apply_discounts', emp.can_apply_discounts) if role_obj else emp.can_apply_discounts,
            'can_process_returns': getattr(role_obj, 'can_process_returns', False) if role_obj else False,
            'can_approve_restock': getattr(role_obj, 'can_approve_restock', False) if role_obj else False,
        }
        return emp.pharmacy, perms
    return None, {}


def _has_perm(perms, key):
    return bool(perms.get('is_owner') or perms.get(key))


def _serialize_bill(bill):
    return {
        'id': bill.id,
        'bill_number': bill.bill_number,
        'customer_name': bill.customer_name,
        'customer_phone': bill.customer_phone,
        'payment_method': bill.payment_method,
        'payment_reference': bill.payment_reference,
        'discount_type': bill.discount_type,
        'discount_value': float(bill.discount_value),
        'subtotal': float(bill.subtotal),
        'discount_amount': float(bill.discount_amount),
        'total_amount': float(bill.total_amount),
        'cash_received': float(bill.cash_received),
        'account_received': float(bill.account_received),
        'total_received': float(bill.total_received),
        'change_amount': float(bill.change_amount),
        'status': bill.status,
        'cancel_reason': bill.cancel_reason,
        'cancelled_at': bill.cancelled_at.isoformat() if bill.cancelled_at else None,
        'notes': bill.notes,
        'created_by_name': bill.created_by.get_full_name() or bill.created_by.email if bill.created_by else 'Staff',
        'created_at': bill.created_at.isoformat(),
        'items': [
            {
                'id': item.id,
                'medicine_id': item.medicine_id,
                'medicine_name': item.medicine_name,
                'batch_id': item.batch_id,
                'batch_number': item.batch_number,
                'sale_unit': item.sale_unit,
                'quantity': item.quantity,
                'unit_deduction': item.unit_deduction,
                'unit_price': float(item.unit_price),
                'discount_amount': float(item.discount_amount),
                'line_total': float(item.line_total),
                'returned_quantity': item.returned_quantity,
            }
            for item in bill.items.all()
        ],
    }


def _serialize_return(ret):
    return {
        'id': ret.id,
        'return_number': ret.return_number,
        'original_bill_id': ret.original_bill_id,
        'original_bill_number': ret.original_bill.bill_number,
        'reason': ret.reason,
        'condition': ret.condition,
        'inspection_status': ret.inspection_status,
        'refund_amount': float(ret.refund_amount),
        'created_by_name': ret.created_by.get_full_name() or ret.created_by.email if ret.created_by else 'Staff',
        'inspected_by_name': (ret.inspected_by.get_full_name() or ret.inspected_by.email) if ret.inspected_by else None,
        'created_at': ret.created_at.isoformat(),
        'inspected_at': ret.inspected_at.isoformat() if ret.inspected_at else None,
        'items': [
            {
                'id': ri.id,
                'bill_item_id': ri.bill_item_id,
                'medicine_name': ri.bill_item.medicine_name,
                'batch_number': ri.bill_item.batch_number,
                'quantity': ri.quantity,
                'refund_amount': float(ri.refund_amount),
                'restocked': ri.restocked,
            }
            for ri in ret.items.select_related('bill_item').all()
        ],
    }


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def bills_list_create(request):
    pharmacy, perms = _resolve_pharmacy_and_perms(request.user)
    if not pharmacy:
        return Response({'detail': 'Pharmacy access required.'}, status=status.HTTP_403_FORBIDDEN)

    if request.method == 'GET':
        qs = Bill.objects.filter(pharmacy=pharmacy).prefetch_related('items').select_related('created_by')
        search = (request.GET.get('search') or '').strip()
        payment_method = (request.GET.get('payment_method') or '').strip()
        date_from = (request.GET.get('date_from') or '').strip()
        date_to = (request.GET.get('date_to') or '').strip()
        if search:
            qs = qs.filter(
                Q(bill_number__icontains=search)
                | Q(customer_name__icontains=search)
                | Q(customer_phone__icontains=search)
                | Q(items__medicine_name__icontains=search)
            ).distinct()
        if payment_method and payment_method != 'ALL':
            qs = qs.filter(payment_method=payment_method)
        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)
        return Response([_serialize_bill(b) for b in qs[:100]])

    if not _has_perm(perms, 'can_process_sales'):
        return Response({'detail': 'You do not have permission to process sales.'}, status=status.HTTP_403_FORBIDDEN)

    data = request.data
    items_data = data.get('items') or []
    if not items_data:
        return Response({'detail': 'At least one medicine item is required.'}, status=status.HTTP_400_BAD_REQUEST)

    payment_method = data.get('payment_method', 'CASH')
    payment_reference = (data.get('payment_reference') or '').strip()
    discount_type = data.get('discount_type', 'FIXED')
    discount_value = Decimal(str(data.get('discount_value') if data.get('discount_value') is not None else (data.get('discount_amount') or 0)))
    bill_discount = Decimal(str(data.get('discount_amount') or 0))
    if (bill_discount > 0 or discount_value > 0) and not _has_perm(perms, 'can_apply_discounts'):
        return Response({'detail': 'You do not have permission to apply discounts.'}, status=status.HTTP_403_FORBIDDEN)

    with transaction.atomic():
        prefix = pharmacy.bill_prefix or 'BILL'
        last_count = Bill.objects.filter(pharmacy=pharmacy).count() + 1
        bill_number = f"{prefix}-{last_count:05d}"
        while Bill.objects.filter(pharmacy=pharmacy, bill_number=bill_number).exists():
            last_count += 1
            bill_number = f"{prefix}-{last_count:05d}"

        bill = Bill.objects.create(
            pharmacy=pharmacy,
            bill_number=bill_number,
            customer_name=(data.get('customer_name') or '').strip(),
            customer_phone=(data.get('customer_phone') or '').strip(),
            payment_method=payment_method,
            payment_reference=payment_reference,
            discount_amount=bill_discount,
            notes=(data.get('notes') or '').strip(),
            created_by=request.user,
        )

        subtotal = Decimal('0.00')
        for row in items_data:
            med_id = row.get('medicine_id')
            qty = int(row.get('quantity') or 0)
            if qty <= 0:
                transaction.set_rollback(True)
                return Response({'detail': 'Item quantity must be greater than zero.'}, status=status.HTTP_400_BAD_REQUEST)

            med = Medicine.objects.filter(id=med_id, pharmacy=pharmacy).first()
            if not med:
                transaction.set_rollback(True)
                return Response({'detail': f'Medicine {med_id} not found in your pharmacy.'}, status=status.HTTP_404_NOT_FOUND)

            unit_deduction = qty
            sale_unit_label = med.sale_unit_single or 'Unit'

            batch_id = row.get('batch_id')
            if batch_id:
                batch = MedicineBatch.objects.select_for_update().filter(id=batch_id, medicine=med, is_active=True).first()
            else:
                batch = MedicineBatch.objects.select_for_update().filter(
                    medicine=med, is_active=True, available_stock__gte=unit_deduction
                ).order_by('expiry_date', 'id').first()

            if not batch or batch.available_stock < unit_deduction:
                transaction.set_rollback(True)
                return Response(
                    {'detail': f'Insufficient stock for {med.name}. Available: {batch.available_stock if batch else 0}.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            unit_price = Decimal(str(row.get('unit_price') if row.get('unit_price') is not None else batch.selling_price))
            item_discount = Decimal(str(row.get('discount_amount') or 0))
            if item_discount > 0 and not _has_perm(perms, 'can_apply_discounts'):
                transaction.set_rollback(True)
                return Response({'detail': 'You do not have permission to apply discounts.'}, status=status.HTTP_403_FORBIDDEN)

            line_total = max(Decimal('0.00'), (unit_price * qty) - item_discount)
            subtotal += line_total

            batch.available_stock -= unit_deduction
            batch.sold_stock += unit_deduction
            batch.save(update_fields=['available_stock', 'sold_stock', 'updated_at'])

            StockMovement.objects.create(
                pharmacy=pharmacy,
                batch=batch,
                movement_type='COUNTER_SALE',
                quantity=-unit_deduction,
                balance_after=batch.available_stock,
                reference_id=bill.bill_number,
                notes=f'POS Bill {bill.bill_number}',
            )

            BillItem.objects.create(
                bill=bill,
                medicine=med,
                batch=batch,
                medicine_name=med.name,
                batch_number=batch.batch_number,
                sale_unit=sale_unit_label,
                quantity=qty,
                unit_deduction=unit_deduction,
                unit_price=unit_price,
                purchase_cost=batch.purchase_price,
                discount_amount=item_discount,
                line_total=line_total,
            )

        if discount_type == 'PERCENT' and discount_value > 0:
            bill_discount = (subtotal * discount_value / Decimal('100')).quantize(Decimal('0.01'))
        bill.discount_type = discount_type
        bill.discount_value = discount_value
        bill.discount_amount = bill_discount
        bill.subtotal = subtotal
        bill.total_amount = max(Decimal('0.00'), subtotal - bill_discount)

        cash_rec = Decimal(str(data.get('cash_received') if data.get('cash_received') is not None else (bill.total_amount if payment_method == 'CASH' else 0)))
        acc_rec = Decimal(str(data.get('account_received') if data.get('account_received') is not None else (bill.total_amount if payment_method != 'CASH' else 0)))
        tot_rec = cash_rec + acc_rec
        if tot_rec < bill.total_amount:
            transaction.set_rollback(True)
            return Response({'detail': f'Total received (Rs. {tot_rec}) is less than bill total (Rs. {bill.total_amount}). Credit sales are not allowed.'}, status=status.HTTP_400_BAD_REQUEST)
        change_amt = max(Decimal('0.00'), tot_rec - bill.total_amount)
        bill.cash_received = cash_rec
        bill.account_received = acc_rec
        bill.total_received = tot_rec
        bill.change_amount = change_amt
        bill.save(update_fields=['discount_type', 'discount_value', 'discount_amount', 'subtotal', 'total_amount', 'cash_received', 'account_received', 'total_received', 'change_amount'])

        net_cash = max(Decimal('0.00'), cash_rec - change_amt)
        if net_cash > 0:
            LedgerEntry.objects.create(
                pharmacy=pharmacy, channel='CASH', entry_type='ADDITION', amount=net_cash,
                description=f'Bill {bill.bill_number} (Cash)', bill=bill, created_by=request.user,
            )
        if acc_rec > 0:
            LedgerEntry.objects.create(
                pharmacy=pharmacy, channel='ACCOUNT', entry_type='ADDITION', amount=acc_rec,
                description=f'Bill {bill.bill_number} ({payment_method})', bill=bill, created_by=request.user,
            )

        AuditLog.objects.create(
            user=request.user,
            pharmacy=pharmacy,
            action='POS_BILL_CREATED',
            target_type='Bill',
            target_id=str(bill.id),
            details={'bill_number': bill.bill_number, 'total_amount': float(bill.total_amount), 'payment_method': bill.payment_method},
        )
        PrintQueueItem.objects.get_or_create(
            pharmacy=pharmacy,
            bill=bill,
            defaults={'added_by': request.user, 'status': 'QUEUED'},
        )

    return Response(_serialize_bill(bill), status=status.HTTP_201_CREATED)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def bill_detail_edit(request, bill_id):
    pharmacy, perms = _resolve_pharmacy_and_perms(request.user)
    if not pharmacy or not _has_perm(perms, 'can_process_sales'):
        return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

    bill = Bill.objects.filter(id=bill_id, pharmacy=pharmacy).first()
    if not bill:
        return Response({'detail': 'Bill record not found.'}, status=status.HTTP_404_NOT_FOUND)
    if bill.status == 'CANCELLED':
        return Response({'detail': 'Cancelled bills cannot be edited.'}, status=status.HTTP_400_BAD_REQUEST)

    old_data = {
        'customer_name': bill.customer_name,
        'customer_phone': bill.customer_phone,
        'payment_method': bill.payment_method,
        'payment_reference': bill.payment_reference,
        'notes': bill.notes,
    }
    for field in ('customer_name', 'customer_phone', 'payment_method', 'payment_reference', 'notes'):
        if field in request.data:
            setattr(bill, field, (request.data.get(field) or '').strip())
    bill.save()

    AuditLog.objects.create(
        user=request.user,
        pharmacy=pharmacy,
        action='POS_BILL_EDITED',
        target_type='Bill',
        target_id=str(bill.id),
        details={'bill_number': bill.bill_number, 'before': old_data},
    )
    return Response(_serialize_bill(bill))


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def print_queue_list_create(request):
    pharmacy, _ = _resolve_pharmacy_and_perms(request.user)
    if not pharmacy:
        return Response({'detail': 'Pharmacy access required.'}, status=status.HTTP_403_FORBIDDEN)

    if request.method == 'GET':
        qs = PrintQueueItem.objects.filter(pharmacy=pharmacy).select_related('bill', 'added_by').prefetch_related('bill__items')[:100]
        return Response([
            {
                'id': q.id,
                'bill_id': q.bill_id,
                'bill_number': q.bill.bill_number,
                'status': q.status,
                'added_at': q.added_at.isoformat(),
                'printed_at': q.printed_at.isoformat() if q.printed_at else None,
                'bill': _serialize_bill(q.bill),
            }
            for q in qs
        ])

    bill_id = request.data.get('bill_id')
    bill = Bill.objects.filter(id=bill_id, pharmacy=pharmacy).first()
    if not bill:
        return Response({'detail': 'Bill record not found.'}, status=status.HTTP_404_NOT_FOUND)
    q, _ = PrintQueueItem.objects.get_or_create(pharmacy=pharmacy, bill=bill, defaults={'added_by': request.user, 'status': 'QUEUED'})
    return Response({'id': q.id, 'bill_number': bill.bill_number, 'status': q.status}, status=status.HTTP_201_CREATED)


@api_view(['POST', 'DELETE'])
@permission_classes([IsAuthenticated])
def print_queue_item_action(request, queue_id):
    pharmacy, _ = _resolve_pharmacy_and_perms(request.user)
    if not pharmacy:
        return Response({'detail': 'Pharmacy access required.'}, status=status.HTTP_403_FORBIDDEN)
    q = PrintQueueItem.objects.filter(id=queue_id, pharmacy=pharmacy).first()
    if not q:
        return Response({'detail': 'Queue item not found.'}, status=status.HTTP_404_NOT_FOUND)
    if request.method == 'DELETE':
        q.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
    q.status = 'PRINTED'
    q.printed_at = timezone.now()
    q.save(update_fields=['status', 'printed_at'])
    return Response({'id': q.id, 'status': q.status})


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def returns_list_create(request):
    pharmacy, perms = _resolve_pharmacy_and_perms(request.user)
    if not pharmacy:
        return Response({'detail': 'Pharmacy access required.'}, status=status.HTTP_403_FORBIDDEN)

    if request.method == 'GET':
        qs = BillReturn.objects.filter(pharmacy=pharmacy).select_related('original_bill', 'created_by', 'inspected_by').prefetch_related('items__bill_item')
        return Response([_serialize_return(r) for r in qs[:100]])

    if not _has_perm(perms, 'can_process_returns'):
        return Response({'detail': 'You do not have permission to process returns.'}, status=status.HTTP_403_FORBIDDEN)

    data = request.data
    bill_id = data.get('original_bill_id')
    items_data = data.get('items') or []
    reason = (data.get('reason') or '').strip()
    condition = data.get('condition', 'GOOD')

    if not bill_id or not items_data or not reason:
        return Response({'detail': 'Original bill, items, and return reason are required.'}, status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        bill = Bill.objects.select_for_update().filter(id=bill_id, pharmacy=pharmacy).first()
        if not bill:
            return Response({'detail': 'Original bill not found.'}, status=status.HTTP_404_NOT_FOUND)

        ret_count = BillReturn.objects.filter(pharmacy=pharmacy).count() + 1
        return_number = f"RET-{ret_count:05d}"
        while BillReturn.objects.filter(pharmacy=pharmacy, return_number=return_number).exists():
            ret_count += 1
            return_number = f"RET-{ret_count:05d}"

        bill_return = BillReturn.objects.create(
            pharmacy=pharmacy,
            original_bill=bill,
            return_number=return_number,
            reason=reason,
            condition=condition,
            inspection_status='PENDING',
            created_by=request.user,
        )

        total_refund = Decimal('0.00')
        for row in items_data:
            bi_id = row.get('bill_item_id')
            qty = int(row.get('quantity') or 0)
            if qty <= 0:
                continue
            bi = BillItem.objects.select_for_update().filter(id=bi_id, bill=bill).first()
            if not bi or (bi.returned_quantity + qty) > bi.quantity:
                transaction.set_rollback(True)
                return Response({'detail': 'Invalid return quantity exceeds remaining bill quantity.'}, status=status.HTTP_400_BAD_REQUEST)

            per_unit_net = bi.line_total / Decimal(bi.quantity)
            refund_amt = (per_unit_net * Decimal(qty)).quantize(Decimal('0.01'))
            total_refund += refund_amt

            bi.returned_quantity += qty
            bi.save(update_fields=['returned_quantity'])

            BillReturnItem.objects.create(
                bill_return=bill_return,
                bill_item=bi,
                quantity=qty,
                refund_amount=refund_amt,
            )

        if total_refund <= 0:
            transaction.set_rollback(True)
            return Response({'detail': 'No valid return items provided.'}, status=status.HTTP_400_BAD_REQUEST)

        bill_return.refund_amount = total_refund
        bill_return.save(update_fields=['refund_amount'])

        all_items = list(bill.items.all())
        if all(i.returned_quantity >= i.quantity for i in all_items):
            bill.status = 'FULLY_RETURNED'
        else:
            bill.status = 'PARTIALLY_RETURNED'
        bill.save(update_fields=['status'])

        AuditLog.objects.create(
            user=request.user,
            pharmacy=pharmacy,
            action='POS_RETURN_CREATED',
            target_type='BillReturn',
            target_id=str(bill_return.id),
            details={'return_number': bill_return.return_number, 'bill_number': bill.bill_number, 'refund_amount': float(total_refund)},
        )

    return Response(_serialize_return(bill_return), status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def inspect_return(request, return_id):
    pharmacy, perms = _resolve_pharmacy_and_perms(request.user)
    if not pharmacy or not _has_perm(perms, 'can_approve_restock'):
        return Response({'detail': 'Permission denied for return inspection.'}, status=status.HTTP_403_FORBIDDEN)

    decision = request.data.get('inspection_status')
    if decision not in ('APPROVED_RESTOCK', 'QUARANTINED', 'DISPOSED'):
        return Response({'detail': 'Invalid inspection decision.'}, status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        ret = BillReturn.objects.select_for_update().filter(id=return_id, pharmacy=pharmacy).first()
        if not ret:
            return Response({'detail': 'Return record not found.'}, status=status.HTTP_404_NOT_FOUND)
        if ret.inspection_status != 'PENDING':
            return Response({'detail': 'Return has already been inspected.'}, status=status.HTTP_400_BAD_REQUEST)

        ret.inspection_status = decision
        ret.inspected_by = request.user
        ret.inspected_at = timezone.now()
        ret.save(update_fields=['inspection_status', 'inspected_by', 'inspected_at'])

        if decision == 'APPROVED_RESTOCK':
            for ri in ret.items.select_related('bill_item__batch', 'bill_item__medicine').all():
                batch = ri.bill_item.batch
                if batch:
                    per_unit_deduction = max(1, ri.bill_item.unit_deduction // max(1, ri.bill_item.quantity))
                    restock_units = ri.quantity * per_unit_deduction
                    batch.available_stock += restock_units
                    batch.sold_stock = max(0, batch.sold_stock - restock_units)
                    batch.save(update_fields=['available_stock', 'sold_stock', 'updated_at'])
                    StockMovement.objects.create(
                        pharmacy=pharmacy,
                        batch=batch,
                        movement_type='RETURN',
                        quantity=restock_units,
                        balance_after=batch.available_stock,
                        reference_id=ret.return_number,
                        notes=f'Approved return restock ({ret.return_number})',
                    )
                ri.restocked = True
                ri.save(update_fields=['restocked'])

        AuditLog.objects.create(
            user=request.user,
            pharmacy=pharmacy,
            action='POS_RETURN_INSPECTED',
            target_type='BillReturn',
            target_id=str(ret.id),
            details={'return_number': ret.return_number, 'decision': decision},
        )

    return Response(_serialize_return(ret))


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def bill_cancel(request, bill_id):
    pharmacy, perms = _resolve_pharmacy_and_perms(request.user)
    if not pharmacy or not _has_perm(perms, 'can_process_sales'):
        return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

    reason = (request.data.get('reason') or '').strip() or 'Cancelled by staff'
    with transaction.atomic():
        bill = Bill.objects.select_for_update().filter(id=bill_id, pharmacy=pharmacy).first()
        if not bill:
            return Response({'detail': 'Bill record not found.'}, status=status.HTTP_404_NOT_FOUND)
        if bill.status == 'CANCELLED':
            return Response({'detail': 'Bill is already cancelled.'}, status=status.HTTP_400_BAD_REQUEST)

        for item in bill.items.select_related('batch').all():
            remaining = max(0, item.quantity - item.returned_quantity)
            if remaining > 0 and item.batch:
                item.batch.available_stock += remaining
                item.batch.sold_stock = max(0, item.batch.sold_stock - remaining)
                item.batch.save(update_fields=['available_stock', 'sold_stock', 'updated_at'])
                StockMovement.objects.create(
                    pharmacy=pharmacy,
                    batch=item.batch,
                    movement_type='RETURN',
                    quantity=remaining,
                    balance_after=item.batch.available_stock,
                    reference_id=bill.bill_number,
                    notes=f'Bill cancelled: {reason}',
                )

        net_cash = max(Decimal('0.00'), bill.cash_received - bill.change_amount)
        if net_cash > 0:
            LedgerEntry.objects.create(
                pharmacy=pharmacy, channel='CASH', entry_type='SUBTRACTION', amount=net_cash,
                description=f'Cancelled Bill {bill.bill_number} ({reason})', bill=bill, created_by=request.user,
            )
        if bill.account_received > 0:
            LedgerEntry.objects.create(
                pharmacy=pharmacy, channel='ACCOUNT', entry_type='SUBTRACTION', amount=bill.account_received,
                description=f'Cancelled Bill {bill.bill_number} ({reason})', bill=bill, created_by=request.user,
            )

        bill.status = 'CANCELLED'
        bill.cancel_reason = reason
        bill.cancelled_at = timezone.now()
        bill.save(update_fields=['status', 'cancel_reason', 'cancelled_at'])

        AuditLog.objects.create(
            user=request.user, pharmacy=pharmacy, action='POS_BILL_CANCELLED',
            target_type='Bill', target_id=str(bill.id),
            details={'bill_number': bill.bill_number, 'reason': reason},
        )
    return Response(_serialize_bill(bill))


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def ledger_view(request):
    from django.db.models import Sum
    pharmacy, _ = _resolve_pharmacy_and_perms(request.user)
    if not pharmacy:
        return Response({'detail': 'Pharmacy access required.'}, status=status.HTTP_403_FORBIDDEN)

    qs = LedgerEntry.objects.filter(pharmacy=pharmacy).select_related('created_by', 'bill')
    cash_add = float(qs.filter(channel='CASH', entry_type='ADDITION').aggregate(t=Sum('amount'))['t'] or 0)
    cash_sub = float(qs.filter(channel='CASH', entry_type='SUBTRACTION').aggregate(t=Sum('amount'))['t'] or 0)
    acc_add = float(qs.filter(channel='ACCOUNT', entry_type='ADDITION').aggregate(t=Sum('amount'))['t'] or 0)
    acc_sub = float(qs.filter(channel='ACCOUNT', entry_type='SUBTRACTION').aggregate(t=Sum('amount'))['t'] or 0)

    return Response({
        'cash': {'additions': cash_add, 'subtractions': cash_sub, 'balance': round(cash_add - cash_sub, 2)},
        'account': {'additions': acc_add, 'subtractions': acc_sub, 'balance': round(acc_add - acc_sub, 2)},
        'overall': {
            'total_additions': round(cash_add + acc_add, 2),
            'total_subtractions': round(cash_sub + acc_sub, 2),
            'balance': round((cash_add - cash_sub) + (acc_add - acc_sub), 2),
        },
        'entries': [
            {
                'id': e.id, 'channel': e.channel, 'entry_type': e.entry_type, 'amount': float(e.amount),
                'description': e.description, 'bill_number': e.bill.bill_number if e.bill else None,
                'created_by_name': (e.created_by.get_full_name() or e.created_by.email) if e.created_by else 'Staff',
                'created_at': e.created_at.isoformat(),
            }
            for e in qs[:100]
        ],
    })


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def daily_closing_view(request):
    from django.db.models import Sum
    pharmacy, _ = _resolve_pharmacy_and_perms(request.user)
    if not pharmacy:
        return Response({'detail': 'Pharmacy access required.'}, status=status.HTTP_403_FORBIDDEN)

    today = timezone.localdate()
    last_closing = DailyClosing.objects.filter(pharmacy=pharmacy).first()
    opening_cash = float(last_closing.actual_cash) if last_closing else 0.0

    today_entries = LedgerEntry.objects.filter(pharmacy=pharmacy, created_at__date=today)
    cash_add = float(today_entries.filter(channel='CASH', entry_type='ADDITION').aggregate(t=Sum('amount'))['t'] or 0)
    cash_sub = float(today_entries.filter(channel='CASH', entry_type='SUBTRACTION').aggregate(t=Sum('amount'))['t'] or 0)
    expected_cash = round(opening_cash + cash_add - cash_sub, 2)

    all_acc_add = float(LedgerEntry.objects.filter(pharmacy=pharmacy, channel='ACCOUNT', entry_type='ADDITION').aggregate(t=Sum('amount'))['t'] or 0)
    all_acc_sub = float(LedgerEntry.objects.filter(pharmacy=pharmacy, channel='ACCOUNT', entry_type='SUBTRACTION').aggregate(t=Sum('amount'))['t'] or 0)
    account_balance = round(all_acc_add - all_acc_sub, 2)

    if request.method == 'GET':
        history = [
            {
                'id': c.id, 'closing_date': c.closing_date.isoformat(),
                'opening_cash': float(c.opening_cash), 'cash_additions': float(c.cash_additions),
                'cash_subtractions': float(c.cash_subtractions), 'expected_cash': float(c.expected_cash),
                'actual_cash': float(c.actual_cash), 'cash_difference': float(c.cash_difference),
                'account_balance': float(c.account_balance), 'notes': c.notes,
                'closed_by_name': (c.closed_by.get_full_name() or c.closed_by.email) if c.closed_by else 'Staff',
                'created_at': c.created_at.isoformat(),
            }
            for c in DailyClosing.objects.filter(pharmacy=pharmacy).select_related('closed_by')[:30]
        ]
        return Response({
            'today': {
                'closing_date': today.isoformat(),
                'opening_cash': opening_cash,
                'cash_additions': cash_add,
                'cash_subtractions': cash_sub,
                'expected_cash': expected_cash,
                'account_balance': account_balance,
            },
            'history': history,
        })

    actual_cash = Decimal(str(request.data.get('actual_cash') or 0))
    diff = actual_cash - Decimal(str(expected_cash))
    c = DailyClosing.objects.create(
        pharmacy=pharmacy,
        closing_date=today,
        opening_cash=Decimal(str(opening_cash)),
        cash_additions=Decimal(str(cash_add)),
        cash_subtractions=Decimal(str(cash_sub)),
        expected_cash=Decimal(str(expected_cash)),
        actual_cash=actual_cash,
        cash_difference=diff,
        account_balance=Decimal(str(account_balance)),
        notes=(request.data.get('notes') or '').strip(),
        closed_by=request.user,
    )
    return Response({'id': c.id, 'cash_difference': float(c.cash_difference)}, status=status.HTTP_201_CREATED)
