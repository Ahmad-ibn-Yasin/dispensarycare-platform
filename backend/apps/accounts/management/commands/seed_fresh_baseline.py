from datetime import date, timedelta
from decimal import Decimal
from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone

from accounts.models import UserRole, AccountStatus, EmailOTP, AuditLog, normalize_email_address, normalize_phone_number
from pharmacies.models import Pharmacy, PharmacyStatus, PharmacyRole, PharmacyEmployee
from inventory.models import MedicineCategory, Medicine, MedicineBatch, StockMovement
from orders.models import Order, OrderItem, OrderStatusHistory
from subscriptions.models import SubscriptionPlan, PharmacySubscription

User = get_user_model()


# ==============================================================================
# DEMO BASELINE SPECIFICATION (CLEARLY MARKED AS DEMO DATA)
# ==============================================================================

SUPERADMIN_SPEC = {
    'username': 'dc_superadmin',
    'email': 'superadmin@dispensarycare.com',
    'phone_number': '+923000000001',
    'first_name': 'Ahsan',
    'last_name': 'Mahmood',
    'password': 'DC_Admin#2026!Secure',
}

PHARMACY_SPECS = [
    {
        'owner': {
            'username': 'owner_crescent',
            'email': 'owner.crescent@dispensarycare.com',
            'phone_number': '+923001000001',
            'first_name': 'Tariq',
            'last_name': 'Mehmood',
            'password': 'DC_Owner#2026!1',
        },
        'pharmacy': {
            'name': 'Crescent Care Pharmacy',
            'license_number': 'DEMO-LIC-MWI-001',
            'phone_number': '+923001000001',
            'email': 'owner.crescent@dispensarycare.com',
            'address': 'Shop 12, Opposite DHQ Hospital Gate, Hospital Road',
            'city': 'Mianwali',
            'area': 'DHQ Hospital Road',
            'latitude': Decimal('32.583900'),
            'longitude': Decimal('71.537000'),
            'opening_time': '08:00:00',
            'closing_time': '23:30:00',
        },
        'plan_code': 'PRO',
        'staff': [
            {
                'username': 'staff_crescent_mgr',
                'email': 'staff.manager.crescent@dispensarycare.com',
                'phone_number': '+923002000001',
                'first_name': 'Farhan',
                'last_name': 'Ali',
                'role_code': 'MANAGER',
                'role_name': 'Operations Manager',
                'can_manage_inventory': True,
                'can_process_sales': True,
                'can_view_reports': True,
                'can_manage_orders': True,
                'can_confirm_phone_orders': True,
                'can_change_password': True,
            },
            {
                'username': 'staff_crescent_pharm',
                'email': 'staff.pharmacist.crescent@dispensarycare.com',
                'phone_number': '+923002000002',
                'first_name': 'Hina',
                'last_name': 'Riaz',
                'role_code': 'PHARMACIST',
                'role_name': 'Licensed Pharmacist',
                'can_manage_inventory': True,
                'can_process_sales': True,
                'can_view_reports': False,
                'can_manage_orders': True,
                'can_confirm_phone_orders': True,
                'can_change_password': True,
            },
            {
                'username': 'staff_crescent_cashier',
                'email': 'staff.cashier.crescent@dispensarycare.com',
                'phone_number': '+923002000003',
                'first_name': 'Bilal',
                'last_name': 'Ahmed',
                'role_code': 'CASHIER',
                'role_name': 'Counter Cashier',
                'can_manage_inventory': False,
                'can_process_sales': True,
                'can_view_reports': False,
                'can_manage_orders': False,
                'can_confirm_phone_orders': False,
                'can_change_password': False,
            },
        ],
    },
    {
        'owner': {
            'username': 'owner_greenleaf',
            'email': 'owner.greenleaf@dispensarycare.com',
            'phone_number': '+923001000002',
            'first_name': 'Sanaullah',
            'last_name': 'Khan',
            'password': 'DC_Owner#2026!2',
        },
        'pharmacy': {
            'name': 'GreenLeaf Pharmacy',
            'license_number': 'DEMO-LIC-LHR-002',
            'phone_number': '+923001000002',
            'email': 'owner.greenleaf@dispensarycare.com',
            'address': '45-B Main Boulevard, Gulberg III',
            'city': 'Lahore',
            'area': 'Gulberg III',
            'latitude': Decimal('31.510200'),
            'longitude': Decimal('74.344100'),
            'opening_time': '09:00:00',
            'closing_time': '23:59:00',
        },
        'plan_code': 'ENTERPRISE',
        'staff': [
            {
                'username': 'staff_greenleaf_pharm',
                'email': 'staff.pharmacist.greenleaf@dispensarycare.com',
                'phone_number': '+923002000004',
                'first_name': 'Ayesha',
                'last_name': 'Siddiqui',
                'role_code': 'PHARMACIST',
                'role_name': 'Senior Pharmacist',
                'can_manage_inventory': True,
                'can_process_sales': True,
                'can_view_reports': False,
                'can_manage_orders': True,
                'can_confirm_phone_orders': True,
                'can_change_password': True,
            },
            {
                'username': 'staff_greenleaf_inv',
                'email': 'staff.inventory.greenleaf@dispensarycare.com',
                'phone_number': '+923002000005',
                'first_name': 'Usman',
                'last_name': 'Ghani',
                'role_code': 'INVENTORY_MANAGER',
                'role_name': 'Inventory Controller',
                'can_manage_inventory': True,
                'can_process_sales': False,
                'can_view_reports': True,
                'can_manage_orders': False,
                'can_confirm_phone_orders': False,
                'can_change_password': True,
            },
        ],
    },
    {
        'owner': {
            'username': 'owner_margalla',
            'email': 'owner.margalla@dispensarycare.com',
            'phone_number': '+923001000003',
            'first_name': 'Faisal',
            'last_name': 'Qureshi',
            'password': 'DC_Owner#2026!3',
        },
        'pharmacy': {
            'name': 'Margalla Medicos',
            'license_number': 'DEMO-LIC-ISB-003',
            'phone_number': '+923001000003',
            'email': 'owner.margalla@dispensarycare.com',
            'address': 'Plot 8, Jinnah Avenue, Blue Area F-6',
            'city': 'Islamabad',
            'area': 'Blue Area',
            'latitude': Decimal('33.710400'),
            'longitude': Decimal('73.056100'),
            'opening_time': '08:30:00',
            'closing_time': '23:00:00',
        },
        'plan_code': 'PRO',
        'staff': [
            {
                'username': 'staff_margalla_mgr',
                'email': 'staff.manager.margalla@dispensarycare.com',
                'phone_number': '+923002000006',
                'first_name': 'Zainab',
                'last_name': 'Raza',
                'role_code': 'MANAGER',
                'role_name': 'Store Manager',
                'can_manage_inventory': True,
                'can_process_sales': True,
                'can_view_reports': True,
                'can_manage_orders': True,
                'can_confirm_phone_orders': True,
                'can_change_password': True,
            },
            {
                'username': 'staff_margalla_orders',
                'email': 'staff.orders.margalla@dispensarycare.com',
                'phone_number': '+923002000007',
                'first_name': 'Hamza',
                'last_name': 'Tariq',
                'role_code': 'ORDER_HANDLER',
                'role_name': 'Order Dispatcher',
                'can_manage_inventory': False,
                'can_process_sales': False,
                'can_view_reports': False,
                'can_manage_orders': True,
                'can_confirm_phone_orders': True,
                'can_change_password': True,
            },
        ],
    },
    {
        'owner': {
            'username': 'owner_potohar',
            'email': 'owner.potohar@dispensarycare.com',
            'phone_number': '+923001000004',
            'first_name': 'Nadia',
            'last_name': 'Javed',
            'password': 'DC_Owner#2026!4',
        },
        'pharmacy': {
            'name': 'Potohar Wellness Pharmacy',
            'license_number': 'DEMO-LIC-RWP-004',
            'phone_number': '+923001000004',
            'email': 'owner.potohar@dispensarycare.com',
            'address': 'Bank Road, Saddar Cantonment',
            'city': 'Rawalpindi',
            'area': 'Saddar',
            'latitude': Decimal('33.597300'),
            'longitude': Decimal('73.051800'),
            'opening_time': '08:00:00',
            'closing_time': '22:30:00',
        },
        'plan_code': 'GROWTH',
        'staff': [
            {
                'username': 'staff_potohar_pharm',
                'email': 'staff.pharmacist.potohar@dispensarycare.com',
                'phone_number': '+923002000008',
                'first_name': 'Saad',
                'last_name': 'Malik',
                'role_code': 'PHARMACIST',
                'role_name': 'Dispensing Pharmacist',
                'can_manage_inventory': True,
                'can_process_sales': True,
                'can_view_reports': False,
                'can_manage_orders': True,
                'can_confirm_phone_orders': True,
                'can_change_password': True,
            },
            {
                'username': 'staff_potohar_cashier',
                'email': 'staff.cashier.potohar@dispensarycare.com',
                'phone_number': '+923002000009',
                'first_name': 'Mahnoor',
                'last_name': 'Aziz',
                'role_code': 'CASHIER',
                'role_name': 'POS Cashier',
                'can_manage_inventory': False,
                'can_process_sales': True,
                'can_view_reports': False,
                'can_manage_orders': False,
                'can_confirm_phone_orders': False,
                'can_change_password': True,
            },
        ],
    },
    {
        'owner': {
            'username': 'owner_indus',
            'email': 'owner.indus@dispensarycare.com',
            'phone_number': '+923001000005',
            'first_name': 'Kamran',
            'last_name': 'Haider',
            'password': 'DC_Owner#2026!5',
        },
        'pharmacy': {
            'name': 'Indus Valley Chemist',
            'license_number': 'DEMO-LIC-MWI-005',
            'phone_number': '+923001000005',
            'email': 'owner.indus@dispensarycare.com',
            'address': 'Shop 4, Main Kachehri Bazar',
            'city': 'Mianwali',
            'area': 'Kachehri Bazar',
            'latitude': Decimal('32.577200'),
            'longitude': Decimal('71.545800'),
            'opening_time': '08:00:00',
            'closing_time': '22:00:00',
        },
        'plan_code': 'STARTER',
        'staff': [
            {
                'username': 'staff_indus_mgr',
                'email': 'staff.manager.indus@dispensarycare.com',
                'phone_number': '+923002000010',
                'first_name': 'Waqas',
                'last_name': 'Bhatti',
                'role_code': 'MANAGER',
                'role_name': 'Pharmacy Manager',
                'can_manage_inventory': True,
                'can_process_sales': True,
                'can_view_reports': True,
                'can_manage_orders': True,
                'can_confirm_phone_orders': True,
                'can_change_password': True,
            },
        ],
    },
]

