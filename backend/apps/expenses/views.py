from decimal import Decimal
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from pharmacies.models import Pharmacy, PharmacyEmployee
from .models import Expense


def _resolve_pharmacy(user):
    if user.role == 'PHARMACY_OWNER':
        return Pharmacy.objects.filter(owner=user).first()
    if user.role == 'PHARMACY_EMPLOYEE':
        emp = PharmacyEmployee.objects.select_related('pharmacy').filter(user=user, is_active=True).first()
        return emp.pharmacy if emp else None
    return None


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def expenses_list_create(request):
    pharmacy = _resolve_pharmacy(request.user)
    if not pharmacy:
        return Response({'detail': 'Pharmacy access required.'}, status=status.HTTP_403_FORBIDDEN)

    if request.method == 'GET':
        qs = Expense.objects.filter(pharmacy=pharmacy)[:100]
        return Response([
            {
                'id': e.id, 'title': e.title, 'category': e.category,
                'amount': float(e.amount), 'expense_date': e.expense_date.isoformat(),
                'notes': e.notes,
            }
            for e in qs
        ])

    title = (request.data.get('title') or '').strip()
    amount = Decimal(str(request.data.get('amount') or 0))
    expense_date = request.data.get('expense_date')
    if not title or amount <= 0 or not expense_date:
        return Response({'detail': 'Title, positive amount, and date are required.'}, status=status.HTTP_400_BAD_REQUEST)

    e = Expense.objects.create(
        pharmacy=pharmacy,
        title=title,
        category=request.data.get('category', 'OTHER'),
        amount=amount,
        expense_date=expense_date,
        notes=(request.data.get('notes') or '').strip(),
        created_by=request.user,
    )
    return Response({'id': e.id, 'title': e.title, 'category': e.category, 'amount': float(e.amount), 'expense_date': e.expense_date.isoformat()}, status=status.HTTP_201_CREATED)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def expense_delete(request, expense_id):
    pharmacy = _resolve_pharmacy(request.user)
    if not pharmacy:
        return Response({'detail': 'Pharmacy access required.'}, status=status.HTTP_403_FORBIDDEN)
    e = Expense.objects.filter(id=expense_id, pharmacy=pharmacy).first()
    if not e:
        return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)
    e.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)
