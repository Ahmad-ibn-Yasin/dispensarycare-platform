export type UserRole =
  | 'SUPERADMIN'
  | 'PHARMACY_OWNER'
  | 'PHARMACY_EMPLOYEE'
  | 'CUSTOMER';

export type MobileUserRole =
  | 'PHARMACY_OWNER'
  | 'PHARMACY_EMPLOYEE'
  | 'CUSTOMER';

export type AccountStatus =
  | 'ACTIVE'
  | 'DEACTIVATED'
  | 'PASSWORD_CHANGE_REQUIRED'
  | 'DELETED';

export interface StaffPermissions {
  can_manage_inventory: boolean;
  can_process_sales: boolean;
  can_view_reports: boolean;
  can_manage_orders: boolean;
  can_confirm_phone_orders: boolean;
}

export interface PharmacySummary {
  id: number;
  name: string;
  license_number: string;
  verification_status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  is_verified: boolean;
  is_suspended: boolean;
  city: string;
  area?: string;
  address: string;
  phone_number: string;
  opening_time: string;
  closing_time: string;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  role: UserRole;
  employee_role?: string | null;
  role_name?: string | null;
  phone_number?: string | null;
  city?: string | null;
  area?: string | null;
  address?: string | null;
  is_email_verified: boolean;
  is_suspended?: boolean;
  account_status?: AccountStatus;
  can_change_password?: boolean;
  must_change_password?: boolean;
  pharmacy?: PharmacySummary | null;
  permissions?: StaffPermissions;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: UserProfile;
}

export interface CustomerRegisterPayload {
  full_name: string;
  email: string;
  phone_number: string;
  city: string;
  area?: string;
  password: string;
  password_confirm: string;
}

export interface RegisterCustomerResponse {
  message: string;
  email: string;
  pending_token?: string;
  requires_otp: boolean;
  email_sent: boolean;
  cooldown_seconds?: number;
  user_id?: number;
}

export interface VerifyOTPResponse {
  message: string;
  verified: boolean;
  tokens?: AuthTokens | null;
  user?: UserProfile | null;
}

// ============================================================
// MARKETPLACE, INVENTORY, CART & ORDER TYPES (PHASE 2)
// ============================================================

export interface MedicineCategory {
  id: number;
  name: string;
  description?: string;
  medicine_count: number;
}

export type AvailabilityStatus = 'AVAILABLE' | 'LIMITED_STOCK' | 'OUT_OF_STOCK';

export interface PublicBatch {
  id: number;
  batch_number: string;
  expiry_date: string;
  selling_price: string | number;
  available_stock: number;
  availability_status: AvailabilityStatus;
  pharmacy_id: number;
  pharmacy_name: string;
  pharmacy_city: string;
  pharmacy_area?: string;
  pharmacy_phone?: string;
  pharmacy_address?: string;
}

export interface PublicMedicine {
  id: number;
  name: string;
  generic_name?: string;
  brand?: string;
  strength?: string;
  form?: string;
  description?: string;
  is_prescription_required: boolean;
  category?: number | null;
  category_name?: string | null;
  pharmacy_id: number;
  pharmacy_name: string;
  pharmacy_city: string;
  pharmacy_area?: string;
  pharmacy_address?: string;
  pharmacy_phone?: string;
  pharmacy_license?: string;
  total_available_stock: number;
  availability_status: AvailabilityStatus;
  min_price: number | null;
  max_price: number | null;
  distance_km?: number | null;
  batches: PublicBatch[];
}

export interface PublicPharmacy {
  id: number;
  name: string;
  city: string;
  area?: string;
  address: string;
  phone_number: string;
  opening_time?: string;
  closing_time?: string;
  license_number?: string;
  latitude?: string | number | null;
  longitude?: string | number | null;
  distance_km?: number | null;
}

export interface CartItem {
  batch_id: number;
  medicine_id: number;
  medicine_name: string;
  strength?: string;
  batch_number: string;
  expiry_date: string;
  unit_price: number;
  quantity: number;
  available_stock: number;
  pharmacy_id: number;
  pharmacy_name: string;
  pharmacy_city?: string;
}

export interface OrderItem {
  id: number;
  batch: number;
  batch_number?: string;
  expiry_date?: string;
  medicine_name: string;
  quantity: number;
  unit_price: string | number;
  subtotal: string | number;
}

export interface OrderStatusHistory {
  id: number;
  status: string;
  notes?: string;
  changed_by_username?: string;
  created_at: string;
}

export interface OrderRecord {
  id: number;
  order_number: string;
  pharmacy: number;
  pharmacy_name: string;
  pharmacy_phone?: string;
  pharmacy_address?: string;
  pharmacy_city?: string;
  pharmacy_area?: string;
  fulfillment_type: 'PICKUP' | 'HOME_DELIVERY';
  status: string;
  payment_method: string;
  payment_status: string;
  delivery_address?: string;
  delivery_city?: string;
  contact_phone: string;
  customer_notes?: string;
  rejection_reason?: string;
  total_amount: string | number;
  call_outcome?: string;
  call_attempts?: number;
  call_notes?: string;
  items: OrderItem[];
  status_history: OrderStatusHistory[];
  created_at: string;
  updated_at: string;
}
