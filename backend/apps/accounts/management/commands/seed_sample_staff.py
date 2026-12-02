from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.db import transaction
from accounts.models import UserRole, AccountStatus, normalize_email_address, normalize_phone_number
from pharmacies.models import Pharmacy, PharmacyEmployee, PharmacyRole

User = get_user_model()


SAMPLE_STAFF_SPECS = [
    {
        'pharmacy_name': 'Khyber Medical Store',
        'email': 'demo.pharmacist.khyber@dispensarycare.com',
        'username': 'demo_pharm_khyber',
        'password': 'DemoStaff123!',
        'first_name': 'Zainab',
        'last_name': 'Noor',
        'phone_number': '+923009001101',
        'role_code': 'PHARMACIST',
        'role_name': 'Licensed Pharmacist (Demo)',
        'can_manage_inventory': True,
        'can_process_sales': True,
        'can_view_reports': False,
        'can_manage_orders': True,
        'can_confirm_phone_orders': True,
        'can_change_password': True,
    },
    {
        'pharmacy_name': 'Punjab Pharmacy Care',
        'email': 'demo.cashier.punjab@dispensarycare.com',
        'username': 'demo_cashier_punjab',
        'password': 'DemoStaff123!',
        'first_name': 'Bilal',
        'last_name': 'Raza',
        'phone_number': '+923009001102',
        'role_code': 'CASHIER',
        'role_name': 'Counter Cashier (Demo)',
        'can_manage_inventory': False,
        'can_process_sales': True,
        'can_view_reports': False,
        'can_manage_orders': False,
        'can_confirm_phone_orders': False,
        'can_change_password': True,
    },
    {
        'pharmacy_name': 'Capital Chemist Hub',
        'email': 'demo.manager.capital@dispensarycare.com',
        'username': 'demo_mgr_capital',
        'password': 'DemoStaff123!',
        'first_name': 'Omar',
        'last_name': 'Farooq',
        'phone_number': '+923009001103',
        'role_code': 'MANAGER',
        'role_name': 'Operations Manager (Demo)',
        'can_manage_inventory': True,
        'can_process_sales': True,
        'can_view_reports': True,
        'can_manage_orders': True,
        'can_confirm_phone_orders': True,
        'can_change_password': True,
    },
    {
        'pharmacy_name': 'Shaheen Chemist',
        'email': 'demo.restricted.shaheen@dispensarycare.com',
        'username': 'demo_locked_shaheen',
        'password': 'DemoStaff123!',
        'first_name': 'Imran',
        'last_name': 'Qureshi',
        'phone_number': '+923009001104',
        'role_code': 'ORDER_HANDLER',
        'role_name': 'Order Dispatcher (Demo - Locked Password)',
        'can_manage_inventory': False,
        'can_process_sales': False,
        'can_view_reports': False,
        'can_manage_orders': True,
        'can_confirm_phone_orders': True,
        'can_change_password': False,
    },
]


class Command(BaseCommand):
    help = 'Idempotently creates sample staff accounts linked to existing demo pharmacies without overwriting real users or existing passwords.'

    def handle(self, *args, **options):
        created_count = 0
        existing_count = 0

        for spec in SAMPLE_STAFF_SPECS:
            pharmacy = Pharmacy.objects.filter(name__iexact=spec['pharmacy_name']).first()
            if not pharmacy:
                self.stdout.write(self.style.WARNING(f"Pharmacy '{spec['pharmacy_name']}' not found; skipping {spec['email']}."))
                continue

            clean_email = normalize_email_address(spec['email'])
            norm_phone = normalize_phone_number(spec['phone_number'])

            user = User.objects.filter(email__iexact=clean_email).first()
            if user:
                existing_count += 1
                self.stdout.write(f"Already exists (preserved): {clean_email} -> {pharmacy.name}")
                continue

            if norm_phone and User.objects.filter(phone_number=norm_phone).exists():
                norm_phone = None

            role_obj = PharmacyRole.objects.filter(code=spec['role_code'], pharmacy__isnull=True).first()

            with transaction.atomic():
                user = User.objects.create_user(
                    username=spec['username'],
                    email=clean_email,
                    password=spec['password'],
                    first_name=spec['first_name'],
                    last_name=spec['last_name'],
                    phone_number=norm_phone,
                    role=UserRole.PHARMACY_EMPLOYEE,
                    city=pharmacy.city,
                    address=pharmacy.address,
                    is_email_verified=True,
                    is_active=True,
                    account_status=AccountStatus.ACTIVE,
                )

                PharmacyEmployee.objects.create(
                    pharmacy=pharmacy,
                    user=user,
                    role=role_obj,
                    role_name=spec['role_name'],
                    can_manage_inventory=spec['can_manage_inventory'],
                    can_process_sales=spec['can_process_sales'],
                    can_view_reports=spec['can_view_reports'],
                    can_manage_orders=spec['can_manage_orders'],
                    can_confirm_phone_orders=spec['can_confirm_phone_orders'],
                    can_change_password=spec['can_change_password'],
                    must_change_password=False,
                    account_status='ACTIVE',
                    is_active=True,
                )
                created_count += 1
                self.stdout.write(self.style.SUCCESS(f"Created sample staff: {clean_email} @ {pharmacy.name}"))

        self.stdout.write(self.style.SUCCESS(f"Done. Created: {created_count}, Already existed: {existing_count}"))