STAFF_PASSWORD = 'DC_Staff#2026!Demo'
CUSTOMER_PASSWORD = 'DC_Customer#2026!Demo'

CUSTOMER_SPECS = [
    {
        'username': 'cust_zoya',
        'email': 'customer.zoya@dispensarycare.com',
        'phone_number': '+923003000001',
        'first_name': 'Zoya',
        'last_name': 'Khan',
        'city': 'Mianwali',
        'area': 'PAF Colony',
        'address': 'House 14, PAF Colony, Mianwali',
    },
    {
        'username': 'cust_omar',
        'email': 'customer.omar@dispensarycare.com',
        'phone_number': '+923003000002',
        'first_name': 'Omar',
        'last_name': 'Farooq',
        'city': 'Lahore',
        'area': 'Model Town',
        'address': 'House 22-C, Block C, Model Town, Lahore',
    },
    {
        'username': 'cust_fatima',
        'email': 'customer.fatima@dispensarycare.com',
        'phone_number': '+923003000003',
        'first_name': 'Fatima',
        'last_name': 'Zahra',
        'city': 'Islamabad',
        'area': 'G-9/2',
        'address': 'Street 18, House 9, Sector G-9/2, Islamabad',
    },
    {
        'username': 'cust_hassan',
        'email': 'customer.hassan@dispensarycare.com',
        'phone_number': '+923003000004',
        'first_name': 'Hassan',
        'last_name': 'Raza',
        'city': 'Rawalpindi',
        'area': 'Chaklala Scheme III',
        'address': 'Lane 5, House 41, Chaklala Scheme III, Rawalpindi',
    },
    {
        'username': 'cust_maryam',
        'email': 'customer.maryam@dispensarycare.com',
        'phone_number': '+923003000005',
        'first_name': 'Maryam',
        'last_name': 'Nawazish',
        'city': 'Mianwali',
        'area': 'Kachehri Road',
        'address': 'Mohallah Zafarabad, Kachehri Road, Mianwali',
    },
]

