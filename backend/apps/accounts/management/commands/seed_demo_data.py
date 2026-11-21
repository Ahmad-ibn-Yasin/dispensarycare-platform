from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta, date
from decimal import Decimal
from accounts.models import UserRole, AuditLog
from pharmacies.models import Pharmacy, PharmacyStatus, PharmacyEmployee, PharmacyRole
from subscriptions.models import SubscriptionPlan, PharmacySubscription
from inventory.models import MedicineCategory, Medicine, MedicineBatch, StockMovement
from orders.models import Order, OrderItem, OrderStatusHistory

User = get_user_model()


class Command(BaseCommand):
    help = 'Seeds realistic sample accounts, pharmacies, subaccounts, inventory, and order data for testing all DispensaryCare roles.'

    def handle(self, *args, **kwargs):
        self.stdout.write("Seeding DispensaryCare Enterprise demonstration data...")

        # =====================================================================
        # 1. EXACTLY ONE SUPER ADMIN ACCOUNT
        # =====================================================================
        super_admin, _ = User.objects.get_or_create(
            username='super_admin',
            defaults={
                'email': 'admin@dispensarycare.com',
                'role': UserRole.SUPERADMIN,
                'first_name': 'Platform',
                'last_name': 'Administrator',
                'is_staff': True,
                'is_superuser': True,
                'is_email_verified': True,
            }
        )
        super_admin.set_password('AdminPass123!')
        super_admin.role = UserRole.SUPERADMIN
        super_admin.is_staff = True
        super_admin.is_superuser = True
        super_admin.is_email_verified = True
        super_admin.save()
        self.stdout.write(self.style.SUCCESS("[OK] 1. Super Admin: super_admin / AdminPass123!"))

        # =====================================================================
        # 2. FIVE SAMPLE CUSTOMER ACCOUNTS (Including Verified & Unverified)
        # =====================================================================
        customers_data = [
            {
                'username': 'customer_tariq',
                'email': 'tariq.customer@example.com',
                'first_name': 'Tariq',
                'last_name': 'Mahmood',
                'phone_number': '+923001112222',
                'city': 'Mianwali',
                'area': 'PAF Colony',
                'address': 'House 14, Street 3, PAF Colony',
                'is_email_verified': True,
            },
            {
                'username': 'customer_ayesha',
                'email': 'ayesha.customer@example.com',
                'first_name': 'Ayesha',
                'last_name': 'Bibi',
                'phone_number': '+923002223333',
                'city': 'Mianwali',
                'area': 'Kachehri Road',
                'address': 'Main Kachehri Chowk, Near Post Office',
                'is_email_verified': True,
            },
            {
                'username': 'customer_usman',
                'email': 'usman.customer@example.com',
                'first_name': 'Usman',
                'last_name': 'Ali',
                'phone_number': '+923003334444',
                'city': 'Lahore',
                'area': 'Gulberg III',
                'address': 'Block B2, Gulberg III',
                'is_email_verified': True,
            },
            {
                'username': 'customer_bilal',
                'email': 'bilal.customer@example.com',
                'first_name': 'Bilal',
                'last_name': 'Hassan',
                'phone_number': '+923004445555',
                'city': 'Rawalpindi',
                'area': 'Saddar',
                'address': 'Haider Road, Saddar',
                'is_email_verified': True,
            },
            {
                'username': 'customer_unverified',
                'email': 'zainab.unverified@example.com',
                'first_name': 'Zainab',
                'last_name': 'Fatima',
                'phone_number': '+923005556666',
                'city': 'Mianwali',
                'area': 'DHQ Vicinity',
                'address': 'Civil Hospital Road',
                'is_email_verified': False,  # Specifically unverified for testing restriction
            },
            {
                'username': 'regular_customer',  # Kept for backward compatibility
                'email': 'customer@dispensarycare.com',
                'first_name': 'Hamza',
                'last_name': 'Khan',
                'phone_number': '+923007778888',
                'city': 'Mianwali',
                'area': 'PAF Colony',
                'address': 'PAF Colony, House 42',
                'is_email_verified': True,
            }
        ]

        seeded_customers = {}
        for cd in customers_data:
            cust, _ = User.objects.get_or_create(
                username=cd['username'],
                defaults={
                    'email': cd['email'],
                    'role': UserRole.CUSTOMER,
                    'first_name': cd['first_name'],
                    'last_name': cd['last_name'],
                    'phone_number': cd['phone_number'],
                    'city': cd['city'],
                    'area': cd['area'],
                    'address': cd['address'],
                    'is_email_verified': cd['is_email_verified'],
                }
            )
            cust.set_password('CustomerPass123!')
            cust.role = UserRole.CUSTOMER
            cust.is_email_verified = cd['is_email_verified']
            cust.phone_number = cd['phone_number']
            cust.city = cd['city']
            cust.area = cd['area']
            cust.save()
            seeded_customers[cd['username']] = cust

        self.stdout.write(self.style.SUCCESS("[OK] 2. Five Sample Customers seeded (tariq, ayesha, usman, bilal, unverified / CustomerPass123!)"))

        # =====================================================================
        # 3. SUBSCRIPTION PLANS
        # =====================================================================
        plans_data = [
            {
                'name': 'Free Trial',
                'code': 'FREE_TRIAL',
                'price_pkr': Decimal('0.00'),
                'billing_cycle': 'MONTHLY',
                'description': '14-day full feature trial for independent pharmacies',
                'max_employees': 2,
                'has_pos': True,
                'has_advanced_inventory': False,
                'has_reports': True,
                'has_marketplace_priority': False,
                'is_active': True
            },
            {
                'name': 'Starter Chemist',
                'code': 'STARTER',
                'price_pkr': Decimal('2999.00'),
                'billing_cycle': 'MONTHLY',
                'description': 'Essential PMS & online orders for single-counter pharmacies',
                'max_employees': 3,
                'has_pos': True,
                'has_advanced_inventory': True,
                'has_reports': True,
                'has_marketplace_priority': False,
                'is_active': True
            },
            {
                'name': 'Professional Chemist SaaS',
                'code': 'PROFESSIONAL',
                'price_pkr': Decimal('5999.00'),
                'billing_cycle': 'MONTHLY',
                'description': 'Complete inventory control, multi-employee RBAC, POS & online order dispatch',
                'max_employees': 10,
                'has_pos': True,
                'has_advanced_inventory': True,
                'has_reports': True,
                'has_marketplace_priority': True,
                'is_active': True
            },
            {
                'name': 'Enterprise Chain',
                'code': 'ENTERPRISE',
                'price_pkr': Decimal('14999.00'),
                'billing_cycle': 'MONTHLY',
                'description': 'Unlimited staff, automated supplier restocking, dedicated manager & custom reports',
                'max_employees': 50,
                'has_pos': True,
                'has_advanced_inventory': True,
                'has_reports': True,
                'has_marketplace_priority': True,
                'is_active': True
            }
        ]

        created_plans = {}
        for pd in plans_data:
            plan, _ = SubscriptionPlan.objects.update_or_create(
                code=pd['code'],
                defaults=pd
            )
            created_plans[pd['code']] = plan

        # =====================================================================
        # 4. FIVE SAMPLE PHARMACY OWNERS & PHARMACIES
        # =====================================================================
        pharmacies_config = [
            {
                'owner_username': 'owner_shaheen',
                'alias_username': 'owner_b',  # backward compatibility
                'email': 'owner@shaheen.com',
                'first_name': 'Dr. Tariq',
                'last_name': 'Shaheen',
                'phone': '+923005555555',
                'pharmacy_name': 'Shaheen Chemist',
                'license': 'DL-MIANWALI-2026-001',
                'city': 'Mianwali',
                'area': 'DHQ Hospital Road',
                'address': 'Main Hospital Road, Opposite DHQ Hospital, Mianwali',
                'lat': Decimal('32.585400'),
                'lng': Decimal('71.543600'),
                'status': PharmacyStatus.APPROVED,
                'plan_code': 'PROFESSIONAL',
            },
            {
                'owner_username': 'owner_alrehman',
                'alias_username': 'owner_a',  # backward compatibility
                'email': 'owner@alrehman.com',
                'first_name': 'Rehman',
                'last_name': 'Ali',
                'phone': '+923004444444',
                'pharmacy_name': 'Al-Rehman Medicose',
                'license': 'DL-MIANWALI-2026-002',
                'city': 'Mianwali',
                'area': 'Kachehri Bazar',
                'address': 'Shop 4, Kachehri Road, Mianwali',
                'lat': Decimal('32.581200'),
                'lng': Decimal('71.539800'),
                'status': PharmacyStatus.PENDING,  # PENDING for testing SuperAdmin verification
                'plan_code': 'FREE_TRIAL',
            },
            {
                'owner_username': 'owner_khyber',
                'alias_username': None,
                'email': 'owner@khyberchemist.com',
                'first_name': 'Farhan',
                'last_name': 'Khan',
                'phone': '+923006666666',
                'pharmacy_name': 'Khyber Medical Store',
                'license': 'DL-MIANWALI-2026-003',
                'city': 'Mianwali',
                'area': 'PAF Road',
                'address': 'PAF Base Gate 2 Road, Mianwali',
                'lat': Decimal('32.589000'),
                'lng': Decimal('71.551000'),
                'status': PharmacyStatus.APPROVED,
                'plan_code': 'STARTER',
            },
            {
                'owner_username': 'owner_punjab',
                'alias_username': None,
                'email': 'owner@punjabcare.com',
                'first_name': 'Dr. M.',
                'last_name': 'Arshad',
                'phone': '+923007777777',
                'pharmacy_name': 'Punjab Pharmacy Care',
                'license': 'DL-LAHORE-2026-044',
                'city': 'Lahore',
                'area': 'Ferozepur Road',
                'address': 'Opposite Services Hospital, Ferozepur Road, Lahore',
                'lat': Decimal('31.520400'),
                'lng': Decimal('74.358700'),
                'status': PharmacyStatus.APPROVED,
                'plan_code': 'ENTERPRISE',
            },
            {
                'owner_username': 'owner_capital',
                'alias_username': None,
                'email': 'owner@capitalhub.com',
                'first_name': 'Sajjad',
                'last_name': 'Ahmed',
                'phone': '+923008888888',
                'pharmacy_name': 'Capital Chemist Hub',
                'license': 'DL-ISB-2026-092',
                'city': 'Islamabad',
                'area': 'Blue Area G-7',
                'address': 'Fazl-e-Haq Road, Blue Area, Islamabad',
                'lat': Decimal('33.707700'),
                'lng': Decimal('73.050100'),
                'status': PharmacyStatus.APPROVED,
                'plan_code': 'PROFESSIONAL',
            }
        ]

        seeded_pharmacies = {}
        now = timezone.now()

        for p_cfg in pharmacies_config:
            owner_u, _ = User.objects.get_or_create(
                username=p_cfg['owner_username'],
                defaults={
                    'email': p_cfg['email'],
                    'role': UserRole.PHARMACY_OWNER,
                    'first_name': p_cfg['first_name'],
                    'last_name': p_cfg['last_name'],
                    'phone_number': p_cfg['phone'],
                    'city': p_cfg['city'],
                    'area': p_cfg['area'],
                    'address': p_cfg['address'],
                    'is_email_verified': True,
                }
            )
            owner_u.set_password('OwnerPass123!')
            owner_u.role = UserRole.PHARMACY_OWNER
            owner_u.is_email_verified = True
            owner_u.phone_number = p_cfg['phone']
            owner_u.city = p_cfg['city']
            owner_u.area = p_cfg['area']
            owner_u.address = p_cfg['address']
            owner_u.save()

            # Check if pharmacy already exists by license number
            pharm = Pharmacy.objects.filter(license_number=p_cfg['license']).first()
            if not pharm:
                pharm = Pharmacy.objects.filter(owner=owner_u).first()

            if not pharm:
                pharm = Pharmacy.objects.create(
                    owner=owner_u,
                    name=p_cfg['pharmacy_name'],
                    license_number=p_cfg['license'],
                    phone_number=p_cfg['phone'],
                    email=p_cfg['email'],
                    address=p_cfg['address'],
                    city=p_cfg['city'],
                    area=p_cfg['area'],
                    latitude=p_cfg['lat'],
                    longitude=p_cfg['lng'],
                    verification_status=p_cfg['status'],
                    verified_at=now if p_cfg['status'] == PharmacyStatus.APPROVED else None,
                    verified_by=super_admin if p_cfg['status'] == PharmacyStatus.APPROVED else None,
                    is_active=True,
                )
            else:
                pharm.owner = owner_u
                pharm.name = p_cfg['pharmacy_name']
                pharm.license_number = p_cfg['license']
                pharm.city = p_cfg['city']
                pharm.area = p_cfg['area']
                pharm.address = p_cfg['address']
                pharm.latitude = p_cfg['lat']
                pharm.longitude = p_cfg['lng']
                pharm.verification_status = p_cfg['status']
                pharm.verified_at = now if p_cfg['status'] == PharmacyStatus.APPROVED else None
                pharm.verified_by = super_admin if p_cfg['status'] == PharmacyStatus.APPROVED else None
                pharm.is_active = True
                pharm.is_suspended = False
                pharm.save()

            # Also maintain alias username if present (e.g. owner_b for Shaheen Chemist)
            if p_cfg['alias_username']:
                alias_u, _ = User.objects.get_or_create(
                    username=p_cfg['alias_username'],
                    defaults={
                        'email': f"{p_cfg['alias_username']}@dispensarycare.com",
                        'role': UserRole.PHARMACY_OWNER,
                        'first_name': p_cfg['first_name'],
                        'last_name': p_cfg['last_name'],
                        'city': p_cfg['city'],
                        'is_email_verified': True,
                    }
                )
                alias_u.set_password('OwnerPass123!')
                alias_u.role = UserRole.PHARMACY_OWNER
                alias_u.is_email_verified = True
                alias_u.save()

            # Attach subscription
            sub_plan = created_plans.get(p_cfg['plan_code'], created_plans['STARTER'])
            PharmacySubscription.objects.update_or_create(
                pharmacy=pharm,
                defaults={
                    'plan': sub_plan,
                    'status': 'ACTIVE' if p_cfg['status'] == PharmacyStatus.APPROVED else 'TRIAL',
                    'start_date': now.date(),
                    'end_date': (now + timedelta(days=365)).date(),
                    'auto_renew': True
                }
            )

            seeded_pharmacies[p_cfg['pharmacy_name']] = pharm

        self.stdout.write(self.style.SUCCESS("[OK] 3. Five Sample Pharmacies seeded (Shaheen, Al-Rehman [PENDING], Khyber, Punjab Care, Capital Hub / OwnerPass123!)"))

        # Shaheen Chemist reference
        shaheen_pharm = seeded_pharmacies['Shaheen Chemist']

        # =====================================================================
        # 5. PREDEFINED PHARMACY ROLES & 5 DEDICATED SUBACCOUNTS
        # =====================================================================
        roles_templates = [
            {
                'name': 'Manager / In-Charge',
                'code': 'MANAGER',
                'description': 'Daily operations manager: oversees staff, orders, sales reports, and stock alerts',
                'can_view_dashboard': True,
                'can_manage_inventory': True,
                'can_inward_stock': True,
                'can_outward_stock': True,
                'can_process_sales': True,
                'can_apply_discounts': True,
                'can_view_reports': True,
                'can_manage_orders': True,
                'can_confirm_phone_orders': True,
                'can_manage_employees': True,
                'can_manage_settings': False
            },
            {
                'name': 'Pharmacist / Dispenser',
                'code': 'PHARMACIST',
                'description': 'Licensed pharmacist: focuses on medicine inventory, batch FEFO, expiry tracking, and dispensing',
                'can_view_dashboard': True,
                'can_manage_inventory': True,
                'can_inward_stock': True,
                'can_outward_stock': False,
                'can_process_sales': False,
                'can_apply_discounts': False,
                'can_view_reports': False,
                'can_manage_orders': True,
                'can_confirm_phone_orders': False,
                'can_manage_employees': False,
                'can_manage_settings': False
            },
            {
                'name': 'Cashier / POS Operator',
                'code': 'CASHIER',
                'description': 'Walk-in checkout cashier: fast barcode search, cart, cash tendered, and thermal receipt printing',
                'can_view_dashboard': True,
                'can_manage_inventory': False,
                'can_inward_stock': False,
                'can_outward_stock': False,
                'can_process_sales': True,
                'can_apply_discounts': True,
                'can_view_reports': False,
                'can_manage_orders': False,
                'can_confirm_phone_orders': False,
                'can_manage_employees': False,
                'can_manage_settings': False
            },
            {
                'name': 'Inventory Manager',
                'code': 'INVENTORY_MANAGER',
                'description': 'Stock controller: manages inward purchases, batch expiry dates, low stock alerts, and suppliers',
                'can_view_dashboard': True,
                'can_manage_inventory': True,
                'can_inward_stock': True,
                'can_outward_stock': True,
                'can_process_sales': False,
                'can_apply_discounts': False,
                'can_view_reports': True,
                'can_manage_orders': False,
                'can_confirm_phone_orders': False,
                'can_manage_employees': False,
                'can_manage_settings': False
            },
            {
                'name': 'Order Handler / Dispatcher',
                'code': 'ORDER_HANDLER',
                'description': 'Online order desk: conducts customer phone confirmation calls, records outcomes, and packs items',
                'can_view_dashboard': True,
                'can_manage_inventory': False,
                'can_inward_stock': False,
                'can_outward_stock': False,
                'can_process_sales': False,
                'can_apply_discounts': False,
                'can_view_reports': False,
                'can_manage_orders': True,
                'can_confirm_phone_orders': True,
                'can_manage_employees': False,
                'can_manage_settings': False
            }
        ]

        created_roles = {}
        for rd in roles_templates:
            role_obj, _ = PharmacyRole.objects.update_or_create(
                pharmacy=shaheen_pharm,
                code=rd['code'],
                defaults=rd
            )
            created_roles[rd['code']] = role_obj

        # 5 Realistic Staff Subaccounts under Shaheen Chemist
        staff_accounts = [
            {
                'username': 'manager_khalid',
                'password': 'ManagerPass123!',
                'email': 'khalid.manager@shaheen.com',
                'first_name': 'Khalid',
                'last_name': 'Mehmood',
                'phone': '+923003331111',
                'role_code': 'MANAGER',
                'role_title': 'Operations Manager',
                'perms': {
                    'can_manage_inventory': True,
                    'can_process_sales': True,
                    'can_view_reports': True,
                    'can_manage_orders': True,
                    'can_confirm_phone_orders': True,
                }
            },
            {
                'username': 'pharmacist_sara',
                'password': 'PharmPass123!',
                'email': 'sara.pharm@shaheen.com',
                'first_name': 'Dr. Sara',
                'last_name': 'Qureshi',
                'phone': '+923003332222',
                'role_code': 'PHARMACIST',
                'role_title': 'Licensed Pharmacist',
                'perms': {
                    'can_manage_inventory': True,
                    'can_process_sales': False,
                    'can_view_reports': False,
                    'can_manage_orders': True,
                    'can_confirm_phone_orders': False,
                }
            },
            {
                'username': 'cashier_ali',
                'password': 'CashierPass123!',
                'email': 'ali.cashier@shaheen.com',
                'first_name': 'Ali',
                'last_name': 'Ahmad',
                'phone': '+923003333333',
                'role_code': 'CASHIER',
                'role_title': 'Head Cashier / POS Operator',
                'perms': {
                    'can_manage_inventory': False,
                    'can_process_sales': True,
                    'can_view_reports': False,
                    'can_manage_orders': False,
                    'can_confirm_phone_orders': False,
                }
            },
            {
                'username': 'inv_asif',
                'password': 'InvPass123!',
                'email': 'asif.inventory@shaheen.com',
                'first_name': 'Asif',
                'last_name': 'Raza',
                'phone': '+923003334444',
                'role_code': 'INVENTORY_MANAGER',
                'role_title': 'Inventory & Warehouse Manager',
                'perms': {
                    'can_manage_inventory': True,
                    'can_process_sales': False,
                    'can_view_reports': True,
                    'can_manage_orders': False,
                    'can_confirm_phone_orders': False,
                }
            },
            {
                'username': 'order_hassan',
                'password': 'OrderPass123!',
                'email': 'hassan.orders@shaheen.com',
                'first_name': 'Hassan',
                'last_name': 'Raza',
                'phone': '+923003335555',
                'role_code': 'ORDER_HANDLER',
                'role_title': 'Order Confirmation & Dispatch Desk',
                'perms': {
                    'can_manage_inventory': False,
                    'can_process_sales': False,
                    'can_view_reports': False,
                    'can_manage_orders': True,
                    'can_confirm_phone_orders': True,
                }
            }
        ]

        seeded_staff = {}
        for staff in staff_accounts:
            st_user, _ = User.objects.get_or_create(
                username=staff['username'],
                defaults={
                    'email': staff['email'],
                    'role': UserRole.PHARMACY_EMPLOYEE,
                    'first_name': staff['first_name'],
                    'last_name': staff['last_name'],
                    'phone_number': staff['phone'],
                    'city': 'Mianwali',
                    'is_email_verified': True,
                }
            )
            st_user.set_password(staff['password'])
            st_user.role = UserRole.PHARMACY_EMPLOYEE
            st_user.is_email_verified = True
            st_user.save()

            role_obj = created_roles[staff['role_code']]
            emp_prof, _ = PharmacyEmployee.objects.update_or_create(
                user=st_user,
                defaults={
                    'pharmacy': shaheen_pharm,
                    'role': role_obj,
                    'role_name': staff['role_title'],
                    'can_manage_inventory': staff['perms']['can_manage_inventory'],
                    'can_process_sales': staff['perms']['can_process_sales'],
                    'can_view_reports': staff['perms']['can_view_reports'],
                    'can_manage_orders': staff['perms']['can_manage_orders'],
                    'can_confirm_phone_orders': staff['perms']['can_confirm_phone_orders'],
                    'is_active': True
                }
            )
            seeded_staff[staff['username']] = st_user

        self.stdout.write(self.style.SUCCESS("[OK] 4. Five Pharmacy Subaccounts seeded under Shaheen Chemist (manager_khalid, pharmacist_sara, cashier_ali, inv_asif, order_hassan)"))

        # =====================================================================
        # 6. THERAPEUTIC MEDICINE CATEGORIES
        # =====================================================================
        categories_data = [
            {'name': 'Fever & Pain Relief', 'description': 'Analgesics, antipyretics, and anti-inflammatory medicines.'},
            {'name': 'Antibiotics & Anti-Infectives', 'description': 'Prescription antibacterial, antiviral, and antifungal therapies.'},
            {'name': 'Heart & Blood Pressure', 'description': 'Antihypertensives, beta-blockers, and cardiovascular maintenance drugs.'},
            {'name': 'Diabetes Care', 'description': 'Oral hypoglycemic agents, insulin, and blood glucose care.'},
            {'name': 'Respiratory & Cough', 'description': 'Antihistamines, bronchodilators, inhalers, and cough syrups.'},
            {'name': 'Stomach & Digestion', 'description': 'Antacids, proton pump inhibitors, and gastrointestinal medicines.'},
        ]

        seeded_categories = {}
        for cat_info in categories_data:
            cat_obj, _ = MedicineCategory.objects.update_or_create(
                name=cat_info['name'],
                pharmacy=None,  # System-wide standard category
                defaults={'description': cat_info['description']}
            )
            seeded_categories[cat_info['name']] = cat_obj

        # =====================================================================
        # 7. REAL MEDICINES & BATCHES ACROSS PHARMACIES (For Price Comparison)
        # =====================================================================
        medicines_catalog = [
            # 1. Panadol 500mg
            {
                'category': 'Fever & Pain Relief',
                'name': 'Panadol 500mg',
                'generic': 'Paracetamol',
                'brand': 'GSK Consumer Healthcare',
                'strength': '500mg',
                'form': 'TABLET',
                'description': 'Effective relief of fever, headaches, muscular aches, and minor pains.',
                'rx': False,
                'stock_profile': [
                    {'pharmacy': 'Shaheen Chemist', 'batch': 'PAN-2026-A1', 'exp': date(2027, 8, 15), 'cost': '25.00', 'price': '35.00', 'qty': 250},
                    {'pharmacy': 'Khyber Medical Store', 'batch': 'PAN-2026-K9', 'exp': date(2027, 6, 20), 'cost': '25.00', 'price': '34.50', 'qty': 180},
                    {'pharmacy': 'Punjab Pharmacy Care', 'batch': 'PAN-2026-P3', 'exp': date(2027, 10, 10), 'cost': '25.00', 'price': '35.00', 'qty': 500},
                ]
            },
            # 2. Panadol Extra
            {
                'category': 'Fever & Pain Relief',
                'name': 'Panadol Extra',
                'generic': 'Paracetamol 500mg + Caffeine 65mg',
                'brand': 'GSK Consumer Healthcare',
                'strength': '500mg/65mg',
                'form': 'TABLET',
                'description': 'Enhanced pain relief formulation with caffeine for tough headaches and migraine symptoms.',
                'rx': False,
                'stock_profile': [
                    {'pharmacy': 'Shaheen Chemist', 'batch': 'PXT-2026-01', 'exp': date(2027, 11, 30), 'cost': '38.00', 'price': '48.00', 'qty': 200},
                    {'pharmacy': 'Khyber Medical Store', 'batch': 'PXT-2026-08', 'exp': date(2027, 9, 14), 'cost': '38.00', 'price': '47.00', 'qty': 90},
                ]
            },
            # 3. Augmentin 625mg
            {
                'category': 'Antibiotics & Anti-Infectives',
                'name': 'Augmentin 625mg',
                'generic': 'Co-Amoxiclav (Amoxicillin + Clavulanic Acid)',
                'brand': 'GlaxoSmithKline (GSK)',
                'strength': '625mg',
                'form': 'TABLET',
                'description': 'Broad-spectrum antibiotic indicated for respiratory tract, ear, sinus, and soft tissue infections.',
                'rx': True,
                'stock_profile': [
                    {'pharmacy': 'Shaheen Chemist', 'batch': 'AUG-625-77', 'exp': date(2027, 5, 20), 'cost': '320.00', 'price': '395.00', 'qty': 120},
                    {'pharmacy': 'Khyber Medical Store', 'batch': 'AUG-625-42', 'exp': date(2027, 4, 15), 'cost': '320.00', 'price': '390.00', 'qty': 60},
                    {'pharmacy': 'Capital Chemist Hub', 'batch': 'AUG-625-99', 'exp': date(2027, 7, 10), 'cost': '320.00', 'price': '398.00', 'qty': 150},
                ]
            },
            # 4. Brufen 400mg
            {
                'category': 'Fever & Pain Relief',
                'name': 'Brufen 400mg',
                'generic': 'Ibuprofen',
                'brand': 'Abbott Laboratories',
                'strength': '400mg',
                'form': 'TABLET',
                'description': 'Non-steroidal anti-inflammatory drug (NSAID) for dental pain, joint pain, and inflammation.',
                'rx': False,
                'stock_profile': [
                    {'pharmacy': 'Shaheen Chemist', 'batch': 'BRU-400-B3', 'exp': date(2027, 9, 25), 'cost': '95.00', 'price': '135.00', 'qty': 180},
                    {'pharmacy': 'Khyber Medical Store', 'batch': 'BRU-400-K1', 'exp': date(2027, 8, 12), 'cost': '95.00', 'price': '130.00', 'qty': 110},
                ]
            },
            # 5. Risek 20mg
            {
                'category': 'Stomach & Digestion',
                'name': 'Risek 20mg Capsule',
                'generic': 'Omeprazole',
                'brand': 'Getz Pharma',
                'strength': '20mg',
                'form': 'CAPSULE',
                'description': 'Proton pump inhibitor (PPI) for GERD, hyperacidity, gastric ulcers, and heartburn relief.',
                'rx': False,
                'stock_profile': [
                    {'pharmacy': 'Shaheen Chemist', 'batch': 'RSK-20-410', 'exp': date(2027, 12, 1), 'cost': '220.00', 'price': '285.00', 'qty': 160},
                    {'pharmacy': 'Punjab Pharmacy Care', 'batch': 'RSK-20-908', 'exp': date(2027, 11, 15), 'cost': '220.00', 'price': '280.00', 'qty': 240},
                ]
            },
            # 6. Softin 10mg
            {
                'category': 'Respiratory & Cough',
                'name': 'Softin 10mg Tablet',
                'generic': 'Loratadine',
                'brand': 'Barrett Hodgson',
                'strength': '10mg',
                'form': 'TABLET',
                'description': 'Non-sedating 24-hour antihistamine for seasonal allergic rhinitis, sneezing, and skin allergy.',
                'rx': False,
                'stock_profile': [
                    {'pharmacy': 'Shaheen Chemist', 'batch': 'SFT-10-88', 'exp': date(2027, 6, 30), 'cost': '110.00', 'price': '155.00', 'qty': 140},
                    {'pharmacy': 'Khyber Medical Store', 'batch': 'SFT-10-14', 'exp': date(2027, 5, 10), 'cost': '110.00', 'price': '150.00', 'qty': 80},
                ]
            },
            # 7. Glucophage 500mg
            {
                'category': 'Diabetes Care',
                'name': 'Glucophage 500mg',
                'generic': 'Metformin Hydrochloride',
                'brand': 'Martin Dow',
                'strength': '500mg',
                'form': 'TABLET',
                'description': 'First-line therapy for type 2 diabetes mellitus to regulate blood glucose levels.',
                'rx': True,
                'stock_profile': [
                    {'pharmacy': 'Shaheen Chemist', 'batch': 'GLU-500-D1', 'exp': date(2027, 7, 20), 'cost': '140.00', 'price': '190.00', 'qty': 220},
                    {'pharmacy': 'Capital Chemist Hub', 'batch': 'GLU-500-C5', 'exp': date(2027, 8, 18), 'cost': '140.00', 'price': '192.00', 'qty': 160},
                ]
            },
            # 8. Concor 5mg
            {
                'category': 'Heart & Blood Pressure',
                'name': 'Concor 5mg',
                'generic': 'Bisoprolol Fumarate',
                'brand': 'Merck Serono',
                'strength': '5mg',
                'form': 'TABLET',
                'description': 'Cardioselective beta-blocker for hypertension and chronic stable heart conditions.',
                'rx': True,
                'stock_profile': [
                    {'pharmacy': 'Shaheen Chemist', 'batch': 'CNC-5-71', 'exp': date(2027, 10, 5), 'cost': '260.00', 'price': '330.00', 'qty': 95},
                    {'pharmacy': 'Punjab Pharmacy Care', 'batch': 'CNC-5-99', 'exp': date(2027, 9, 30), 'cost': '260.00', 'price': '325.00', 'qty': 180},
                ]
            },
            # 9. Arinac Forte
            {
                'category': 'Respiratory & Cough',
                'name': 'Arinac Forte',
                'generic': 'Ibuprofen 400mg + Pseudoephedrine 60mg',
                'brand': 'Abbott Laboratories',
                'strength': '400mg/60mg',
                'form': 'TABLET',
                'description': 'Dual-action decongestant and pain reliever for colds, flu, and sinus congestion.',
                'rx': False,
                'stock_profile': [
                    {'pharmacy': 'Shaheen Chemist', 'batch': 'ARN-990-2', 'exp': date(2027, 4, 18), 'cost': '80.00', 'price': '115.00', 'qty': 110},
                ]
            },
            # 10. Disprin 300mg
            {
                'category': 'Fever & Pain Relief',
                'name': 'Disprin 300mg Dispersible',
                'generic': 'Aspirin (Acetylsalicylic Acid)',
                'brand': 'Reckitt Benckiser',
                'strength': '300mg',
                'form': 'TABLET',
                'description': 'Fast-acting soluble aspirin for rapid relief of headache, toothache, and feverishness.',
                'rx': False,
                'stock_profile': [
                    {'pharmacy': 'Shaheen Chemist', 'batch': 'DSP-300-11', 'exp': date(2027, 8, 22), 'cost': '20.00', 'price': '28.00', 'qty': 300},
                    {'pharmacy': 'Khyber Medical Store', 'batch': 'DSP-300-55', 'exp': date(2027, 7, 11), 'cost': '20.00', 'price': '27.00', 'qty': 150},
                ]
            }
        ]

        seeded_batches_dict = {}

        for med_data in medicines_catalog:
            cat_obj = seeded_categories[med_data['category']]

            for sp in med_data['stock_profile']:
                pharm_obj = seeded_pharmacies.get(sp['pharmacy'])
                if not pharm_obj:
                    continue

                med_obj, _ = Medicine.objects.update_or_create(
                    pharmacy=pharm_obj,
                    name=med_data['name'],
                    defaults={
                        'category': cat_obj,
                        'generic_name': med_data['generic'],
                        'brand': med_data['brand'],
                        'strength': med_data['strength'],
                        'form': med_data['form'],
                        'description': med_data['description'],
                        'is_prescription_required': med_data['rx'],
                        'min_stock_alert': 15,
                        'is_active': True
                    }
                )

                batch_obj, _ = MedicineBatch.objects.update_or_create(
                    medicine=med_obj,
                    batch_number=sp['batch'],
                    defaults={
                        'expiry_date': sp['exp'],
                        'purchase_price': Decimal(sp['cost']),
                        'selling_price': Decimal(sp['price']),
                        'total_stock': sp['qty'],
                        'available_stock': sp['qty'],
                        'reserved_stock': 0,
                        'sold_stock': 0,
                        'is_active': True
                    }
                )

                seeded_batches_dict[f"{sp['pharmacy']}_{med_data['name']}"] = batch_obj

        self.stdout.write(self.style.SUCCESS("[OK] 5. Ten Real Medicines & FEFO Batches seeded across approved pharmacies"))

        # =====================================================================
        # 8. SAMPLE ORDERS IN DIVERSE STATES (For Testing Order Handler & Flows)
        # =====================================================================
        panadol_shaheen = seeded_batches_dict.get('Shaheen Chemist_Panadol 500mg')
        augmentin_shaheen = seeded_batches_dict.get('Shaheen Chemist_Augmentin 625mg')
        risek_shaheen = seeded_batches_dict.get('Shaheen Chemist_Risek 20mg Capsule')

        tariq_cust = seeded_customers['customer_tariq']
        ayesha_cust = seeded_customers['customer_ayesha']

        # Order 1: PENDING_PHONE_CONFIRMATION (Awaiting Order Handler phone call)
        if panadol_shaheen and augmentin_shaheen:
            ord_1, created_1 = Order.objects.get_or_create(
                order_number='DC-ORD-DEMO01',
                defaults={
                    'pharmacy': shaheen_pharm,
                    'customer': tariq_cust,
                    'fulfillment_type': 'PICKUP',
                    'status': 'PENDING_PHONE_CONFIRMATION',
                    'contact_phone': '+923001112222',
                    'customer_notes': 'Please pack quickly for evening pickup.',
                    'total_amount': Decimal('430.00'),
                    'call_outcome': 'PENDING',
                    'call_attempts': 0
                }
            )
            if created_1:
                OrderItem.objects.create(
                    order=ord_1,
                    batch=panadol_shaheen,
                    medicine_name='Panadol 500mg',
                    quantity=1,
                    unit_price=Decimal('35.00'),
                    subtotal=Decimal('35.00')
                )
                OrderItem.objects.create(
                    order=ord_1,
                    batch=augmentin_shaheen,
                    medicine_name='Augmentin 625mg',
                    quantity=1,
                    unit_price=Decimal('395.00'),
                    subtotal=Decimal('395.00')
                )
                OrderStatusHistory.objects.create(
                    order=ord_1,
                    status='PENDING_PHONE_CONFIRMATION',
                    notes='Order placed online. Awaiting pharmacy phone call.'
                )

        # Order 2: CONFIRMED (Phone call completed, stock atomically reserved)
        if risek_shaheen:
            ord_2, created_2 = Order.objects.get_or_create(
                order_number='DC-ORD-DEMO02',
                defaults={
                    'pharmacy': shaheen_pharm,
                    'customer': ayesha_cust,
                    'fulfillment_type': 'HOME_DELIVERY',
                    'status': 'CONFIRMED',
                    'contact_phone': '+923002223333',
                    'delivery_address': 'Main Kachehri Chowk, Near Post Office',
                    'delivery_city': 'Mianwali',
                    'customer_notes': 'Deliver before 8 PM please.',
                    'total_amount': Decimal('285.00'),
                    'call_outcome': 'CONFIRMED',
                    'call_attempts': 1,
                    'call_notes': 'Called customer at 03002223333. Confirmed home delivery address.',
                    'phone_confirmed_by': seeded_staff['order_hassan'],
                    'phone_confirmed_at': now - timedelta(hours=2)
                }
            )
            if created_2:
                OrderItem.objects.create(
                    order=ord_2,
                    batch=risek_shaheen,
                    medicine_name='Risek 20mg Capsule',
                    quantity=1,
                    unit_price=Decimal('285.00'),
                    subtotal=Decimal('285.00')
                )
                OrderStatusHistory.objects.create(
                    order=ord_2,
                    status='PENDING_PHONE_CONFIRMATION',
                    notes='Order received online.'
                )
                OrderStatusHistory.objects.create(
                    order=ord_2,
                    status='CONFIRMED',
                    notes='Phone call confirmed by Hassan Raza. Stock reserved.',
                    changed_by=seeded_staff['order_hassan']
                )

        # Order 3: COMPLETED (Counter sale completed)
        if panadol_shaheen:
            ord_3, created_3 = Order.objects.get_or_create(
                order_number='DC-ORD-DEMO03',
                defaults={
                    'pharmacy': shaheen_pharm,
                    'customer': tariq_cust,
                    'fulfillment_type': 'PICKUP',
                    'status': 'COMPLETED',
                    'payment_status': 'PAID',
                    'contact_phone': '+923001112222',
                    'total_amount': Decimal('70.00'),
                    'call_outcome': 'CONFIRMED',
                    'call_attempts': 1,
                    'phone_confirmed_by': seeded_staff['order_hassan'],
                    'phone_confirmed_at': now - timedelta(days=1)
                }
            )
            if created_3:
                OrderItem.objects.create(
                    order=ord_3,
                    batch=panadol_shaheen,
                    medicine_name='Panadol 500mg',
                    quantity=2,
                    unit_price=Decimal('35.00'),
                    subtotal=Decimal('70.00')
                )
                OrderStatusHistory.objects.create(
                    order=ord_3,
                    status='COMPLETED',
                    notes='Counter pickup completed. Paid PKR 70 in cash.',
                    changed_by=seeded_staff['cashier_ali']
                )

        self.stdout.write(self.style.SUCCESS("[OK] 6. Sample Orders seeded in diverse states (PENDING_PHONE_CONFIRMATION, CONFIRMED, COMPLETED)"))

        # =====================================================================
        # 9. PLATFORM AUDIT LOG RECORDS
        # =====================================================================
        AuditLog.log_action(
            'PLATFORM_INIT',
            user=super_admin,
            target_type='Platform',
            target_id='1',
            details={'event': 'DispensaryCare demonstration environment initialized'}
        )
        AuditLog.log_action(
            'PHARMACY_APPROVED',
            user=super_admin,
            pharmacy=shaheen_pharm,
            target_type='Pharmacy',
            target_id=str(shaheen_pharm.id),
            details={'name': shaheen_pharm.name, 'license': shaheen_pharm.license_number}
        )

        self.stdout.write(self.style.SUCCESS("[OK] 7. Platform Audit Logs recorded"))

        self.stdout.write(self.style.SUCCESS("\n========================================================"))
        self.stdout.write(self.style.SUCCESS("All DispensaryCare Demo Accounts & Data Seeded Successfully!"))
        self.stdout.write(self.style.SUCCESS("========================================================"))
