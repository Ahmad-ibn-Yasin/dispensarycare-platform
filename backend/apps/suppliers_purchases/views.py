from decimal import Decimal
from django.db import transaction
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from inventory.models import Medicine, MedicineBatch, StockMovement
from pharmacies.models import Pharmacy, PharmacyEmployee
from .models import Supplier, Purchase, PurchaseItem


def _resolve_pharmacy_and_perms(user):
    if not user or not user.is_authenticated:
        return None, {}
    if user.role == 'PHARMACY_OWNER':
        pharmacy = Pharmacy.objects.filter(owner=user).first()
        return (pharmacy, {'is_owner': True}) if pharmacy else (None, {})
    if user.role == 'PHARMACY_EMPLOYEE':
        emp = PharmacyEmployee.objects.select_related('pharmacy', 'role').filter(user=user, is_active=True).first()
        if not emp or not user.is_active:
            return None, {}
        r = emp.role
        return emp.pharmacy, {
            'is_owner': False,
            'can_manage_suppliers': getattr(r, 'can_manage_suppliers', False) if r else False,
            'can_manage_purchases': getattr(r, 'can_manage_purchases', emp.can_inward_stock) if r else emp.can_inward_stock,
        }
    return None, {}


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def suppliers_list_create(request):
    pharmacy, perms = _resolve_pharmacy_and_perms(request.user)
    if not pharmacy:
        return Response({'detail': 'Pharmacy access required.'}, status=status.HTTP_403_FORBIDDEN)

    if request.method == 'GET':
        qs = Supplier.objects.filter(pharmacy=pharmacy, is_active=True)
        return Response([
            {
                'id': s.id, 'name': s.name, 'phone': s.phone, 'email': s.email,
                'address': s.address, 'license_number': s.license_number, 'created_at': s.created_at.isoformat()
            }
            for s in qs
        ])

    if not (perms.get('is_owner') or perms.get('can_manage_suppliers')):
        return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

    name = (request.data.get('name') or '').strip()
    if not name:
        return Response({'detail': 'Supplier name is required.'}, status=status.HTTP_400_BAD_REQUEST)

    s = Supplier.objects.create(
        pharmacy=pharmacy,
        name=name,
        phone=(request.data.get('phone') or '').strip(),
        email=(request.data.get('email') or '').strip(),
        address=(request.data.get('address') or '').strip(),
        license_number=(request.data.get('license_number') or '').strip(),
    )
    return Response({'id': s.id, 'name': s.name, 'phone': s.phone, 'email': s.email, 'address': s.address, 'license_number': s.license_number}, status=status.HTTP_201_CREATED)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def supplier_delete(request, supplier_id):
    pharmacy, perms = _resolve_pharmacy_and_perms(request.user)
    if not pharmacy or not (perms.get('is_owner') or perms.get('can_manage_suppliers')):
        return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
    s = Supplier.objects.filter(id=supplier_id, pharmacy=pharmacy).first()
    if not s:
        return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
    s.is_active = False
    s.save(update_fields=['is_active'])
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def purchases_list_create(request):
    pharmacy, perms = _resolve_pharmacy_and_perms(request.user)
    if not pharmacy:
        return Response({'detail': 'Pharmacy access required.'}, status=status.HTTP_403_FORBIDDEN)

    if request.method == 'GET':
        qs = Purchase.objects.filter(pharmacy=pharmacy).select_related('supplier').prefetch_related('items__medicine')[:100]
        return Response([
            {
                'id': p.id,
                'invoice_number': p.invoice_number,
                'supplier_id': p.supplier_id,
                'supplier_name': p.supplier.name if p.supplier else 'Direct / Walk-in',
                'total_amount': float(p.total_amount),
                'purchase_date': p.purchase_date.isoformat(),
                'notes': p.notes,
                'items': [
                    {
                        'medicine_id': i.medicine_id,
                        'medicine_name': i.medicine.name,
                        'batch_number': i.batch_number,
                        'expiry_date': i.expiry_date.isoformat(),
                        'quantity': i.quantity,
                        'purchase_price': float(i.purchase_price),
                        'selling_price': float(i.selling_price),
                    }
                    for i in p.items.all()
                ],
            }
            for p in qs
        ])

    if not (perms.get('is_owner') or perms.get('can_manage_purchases')):
        return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

    items_data = request.data.get('items') or []
    purchase_date = request.data.get('purchase_date')
    if not items_data or not purchase_date:
        return Response({'detail': 'Purchase date and items are required.'}, status=status.HTTP_400_BAD_REQUEST)

    supplier_id = request.data.get('supplier_id')
    supplier = Supplier.objects.filter(id=supplier_id, pharmacy=pharmacy).first() if supplier_id else None

    with transaction.atomic():
        purchase = Purchase.objects.create(
            pharmacy=pharmacy,
            supplier=supplier,
            invoice_number=(request.data.get('invoice_number') or '').strip(),
            purchase_date=purchase_date,
            notes=(request.data.get('notes') or '').strip(),
            created_by=request.user,
        )
        total = Decimal('0.00')
        for row in items_data:
            med = Medicine.objects.filter(id=row.get('medicine_id'), pharmacy=pharmacy).first()
            if not med:
                transaction.set_rollback(True)
                return Response({'detail': 'Invalid medicine.'}, status=status.HTTP_400_BAD_REQUEST)
            qty = int(row.get('quantity') or 0)
            p_price = Decimal(str(row.get('purchase_price') or 0))
            s_price = Decimal(str(row.get('selling_price') or 0))
            batch_no = (row.get('batch_number') or '').strip()
            exp_date = row.get('expiry_date')
            if qty <= 0 or not batch_no or not exp_date:
                transaction.set_rollback(True)
                return Response({'detail': 'Quantity, batch number, and expiry date are required.'}, status=status.HTTP_400_BAD_REQUEST)

            PurchaseItem.objects.create(
                purchase=purchase, medicine=med, batch_number=batch_no, expiry_date=exp_date,
                quantity=qty, purchase_price=p_price, selling_price=s_price,
            )
            total += p_price * qty

            batch, created = MedicineBatch.objects.get_or_create(
                medicine=med, batch_number=batch_no,
                defaults={
                    'expiry_date': exp_date,
                    'purchase_price': p_price,
                    'selling_price': s_price,
                    'total_stock': qty,
                    'available_stock': qty,
                },
            )
            if not created:
                batch.expiry_date = exp_date
                batch.purchase_price = p_price
                batch.selling_price = s_price
                batch.total_stock += qty
                batch.available_stock += qty
                batch.is_active = True
                batch.save()

            StockMovement.objects.create(
                pharmacy=pharmacy,
                batch=batch,
                movement_type='PURCHASE_INWARD',
                quantity=qty,
                balance_after=batch.available_stock,
                reference_id=purchase.invoice_number or f"PO-{purchase.id}",
                notes=f'Purchase from {supplier.name if supplier else "Supplier"}',
            )

        purchase.total_amount = total
        purchase.save(update_fields=['total_amount'])

    return Response({'id': purchase.id, 'total_amount': float(purchase.total_amount)}, status=status.HTTP_201_CREATED)