CATEGORY_SPECS = [
    ('Pain Relief & Fever', 'Analgesics, antipyretics, and anti-inflammatory medicines.'),
    ('Antibiotics', 'Prescription antibacterial treatments.'),
    ('Allergy & Sinus', 'Antihistamines and nasal relief.'),
    ('Digestive Health', 'Antacids, proton pump inhibitors, and digestive support.'),
    ('Vitamins & Immunity', 'Daily multivitamins, calcium, and immune supplements.'),
    ('Diabetes & Heart Care', 'Blood sugar and blood pressure maintenance.'),
]

# Base medicine catalog replicated cleanly with pharmacy-specific pricing & batches
BASE_MEDICINES = [
    {
        'name': 'Panadol',
        'generic_name': 'Paracetamol',
        'brand': 'GSK (Demo)',
        'strength': '500mg',
        'form': 'TABLET',
        'category': 'Pain Relief & Fever',
        'description': 'Fast relief for headache, fever, and mild body aches.',
        'min_stock_alert': 15,
        'is_prescription_required': False,
        'purchase_price': Decimal('28.00'),
        'selling_price': Decimal('35.00'),
        'stock': 120,
        'expiry_days': 420,
    },
    {
        'name': 'Brufen',
        'generic_name': 'Ibuprofen',
        'brand': 'Abbott (Demo)',
        'strength': '400mg',
        'form': 'TABLET',
        'category': 'Pain Relief & Fever',
        'description': 'Anti-inflammatory pain reliever for muscle and joint discomfort.',
        'min_stock_alert': 10,
        'is_prescription_required': False,
        'purchase_price': Decimal('42.00'),
        'selling_price': Decimal('55.00'),
        'stock': 85,
        'expiry_days': 360,
    },
    {
        'name': 'Augmentin',
        'generic_name': 'Amoxicillin + Clavulanic Acid',
        'brand': 'GSK (Demo)',
        'strength': '625mg',
        'form': 'TABLET',
        'category': 'Antibiotics',
        'description': 'Broad-spectrum antibiotic. Valid prescription required.',
        'min_stock_alert': 10,
        'is_prescription_required': True,
        'purchase_price': Decimal('260.00'),
        'selling_price': Decimal('320.00'),
        'stock': 40,
        'expiry_days': 280,
    },
    {
        'name': 'Softin',
        'generic_name': 'Loratadine',
        'brand': 'Getz Pharma (Demo)',
        'strength': '10mg',
        'form': 'TABLET',
        'category': 'Allergy & Sinus',
        'description': 'Non-drowsy allergy relief for sneezing and watery eyes.',
        'min_stock_alert': 12,
        'is_prescription_required': False,
        'purchase_price': Decimal('85.00'),
        'selling_price': Decimal('110.00'),
        'stock': 7,  # Low stock example!
        'expiry_days': 190,
    },
    {
        'name': 'Risek',
        'generic_name': 'Omeprazole',
        'brand': 'Getz Pharma (Demo)',
        'strength': '20mg',
        'form': 'CAPSULE',
        'category': 'Digestive Health',
        'description': 'Acid reflux and heartburn relief.',
        'min_stock_alert': 10,
        'is_prescription_required': False,
        'purchase_price': Decimal('150.00'),
        'selling_price': Decimal('190.00'),
        'stock': 65,
        'expiry_days': 310,
    },
    {
        'name': 'CaC-1000 Plus',
        'generic_name': 'Calcium + Vitamin C + D3',
        'brand': 'GSK (Demo)',
        'strength': '1000mg',
        'form': 'TABLET',
        'category': 'Vitamins & Immunity',
        'description': 'Effervescent calcium and vitamin supplement.',
        'min_stock_alert': 10,
        'is_prescription_required': False,
        'purchase_price': Decimal('210.00'),
        'selling_price': Decimal('260.00'),
        'stock': 50,
        'expiry_days': 450,
    },
    {
        'name': 'Glucophage',
        'generic_name': 'Metformin HCl',
        'brand': 'Martin Dow (Demo)',
        'strength': '500mg',
        'form': 'TABLET',
        'category': 'Diabetes & Heart Care',
        'description': 'Blood glucose management for Type 2 diabetes.',
        'min_stock_alert': 15,
        'is_prescription_required': True,
        'purchase_price': Decimal('75.00'),
        'selling_price': Decimal('95.00'),
        'stock': 95,
        'expiry_days': 390,
    },
]


