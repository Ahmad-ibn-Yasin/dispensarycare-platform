import csv
from datetime import timedelta
from decimal import Decimal
from django.db.models import Sum, F
from django.db.models.functions import TruncDate
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from expenses.models import Expense
from inventory.models import Medicine, MedicineBatch, StockMovement
from orders.models import Order
from pharmacies.models import Pharmacy, PharmacyEmployee
from sales.models import Bill, BillItem, BillReturn
from suppliers_purchases.models import Purchase, Supplier


def _resolve_pharmacy(user):
    if user.role == 'PHARMACY_OWNER':
        return Pharmacy.objects.filter(owner=user).first()
    if user.role == 'PHARMACY_EMPLOYEE':
        emp = PharmacyEmployee.objects.select_related('pharmacy').filter(user=user, is_active=True).first()
        return emp.pharmacy if emp else None
    return None


def _get_date_range(request):
    today = timezone.localdate()
    period = request.GET.get('period', 'month')
    if period == 'today':
        return today, today
    if period == 'week':
        return today - timedelta(days=7), today
    if period == 'year':
        return today.replace(month=1, day=1), today
    if period == 'custom':
        s = request.GET.get('start_date')
        e = request.GET.get('end_date')
        if s and e:
            return s, e
    return today.replace(day=1), today


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def overview_analytics(request):
    pharmacy = _resolve_pharmacy(request.user)
    if not pharmacy:
        return Response({'detail': 'Pharmacy access required.'}, status=status.HTTP_403_FORBIDDEN)

    start_date, end_date = _get_date_range(request)

    bills = Bill.objects.filter(pharmacy=pharmacy, created_at__date__gte=start_date, created_at__date__lte=end_date)
    counter_sales = float(bills.aggregate(t=Sum('total_amount'))['t'] or 0)
    discounts = float(bills.aggregate(t=Sum('discount_amount'))['t'] or 0)

    orders = Order.objects.filter(
        pharmacy=pharmacy, created_at__date__gte=start_date, created_at__date__lte=end_date
    ).exclude(status='CANCELLED')
    marketplace_sales = float(orders.aggregate(t=Sum('total_amount'))['t'] or 0)

    returns = BillReturn.objects.filter(pharmacy=pharmacy, created_at__date__gte=start_date, created_at__date__lte=end_date)
    refunds = float(returns.aggregate(t=Sum('refund_amount'))['t'] or 0)

    purchases_qs = Purchase.objects.filter(pharmacy=pharmacy, purchase_date__gte=start_date, purchase_date__lte=end_date)
    purchases_total = float(purchases_qs.aggregate(t=Sum('total_amount'))['t'] or 0)

    expenses_qs = Expense.objects.filter(pharmacy=pharmacy, expense_date__gte=start_date, expense_date__lte=end_date)
    expenses_total = float(expenses_qs.aggregate(t=Sum('amount'))['t'] or 0)

    bill_items = BillItem.objects.filter(bill__pharmacy=pharmacy, bill__created_at__date__gte=start_date, bill__created_at__date__lte=end_date)
    cogs = float(sum((bi.purchase_cost * bi.quantity) for bi in bill_items))

    total_sales = counter_sales + marketplace_sales
    gross_profit = total_sales - refunds - cogs
    net_profit = gross_profit - expenses_total

    # Stock metrics
    batches = MedicineBatch.objects.filter(medicine__pharmacy=pharmacy, is_active=True)
    available_stock = int(batches.aggregate(t=Sum('available_stock'))['t'] or 0)
    stock_value = float(sum((b.available_stock * b.purchase_price) for b in batches))

    today = timezone.localdate()
    expiring_soon_date = today + timedelta(days=30)
    low_stock_meds = []
    out_of_stock_meds = []
    for med in Medicine.objects.filter(pharmacy=pharmacy, is_active=True).prefetch_related('batches'):
        avail = med.total_available_stock
        if avail <= 0:
            out_of_stock_meds.append({'id': med.id, 'name': med.name, 'available_stock': 0, 'min_stock_alert': med.min_stock_alert})
        elif avail <= med.min_stock_alert:
            low_stock_meds.append({'id': med.id, 'name': med.name, 'available_stock': avail, 'min_stock_alert': med.min_stock_alert})

    expiring_batches = [
        {
            'id': b.id, 'medicine_name': b.medicine.name, 'batch_number': b.batch_number,
            'expiry_date': b.expiry_date.isoformat(), 'available_stock': b.available_stock,
        }
        for b in batches.filter(expiry_date__lte=expiring_soon_date, available_stock__gt=0).select_related('medicine')[:20]
    ]

    # Top selling medicines
    top_meds = list(
        bill_items.values('medicine_name')
        .annotate(qty_sold=Sum('quantity'), revenue=Sum('line_total'))
        .order_by('-qty_sold')[:8]
    )

    # Daily sales series
    daily_bills = list(
        bills.annotate(day=TruncDate('created_at'))
        .values('day')
        .annotate(sales=Sum('total_amount'))
        .order_by('day')
    )

    return Response({
        'period': {'start_date': str(start_date), 'end_date': str(end_date)},
        'financials': {
            'total_sales': round(total_sales, 2),
            'counter_sales': round(counter_sales, 2),
            'marketplace_sales': round(marketplace_sales, 2),
            'purchases': round(purchases_total, 2),
            'expenses': round(expenses_total, 2),
            'refunds': round(refunds, 2),
            'discounts': round(discounts, 2),
            'cogs': round(cogs, 2),
            'gross_profit': round(gross_profit, 2),
            'net_profit': round(net_profit, 2),
        },
        'stock': {
            'available_stock': available_stock,
            'stock_value': round(stock_value, 2),
            'low_stock_count': len(low_stock_meds),
            'out_of_stock_count': len(out_of_stock_meds),
            'expiring_soon_count': len(expiring_batches),
        },
        'alerts': {
            'low_stock': low_stock_meds[:15],
            'out_of_stock': out_of_stock_meds[:15],
            'expiring_soon': expiring_batches,
        },
        'top_medicines': [{'name': m['medicine_name'], 'qty_sold': m['qty_sold'], 'revenue': float(m['revenue'])} for m in top_meds],
        'daily_sales': [{'date': d['day'].isoformat(), 'sales': float(d['sales'])} for d in daily_bills],
        'recent_bills': [
            {'id': b.id, 'bill_number': b.bill_number, 'total_amount': float(b.total_amount), 'payment_method': b.payment_method, 'status': b.status, 'created_at': b.created_at.isoformat()}
            for b in bills[:10]
        ],
        'recent_returns': [
            {'id': r.id, 'return_number': r.return_number, 'refund_amount': float(r.refund_amount), 'inspection_status': r.inspection_status, 'created_at': r.created_at.isoformat()}
            for r in returns[:10]
        ],
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def export_report_csv(request):
    pharmacy = _resolve_pharmacy(request.user)
    if not pharmacy:
        return Response({'detail': 'Pharmacy access required.'}, status=status.HTTP_403_FORBIDDEN)

    report_type = request.GET.get('type', 'inventory')
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = f'attachment; filename="{pharmacy.name}_{report_type}_report.csv"'
    writer = csv.writer(response)

    if report_type == 'batches':
        writer.writerow(['Medicine', 'Batch Number', 'Expiry Date', 'Purchase Price', 'Selling Price', 'Available Stock', 'Sold Stock'])
        for b in MedicineBatch.objects.filter(medicine__pharmacy=pharmacy, is_active=True).select_related('medicine'):
            writer.writerow([b.medicine.name, b.batch_number, b.expiry_date, b.purchase_price, b.selling_price, b.available_stock, b.sold_stock])
    elif report_type == 'suppliers':
        writer.writerow(['Name', 'Phone', 'Email', 'Address', 'License Number'])
        for s in Supplier.objects.filter(pharmacy=pharmacy, is_active=True):
            writer.writerow([s.name, s.phone, s.email, s.address, s.license_number])
    elif report_type == 'purchases':
        writer.writerow(['Invoice Number', 'Supplier', 'Purchase Date', 'Total Amount'])
        for p in Purchase.objects.filter(pharmacy=pharmacy).select_related('supplier'):
            writer.writerow([p.invoice_number, p.supplier.name if p.supplier else '', p.purchase_date, p.total_amount])
    else:
        writer.writerow(['Name', 'Generic Name', 'Brand', 'Form', 'Strength', 'Available Stock', 'Price 1x1', 'Price 1xN', 'Show Online'])
        for m in Medicine.objects.filter(pharmacy=pharmacy, is_active=True).prefetch_related('batches'):
            writer.writerow([m.name, m.generic_name, m.brand, m.form, m.strength, m.total_available_stock, m.price_single or '', m.price_pack or '', m.show_price_online])

    return response
