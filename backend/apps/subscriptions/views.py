from rest_framework import status, permissions, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone
from accounts.permissions import IsSuperAdmin, IsPharmacyOwner
from .models import SubscriptionPlan, PharmacySubscription
from .serializers import SubscriptionPlanSerializer, PharmacySubscriptionSerializer
from pharmacies.models import Pharmacy


class SubscriptionPlanListCreateView(APIView):
    """
    List active subscription plans (public/pharmacy) or create new plans (Super Admin).
    """
    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAuthenticated(), IsSuperAdmin()]
        return [permissions.AllowAny()]

    def get(self, request):
        if request.user.is_authenticated and getattr(request.user, 'is_superadmin', False):
            plans = SubscriptionPlan.objects.all().order_by('price_pkr')
        else:
            plans = SubscriptionPlan.objects.filter(is_active=True).order_by('price_pkr')
        return Response(SubscriptionPlanSerializer(plans, many=True).data)

    def post(self, request):
        serializer = SubscriptionPlanSerializer(data=request.data)
        if serializer.is_valid():
            plan = serializer.save()
            return Response(SubscriptionPlanSerializer(plan).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class SubscriptionPlanDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Super Admin endpoint to inspect, update, or archive a subscription plan."""
    queryset = SubscriptionPlan.objects.all()
    serializer_class = SubscriptionPlanSerializer
    permission_classes = [permissions.IsAuthenticated, IsSuperAdmin]


class MyPharmacySubscriptionView(APIView):
    """
    Retrieve or change the authenticated pharmacy owner's active subscription tier.
    """
    permission_classes = [permissions.IsAuthenticated, IsPharmacyOwner]

    def get(self, request):
        pharmacy = request.user.pharmacy
        if not pharmacy:
            return Response({'detail': 'No pharmacy profile found.'}, status=status.HTTP_404_NOT_FOUND)

        sub = getattr(pharmacy, 'subscription', None)
        if not sub:
            # Auto-assign Free Trial if no subscription exists
            trial_plan = SubscriptionPlan.objects.filter(code='TRIAL').first()
            if not trial_plan:
                trial_plan = SubscriptionPlan.objects.create(
                    name="14-Day Free Trial",
                    code="TRIAL",
                    price_pkr=0.00,
                    billing_cycle="MONTHLY",
                    max_employees=2,
                    has_pos=True,
                    has_advanced_inventory=True,
                    has_reports=False
                )
            sub = PharmacySubscription.objects.create(
                pharmacy=pharmacy,
                plan=trial_plan,
                status='TRIAL',
                end_date=timezone.now().date() + timezone.timedelta(days=14)
            )

        return Response(PharmacySubscriptionSerializer(sub).data)

    def post(self, request):
        pharmacy = request.user.pharmacy
        if not pharmacy:
            return Response({'detail': 'No pharmacy found.'}, status=status.HTTP_404_NOT_FOUND)

        plan_id = request.data.get('plan_id')
        plan = get_object_or_404(SubscriptionPlan, id=plan_id, is_active=True)

        sub, created = PharmacySubscription.objects.get_or_create(
            pharmacy=pharmacy,
            defaults={
                'plan': plan,
                'status': 'ACTIVE',
                'end_date': timezone.now().date() + timezone.timedelta(days=30)
            }
        )
        if not created:
            sub.plan = plan
            sub.status = 'ACTIVE'
            sub.end_date = timezone.now().date() + timezone.timedelta(days=30)
            sub.save()

        return Response(PharmacySubscriptionSerializer(sub).data, status=status.HTTP_200_OK)


class SuperAdminSubscriptionListView(generics.ListAPIView):
    """Super Admin view to list all pharmacy subscriptions with pharmacy and plan details."""
    queryset = PharmacySubscription.objects.all().select_related('pharmacy', 'plan').order_by('-start_date')
    serializer_class = PharmacySubscriptionSerializer
    permission_classes = [permissions.IsAuthenticated, IsSuperAdmin]