class Command(BaseCommand):
    help = 'Creates the clean DispensaryCare baseline dataset. Pass --reset --confirm-reset for an intentional full wipe & rebuild.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--reset',
            action='store_true',
            help='Wipe previous demo/test records before recreating the fresh baseline dataset.',
        )
        parser.add_argument(
            '--confirm-reset',
            action='store_true',
            help='Required confirmation flag when using --reset.',
        )

    def handle(self, *args, **options):
        do_reset = options['reset']
        confirm_reset = options['confirm_reset']

        if do_reset and not confirm_reset:
            raise CommandError('Refusing destructive reset without --confirm-reset flag.')

        with transaction.atomic():
            if do_reset:
                self._wipe_in_fk_order()

            plans = self._ensure_plans()
            roles = self._ensure_system_roles()
            categories = self._ensure_categories()

            superadmin = self._ensure_superadmin()
            pharmacies = []
            staff_by_pharmacy = {}

            for p_idx, spec in enumerate(PHARMACY_SPECS):
                owner = self._ensure_owner(spec['owner'])
                pharmacy = self._ensure_pharmacy(owner, spec['pharmacy'], superadmin)
                pharmacies.append(pharmacy)

                # Subscription
                plan = plans[spec['plan_code']]
                PharmacySubscription.objects.get_or_create(
                    pharmacy=pharmacy,
                    defaults={
                        'plan': plan,
                        'status': 'ACTIVE',
                        'start_date': date.today() - timedelta(days=15),
                        'end_date': date.today() + timedelta(days=350),
                        'notes': 'Demo baseline subscription',
                    },
                )

                # Staff
                staff_list = []
                for s_spec in spec['staff']:
                    emp = self._ensure_staff(pharmacy, s_spec, roles)
                    staff_list.append(emp)
                staff_by_pharmacy[pharmacy.id] = staff_list

                # Medicines, Batches, and StockMovements
                self._ensure_inventory(pharmacy, owner, categories, p_idx)

            customers = [self._ensure_customer(c) for c in CUSTOMER_SPECS]

            # Orders, OrderItems, OrderStatusHistory, and matching StockMovements
            if Order.objects.count() == 0:
                self._create_sample_orders(pharmacies, customers, staff_by_pharmacy)

            AuditLog.log_action(
                action='BASELINE_DATASET_SEEDED',
                user=superadmin,
                target_type='System',
                target_id='baseline',
                details={'reset': do_reset, 'pharmacies': len(pharmacies), 'customers': len(customers)},
            )

        self.stdout.write(self.style.SUCCESS('DispensaryCare fresh baseline dataset ready.'))

    def _wipe_in_fk_order(self):
        self.stdout.write('Wiping previous records in safe foreign-key order...')
        OrderStatusHistory.objects.all().delete()
        OrderItem.objects.all().delete()
        Order.objects.all().delete()
        StockMovement.objects.all().delete()
        MedicineBatch.objects.all().delete()
        Medicine.objects.all().delete()
        MedicineCategory.objects.all().delete()
        PharmacySubscription.objects.all().delete()
        PharmacyEmployee.objects.all().delete()
        Pharmacy.objects.all().delete()
        PharmacyRole.objects.filter(pharmacy__isnull=False).delete()
        EmailOTP.objects.all().delete()
        AuditLog.objects.all().delete()
        User.objects.all().delete()

    def _ensure_plans(self):
        plan_specs = [
            ('Starter', 'STARTER', Decimal('1500.00'), 'MONTHLY', 3, False, False),
            ('Growth', 'GROWTH', Decimal('3000.00'), 'MONTHLY', 5, True, False),
            ('Pro', 'PRO', Decimal('5000.00'), 'MONTHLY', 10, True, True),
            ('Enterprise', 'ENTERPRISE', Decimal('9500.00'), 'MONTHLY', 25, True, True),
        ]
        plans = {}
        for name, code, price, cycle, max_emp, reports, priority in plan_specs:
            plan, _ = SubscriptionPlan.objects.get_or_create(
                code=code,
                defaults={
                    'name': name,
                    'description': f'{name} demo subscription tier',
                    'price_pkr': price,
                    'billing_cycle': cycle,
                    'max_employees': max_emp,
                    'has_pos': True,
                    'has_advanced_inventory': True,
                    'has_reports': reports,
                    'has_marketplace_priority': priority,
                    'is_active': True,
                },
            )
            plans[code] = plan
        return plans

    def _ensure_system_roles(self):
        role_defs = [
            ('Manager', 'MANAGER', True, True, True, True, True),
            ('Pharmacist', 'PHARMACIST', True, True, False, True, True),
            ('Cashier', 'CASHIER', False, True, False, False, False),
            ('Inventory Manager', 'INVENTORY_MANAGER', True, False, True, False, False),
            ('Order Handler', 'ORDER_HANDLER', False, False, False, True, True),
        ]
        roles = {}
        for name, code, inv, sal, rep, ord_p, call_p in role_defs:
            role, _ = PharmacyRole.objects.get_or_create(
                code=code,
                pharmacy=None,
                defaults={
                    'name': name,
                    'description': f'System template for {name}',
                    'can_manage_inventory': inv,
                    'can_process_sales': sal,
                    'can_view_reports': rep,
                    'can_manage_orders': ord_p,
                    'can_confirm_phone_orders': call_p,
                },
            )
            roles[code] = role
        return roles

    def _ensure_categories(self):
        cats = {}
        for name, desc in CATEGORY_SPECS:
            cat, _ = MedicineCategory.objects.get_or_create(
                name=name,
                pharmacy=None,
                defaults={'description': desc},
            )
            cats[name] = cat
        return cats

    def _ensure_superadmin(self):
        email = normalize_email_address(SUPERADMIN_SPEC['email'])
        user = User.objects.filter(email__iexact=email).first()
        if user:
            return user
        return User.objects.create_superuser(
            username=SUPERADMIN_SPEC['username'],
            email=email,
            password=SUPERADMIN_SPEC['password'],
            first_name=SUPERADMIN_SPEC['first_name'],
            last_name=SUPERADMIN_SPEC['last_name'],
            phone_number=normalize_phone_number(SUPERADMIN_SPEC['phone_number']),
            role=UserRole.SUPERADMIN,
            is_email_verified=True,
            is_active=True,
            account_status=AccountStatus.ACTIVE,
        )

    def _ensure_owner(self, spec):
        email = normalize_email_address(spec['email'])
        user = User.objects.filter(email__iexact=email).first()
        if user:
            return user
        return User.objects.create_user(
            username=spec['username'],
            email=email,
            password=spec['password'],
            first_name=spec['first_name'],
            last_name=spec['last_name'],
            phone_number=normalize_phone_number(spec['phone_number']),
            role=UserRole.PHARMACY_OWNER,
            is_email_verified=True,
            is_active=True,
            account_status=AccountStatus.ACTIVE,
        )

    def _ensure_pharmacy(self, owner, spec, superadmin):
        pharmacy = Pharmacy.objects.filter(owner=owner).first()
        if pharmacy:
            return pharmacy
        return Pharmacy.objects.create(
            owner=owner,
            name=spec['name'],
            license_number=spec['license_number'],
            phone_number=normalize_phone_number(spec['phone_number']),
            email=normalize_email_address(spec['email']),
            address=spec['address'],
            city=spec['city'],
            area=spec['area'],
            latitude=spec['latitude'],
            longitude=spec['longitude'],
            opening_time=spec['opening_time'],
            closing_time=spec['closing_time'],
            verification_status=PharmacyStatus.APPROVED,
            is_active=True,
            is_suspended=False,
            verified_at=timezone.now(),
            verified_by=superadmin,
        )

    def _ensure_staff(self, pharmacy, spec, roles):
        email = normalize_email_address(spec['email'])
        user = User.objects.filter(email__iexact=email).first()
        if user:
            return user.employee_profile

        user = User.objects.create_user(
            username=spec['username'],
            email=email,
            password=STAFF_PASSWORD,
            first_name=spec['first_name'],
            last_name=spec['last_name'],
            phone_number=normalize_phone_number(spec['phone_number']),
            role=UserRole.PHARMACY_EMPLOYEE,
            city=pharmacy.city,
            address=pharmacy.address,
            is_email_verified=True,
            is_active=True,
            account_status=AccountStatus.ACTIVE,
        )
        return PharmacyEmployee.objects.create(
            pharmacy=pharmacy,
            user=user,
            role=roles.get(spec['role_code']),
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

    def _ensure_customer(self, spec):
        email = normalize_email_address(spec['email'])
        user = User.objects.filter(email__iexact=email).first()
        if user:
            return user
        return User.objects.create_user(
            username=spec['username'],
            email=email,
            password=CUSTOMER_PASSWORD,
            first_name=spec['first_name'],
            last_name=spec['last_name'],
            phone_number=normalize_phone_number(spec['phone_number']),
            city=spec['city'],
            area=spec['area'],
            address=spec['address'],
            role=UserRole.CUSTOMER,
            is_email_verified=True,
            is_active=True,
            account_status=AccountStatus.ACTIVE,
        )

    def _ensure_inventory(self, pharmacy, owner, categories, p_idx):
        if Medicine.objects.filter(pharmacy=pharmacy).exists():
            return

        today = date.today()
        price_bump = Decimal(p_idx * 2)

        for m_idx, m_spec in enumerate(BASE_MEDICINES):
            med = Medicine.objects.create(
                pharmacy=pharmacy,
                category=categories[m_spec['category']],
                name=m_spec['name'],
                generic_name=m_spec['generic_name'],
                brand=m_spec['brand'],
                strength=m_spec['strength'],
                form=m_spec['form'],
                description=m_spec['description'],
                min_stock_alert=m_spec['min_stock_alert'],
                is_prescription_required=m_spec['is_prescription_required'],
                is_active=True,
            )

            # Primary FEFO Batch (with realistic inward + counter sale movement)
            inward_qty = m_spec['stock'] + 10
            sold_qty = 10 if m_spec['stock'] > 15 else 0
            avail_qty = inward_qty - sold_qty

            batch = MedicineBatch.objects.create(
                medicine=med,
                batch_number=f"DEMO-P{pharmacy.id}-M{m_idx + 1}-A",
                expiry_date=today + timedelta(days=m_spec['expiry_days']),
                purchase_price=m_spec['purchase_price'],
                selling_price=m_spec['selling_price'] + price_bump,
                total_stock=inward_qty,
                available_stock=avail_qty,
                reserved_stock=0,
                sold_stock=sold_qty,
                is_active=True,
            )

            StockMovement.objects.create(
                pharmacy=pharmacy,
                batch=batch,
                movement_type='PURCHASE_INWARD',
                quantity=inward_qty,
                balance_after=inward_qty,
                performed_by=owner,
                reference_id=f"DEMO-PO-{pharmacy.id}-{m_idx + 1}",
                notes='Demo initial stock inward from distributor',
            )

            if sold_qty > 0:
                StockMovement.objects.create(
                    pharmacy=pharmacy,
                    batch=batch,
                    movement_type='COUNTER_SALE',
                    quantity=-sold_qty,
                    balance_after=avail_qty,
                    performed_by=owner,
                    reference_id=f"DEMO-POS-{pharmacy.id}-{m_idx + 1}",
                    notes='Demo counter POS sale',
                )

            # Add a second later-expiry FEFO batch for Panadol and Risek
            if m_spec['name'] in ('Panadol', 'Risek'):
                b2_qty = 50
                b2 = MedicineBatch.objects.create(
                    medicine=med,
                    batch_number=f"DEMO-P{pharmacy.id}-M{m_idx + 1}-B",
                    expiry_date=today + timedelta(days=m_spec['expiry_days'] + 180),
                    purchase_price=m_spec['purchase_price'],
                    selling_price=m_spec['selling_price'] + price_bump,
                    total_stock=b2_qty,
                    available_stock=b2_qty,
                    reserved_stock=0,
                    sold_stock=0,
                    is_active=True,
                )
                StockMovement.objects.create(
                    pharmacy=pharmacy,
                    batch=b2,
                    movement_type='PURCHASE_INWARD',
                    quantity=b2_qty,
                    balance_after=b2_qty,
                    performed_by=owner,
                    reference_id=f"DEMO-PO-{pharmacy.id}-{m_idx + 1}B",
                    notes='Demo secondary FEFO batch inward',
                )

    def _create_sample_orders(self, pharmacies, customers, staff_by_pharmacy):
        # 1. Completed order at Pharmacy 1 (Crescent Care Pharmacy) for Customer 1 (Zoya)
        p1 = pharmacies[0]
        c1 = customers[0]
        p1_staff = staff_by_pharmacy[p1.id][0].user
        b1 = MedicineBatch.objects.filter(medicine__pharmacy=p1, medicine__name='Panadol').first()
        b2 = MedicineBatch.objects.filter(medicine__pharmacy=p1, medicine__name='Risek').first()

        o1 = Order.objects.create(
            order_number='DEMO-ORD-1001',
            pharmacy=p1,
            customer=c1,
            fulfillment_type='PICKUP',
            status='COMPLETED',
            payment_method='CASH_ON_HANDOVER',
            payment_status='PAID',
            delivery_address=c1.address,
            delivery_city=c1.city,
            contact_phone=c1.phone_number,
            customer_notes='Demo completed pickup order',
            call_outcome='CONFIRMED',
            call_attempts=1,
            call_notes='Confirmed by phone for counter pickup',
            phone_confirmed_by=p1_staff,
            phone_confirmed_at=timezone.now() - timedelta(days=1),
            total_amount=(b1.selling_price * 2) + b2.selling_price,
        )
        OrderItem.objects.create(order=o1, batch=b1, medicine_name='Panadol 500mg', quantity=2, unit_price=b1.selling_price, subtotal=b1.selling_price * 2)
        OrderItem.objects.create(order=o1, batch=b2, medicine_name='Risek 20mg', quantity=1, unit_price=b2.selling_price, subtotal=b2.selling_price)
        b1.available_stock -= 2
        b1.sold_stock += 2
        b1.save(update_fields=['available_stock', 'sold_stock'])
        b2.available_stock -= 1
        b2.sold_stock += 1
        b2.save(update_fields=['available_stock', 'sold_stock'])
        StockMovement.objects.create(pharmacy=p1, batch=b1, movement_type='ORDER_COMPLETED', quantity=-2, balance_after=b1.available_stock, performed_by=p1_staff, reference_id=o1.order_number, notes='Demo completed order')
        StockMovement.objects.create(pharmacy=p1, batch=b2, movement_type='ORDER_COMPLETED', quantity=-1, balance_after=b2.available_stock, performed_by=p1_staff, reference_id=o1.order_number, notes='Demo completed order')
        OrderStatusHistory.objects.create(order=o1, status='COMPLETED', changed_by=p1_staff, notes='Demo order handed over and paid in cash.')

        # 2. Confirmed & Reserved order at Pharmacy 2 (GreenLeaf Pharmacy) for Customer 2 (Omar)
        p2 = pharmacies[1]
        c2 = customers[1]
        p2_staff = staff_by_pharmacy[p2.id][0].user
        b3 = MedicineBatch.objects.filter(medicine__pharmacy=p2, medicine__name='Brufen').first()

        o2 = Order.objects.create(
            order_number='DEMO-ORD-1002',
            pharmacy=p2,
            customer=c2,
            fulfillment_type='HOME_DELIVERY',
            status='CONFIRMED',
            payment_method='CASH_ON_HANDOVER',
            payment_status='UNPAID',
            delivery_address=c2.address,
            delivery_city=c2.city,
            contact_phone=c2.phone_number,
            customer_notes='Demo confirmed COD order',
            call_outcome='CONFIRMED',
            call_attempts=1,
            call_notes='Customer confirmed delivery address',
            phone_confirmed_by=p2_staff,
            phone_confirmed_at=timezone.now() - timedelta(hours=2),
            total_amount=b3.selling_price * 2,
        )
        OrderItem.objects.create(order=o2, batch=b3, medicine_name='Brufen 400mg', quantity=2, unit_price=b3.selling_price, subtotal=b3.selling_price * 2)
        b3.available_stock -= 2
        b3.reserved_stock += 2
        b3.save(update_fields=['available_stock', 'reserved_stock'])
        StockMovement.objects.create(pharmacy=p2, batch=b3, movement_type='ORDER_RESERVED', quantity=-2, balance_after=b3.available_stock, performed_by=p2_staff, reference_id=o2.order_number, notes='Demo reserved stock for confirmed order')
        OrderStatusHistory.objects.create(order=o2, status='CONFIRMED', changed_by=p2_staff, notes='Phone confirmed and stock reserved.')

        # 3. Pending phone confirmation order at Pharmacy 3 (Margalla Medicos) for Customer 3 (Fatima)
        p3 = pharmacies[2]
        c3 = customers[2]
        b4 = MedicineBatch.objects.filter(medicine__pharmacy=p3, medicine__name='CaC-1000 Plus').first()

        o3 = Order.objects.create(
            order_number='DEMO-ORD-1003',
            pharmacy=p3,
            customer=c3,
            fulfillment_type='PICKUP',
            status='PENDING_PHONE_CONFIRMATION',
            payment_method='CASH_ON_HANDOVER',
            payment_status='UNPAID',
            delivery_address=c3.address,
            delivery_city=c3.city,
            contact_phone=c3.phone_number,
            customer_notes='Demo pending phone confirmation order',
            call_outcome='PENDING',
            total_amount=b4.selling_price,
        )
        OrderItem.objects.create(order=o3, batch=b4, medicine_name='CaC-1000 Plus 1000mg', quantity=1, unit_price=b4.selling_price, subtotal=b4.selling_price)
        OrderStatusHistory.objects.create(order=o3, status='PENDING_PHONE_CONFIRMATION', changed_by=c3, notes='Order placed; awaiting confirmation call.')
